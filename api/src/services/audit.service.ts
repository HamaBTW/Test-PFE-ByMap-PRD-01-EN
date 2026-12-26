import type { Page } from '../lib/validation.js';
import { AuditLogModel } from '../models/audit-log.js';

/** Newest first. This service only reads: entries are written by the actions they describe. */
export async function listAuditLogs({ page, limit }: { page: number; limit: number }) {
  const [logs, total] = await Promise.all([
    AuditLogModel.find()
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    AuditLogModel.countDocuments(),
  ]);
  const items = logs.map(({ _id, actor, action, target, reason, before, after, createdAt }) => ({
    id: _id.toString(),
    actor: { id: actor.id, email: actor.email, role: actor.role },
    action,
    target,
    reason,
    before,
    after,
    createdAt,
  }));
  return { items, page, limit, total } satisfies Page<unknown>;
}
