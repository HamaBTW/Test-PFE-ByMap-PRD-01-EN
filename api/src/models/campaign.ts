import { Schema, model, type Types } from 'mongoose';

export const TARGET_TYPES = ['city', 'zone'] as const;
export type TargetType = (typeof TARGET_TYPES)[number];

/** `on_time`: sent as asked. `delayed`: moved out of quiet hours. `skipped`: cap reached. */
export const PLAN_STATUSES = ['on_time', 'delayed', 'skipped'] as const;
export type PlanStatus = (typeof PLAN_STATUSES)[number];

export interface Campaign {
  _id: Types.ObjectId;
  title: string;
  message: string;
  target: { type: TargetType; id: Types.ObjectId; name: string };
  scheduledAt: Date;
  createdBy: Types.ObjectId;
  createdAt: Date;
}

/** One line of a send plan. Nothing is really sent. */
export interface PlannedNotification {
  _id: Types.ObjectId;
  campaignId: Types.ObjectId;
  userId: Types.ObjectId;
  status: PlanStatus;
  /** Null when the user is skipped. */
  sendAt: Date | null;
}

export const CampaignModel = model(
  'Campaign',
  new Schema<Campaign>({
    title: { type: String, required: true },
    message: { type: String, required: true },
    target: {
      type: { type: String, enum: TARGET_TYPES, required: true },
      id: { type: Schema.Types.ObjectId, required: true },
      name: { type: String, required: true },
    },
    scheduledAt: { type: Date, required: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'Staff', required: true },
    createdAt: { type: Date, required: true, index: true },
  }),
  'campaigns',
);

const plannedSchema = new Schema<PlannedNotification>({
  campaignId: { type: Schema.Types.ObjectId, ref: 'Campaign', required: true, index: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  status: { type: String, enum: PLAN_STATUSES, required: true },
  sendAt: { type: Date, default: null },
});
// Looking up a user's other notifications for the cap.
plannedSchema.index({ userId: 1, sendAt: 1 });

export const PlannedNotificationModel = model(
  'PlannedNotification',
  plannedSchema,
  'plannedNotifications',
);
