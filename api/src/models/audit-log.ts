import { Schema, model, type Types } from 'mongoose';
import { DECISION_ACTIONS } from './report.js';
import { ROLES, type Role } from './staff.js';

export const AUDIT_ACTIONS = [...DECISION_ACTIONS, 'create_campaign'] as const;
export type AuditAction = (typeof AUDIT_ACTIONS)[number];

export interface AuditLog {
  _id: Types.ObjectId;
  /** Copied, not referenced: the entry stays true if the staff account changes later. */
  actor: { id: Types.ObjectId; email: string; role: Role };
  action: AuditAction;
  target: { type: 'post' | 'campaign'; id: Types.ObjectId };
  reason: string | null;
  before: Record<string, unknown> | null;
  after: Record<string, unknown>;
  createdAt: Date;
}

const auditLogSchema = new Schema<AuditLog>({
  actor: {
    id: { type: Schema.Types.ObjectId, ref: 'Staff', required: true },
    email: { type: String, required: true },
    role: { type: String, enum: ROLES, required: true },
  },
  action: { type: String, enum: AUDIT_ACTIONS, required: true },
  target: {
    type: { type: String, enum: ['post', 'campaign'], required: true },
    id: { type: Schema.Types.ObjectId, required: true },
  },
  reason: { type: String, default: null },
  before: { type: Schema.Types.Mixed, default: null },
  after: { type: Schema.Types.Mixed, required: true },
  createdAt: { type: Date, required: true },
});
auditLogSchema.index({ createdAt: -1, _id: -1 });

// Second line of defence: the API has no route that changes the log, and the model refuses too.
const refuse = () => {
  throw new Error('Audit log entries cannot be changed or deleted.');
};
auditLogSchema.pre(
  [
    'updateOne',
    'updateMany',
    'replaceOne',
    'findOneAndUpdate',
    'findOneAndReplace',
    'findOneAndDelete',
    'deleteOne',
    'deleteMany',
  ],
  { query: true, document: true },
  refuse,
);
auditLogSchema.pre('bulkWrite', refuse);
auditLogSchema.pre('save', function () {
  if (!this.isNew) refuse();
});

export const AuditLogModel = model('AuditLog', auditLogSchema, 'auditLogs');
