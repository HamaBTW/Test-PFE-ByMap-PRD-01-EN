import { Schema, model, type Types } from 'mongoose';

export const REPORT_REASONS = ['spam', 'scam', 'hateful', 'other'] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

export const REPORT_STATUSES = ['open', 'dismissed', 'actioned'] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

export const DECISION_ACTIONS = [
  'dismiss',
  'remove_post',
  'warn_author',
  'suspend_author',
] as const;
export type DecisionAction = (typeof DECISION_ACTIONS)[number];

export interface Decision {
  action: DecisionAction;
  reason: string;
  staffId: Types.ObjectId;
}

export interface Report {
  _id: Types.ObjectId;
  postId: Types.ObjectId;
  reporterId: Types.ObjectId;
  /** Copied from the post so the queue and statistics can filter by city without a join. */
  cityId: Types.ObjectId;
  reason: ReportReason;
  status: ReportStatus;
  createdAt: Date;
  closedAt: Date | null;
  decision: Decision | null;
}

const decisionSchema = new Schema<Decision>(
  {
    action: { type: String, enum: DECISION_ACTIONS, required: true },
    reason: { type: String, required: true, trim: true },
    staffId: { type: Schema.Types.ObjectId, ref: 'Staff', required: true },
  },
  { _id: false },
);

const reportSchema = new Schema<Report>({
  postId: { type: Schema.Types.ObjectId, ref: 'Post', required: true },
  reporterId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  cityId: { type: Schema.Types.ObjectId, ref: 'City', required: true },
  reason: { type: String, enum: REPORT_REASONS, required: true },
  status: { type: String, enum: REPORT_STATUSES, default: 'open', required: true },
  createdAt: { type: Date, required: true },
  closedAt: { type: Date, default: null },
  decision: { type: decisionSchema, default: null },
});
// Queue: filter by status, optionally city, oldest first.
reportSchema.index({ status: 1, createdAt: 1, _id: 1 });
reportSchema.index({ cityId: 1, status: 1, createdAt: 1, _id: 1 });
// Closing every open report on a post.
reportSchema.index({ postId: 1, status: 1 });
// Statistics on handled reports.
reportSchema.index({ closedAt: 1 });

export const ReportModel = model('Report', reportSchema, 'reports');
