import mongoose, { type ClientSession } from 'mongoose';
import { conflict, forbidden, notFound } from '../lib/errors.js';
import { AuditLogModel } from '../models/audit-log.js';
import { type Post, PostModel } from '../models/post.js';
import { type DecisionAction, ReportModel, type ReportStatus } from '../models/report.js';
import { type User, UserModel } from '../models/user.js';
import type { Actor } from './auth.service.js';

export interface DecisionInput {
  reportId: string;
  action: DecisionAction;
  reason: string;
  actor: Actor;
  now?: Date;
}

/**
 * Applies one decision to a reported post. The effect, the closing of every open report on the
 * post and the audit entry are saved in one transaction: all of them, or none.
 *
 * If two people decide at the same time, both transactions write to the same reports. MongoDB
 * makes one of them retry, it then finds the report closed and answers 409.
 */
export async function decide({ reportId, action, reason, actor, now = new Date() }: DecisionInput) {
  if (action === 'suspend_author' && actor.role !== 'admin') {
    throw forbidden('Only an admin can suspend an account.');
  }

  return mongoose.connection.transaction(async (session) => {
    const report = await ReportModel.findById(reportId).session(session).lean();
    if (!report) throw notFound('This report does not exist.');
    if (report.status !== 'open') throw conflict('This report has already been handled.');

    const post = await PostModel.findById(report.postId).session(session).lean();
    const author = post && (await UserModel.findById(post.authorId).session(session).lean());
    if (!post || !author) throw notFound('The reported post or its author does not exist.');

    const openReports = await ReportModel.find({ postId: post._id, status: 'open' })
      .session(session)
      .select('_id')
      .lean();
    const reportIds = openReports.map((r) => r._id);

    const updated = await applyEffect(action, post, author, session);

    const newStatus: ReportStatus = action === 'dismiss' ? 'dismissed' : 'actioned';
    await ReportModel.updateMany(
      { _id: { $in: reportIds } },
      { status: newStatus, closedAt: now, decision: { action, reason, staffId: actor.id } },
      { session },
    );

    await AuditLogModel.create(
      [
        {
          actor,
          action,
          target: { type: 'post', id: post._id },
          reason,
          before: snapshot(post, author, reportIds, 'open'),
          after: snapshot(updated.post, updated.author, reportIds, newStatus),
          createdAt: now,
        },
      ],
      { session },
    );

    return { action, status: newStatus, closedReports: reportIds.length };
  });
}

async function applyEffect(
  action: DecisionAction,
  post: Post,
  author: User,
  session: ClientSession,
): Promise<{ post: Post; author: User }> {
  switch (action) {
    case 'dismiss':
      return { post, author };
    case 'remove_post':
      if (post.status === 'removed') throw conflict('This post has already been removed.');
      await PostModel.updateOne({ _id: post._id }, { status: 'removed' }, { session });
      return { post: { ...post, status: 'removed' }, author };
    case 'warn_author':
      await UserModel.updateOne({ _id: author._id }, { $inc: { warningCount: 1 } }, { session });
      return { post, author: { ...author, warningCount: author.warningCount + 1 } };
    case 'suspend_author':
      if (author.status === 'suspended') throw conflict('This author is already suspended.');
      await UserModel.updateOne({ _id: author._id }, { status: 'suspended' }, { session });
      return { post, author: { ...author, status: 'suspended' } };
  }
}

/** State recorded in the audit log, before and after a decision. */
export function snapshot(
  post: Post,
  author: User,
  reportIds: mongoose.Types.ObjectId[],
  reportStatus: ReportStatus,
) {
  return {
    post: { id: post._id, status: post.status },
    author: { id: author._id, status: author.status, warningCount: author.warningCount },
    reports: { ids: reportIds, status: reportStatus },
  };
}
