import mongoose from 'mongoose';
import { badRequest, notFound } from '../lib/errors.js';
import { AuditLogModel } from '../models/audit-log.js';
import {
  type Campaign,
  CampaignModel,
  type PlanStatus,
  PlannedNotificationModel,
  type TargetType,
} from '../models/campaign.js';
import { CityModel, ZoneModel } from '../models/place.js';
import { UserModel } from '../models/user.js';
import type { Actor } from './auth.service.js';
import { WINDOW_MS, moveOutOfQuietHours, planSend } from './send-plan.js';

export interface CampaignInput {
  title: string;
  message: string;
  target: { type: TargetType; id: string };
  scheduledAt: Date;
}

/** Saves a campaign with its send plan and audit entry. Nothing is really sent. */
export async function createCampaign(input: CampaignInput, actor: Actor, now = new Date()) {
  if (input.scheduledAt < now) throw badRequest('scheduledAt: must be in the future');

  const id = await mongoose.connection.transaction(async (session) => {
    const { type, id: targetId } = input.target;
    const place =
      type === 'city'
        ? await CityModel.findById(targetId).session(session).lean()
        : await ZoneModel.findById(targetId).session(session).lean();
    if (!place) throw notFound(`This ${type} does not exist.`);

    const audience = await UserModel.find({
      [type === 'city' ? 'cityId' : 'zoneId']: place._id,
      status: 'active',
    })
      .session(session)
      .select('_id')
      .lean();

    // Only sends less than 24 h away from this one can count towards the cap.
    const sendAt = moveOutOfQuietHours(input.scheduledAt).getTime();
    const nearby = await PlannedNotificationModel.find({
      userId: { $in: audience.map((u) => u._id) },
      sendAt: { $gt: new Date(sendAt - WINDOW_MS), $lt: new Date(sendAt + WINDOW_MS) },
    })
      .session(session)
      .lean();
    const sendsByUser = new Map<string, Date[]>();
    for (const { userId, sendAt } of nearby) {
      if (!sendAt) continue;
      const key = userId.toString();
      sendsByUser.set(key, [...(sendsByUser.get(key) ?? []), sendAt]);
    }

    const target = { type, id: place._id, name: place.name };
    const [campaign] = await CampaignModel.create(
      [{ ...input, target, createdBy: actor.id, createdAt: now }],
      { session },
    );
    const plan = audience.map((user) => ({
      campaignId: campaign!._id,
      userId: user._id,
      ...planSend(input.scheduledAt, sendsByUser.get(user._id.toString()) ?? []),
    }));
    await PlannedNotificationModel.insertMany(plan, { session });

    await AuditLogModel.create(
      [
        {
          actor,
          action: 'create_campaign',
          target: { type: 'campaign', id: campaign!._id },
          before: null,
          after: {
            title: input.title,
            target,
            scheduledAt: input.scheduledAt,
            summary: summarise(plan),
          },
          createdAt: now,
        },
      ],
      { session },
    );
    return campaign!._id.toString();
  });
  return getCampaign(id);
}

export async function listCampaigns() {
  const campaigns = await CampaignModel.find().sort({ createdAt: -1 }).limit(50).lean();
  return { items: campaigns.map(toDto) };
}

export async function getCampaign(id: string) {
  const campaign = await CampaignModel.findById(id).lean();
  if (!campaign) throw notFound('This campaign does not exist.');
  const lines = await PlannedNotificationModel.find({ campaignId: campaign._id }).lean();
  const users = await UserModel.find({ _id: { $in: lines.map((l) => l.userId) } }).lean();
  const nameById = new Map(users.map((u) => [u._id.toString(), u.displayName]));

  return {
    ...toDto(campaign),
    summary: summarise(lines),
    plan: lines
      .map((line) => ({
        userId: line.userId.toString(),
        displayName: nameById.get(line.userId.toString()) ?? null,
        status: line.status,
        sendAt: line.sendAt,
      }))
      .sort((a, b) => (a.displayName ?? '').localeCompare(b.displayName ?? '')),
  };
}

const toDto = (campaign: Campaign) => ({
  id: campaign._id.toString(),
  title: campaign.title,
  message: campaign.message,
  target: { type: campaign.target.type, name: campaign.target.name },
  scheduledAt: campaign.scheduledAt,
  createdAt: campaign.createdAt,
});

const summarise = (plan: { status: PlanStatus }[]) => ({
  audience: plan.length,
  onTime: plan.filter((l) => l.status === 'on_time').length,
  delayed: plan.filter((l) => l.status === 'delayed').length,
  skipped: plan.filter((l) => l.status === 'skipped').length,
});
