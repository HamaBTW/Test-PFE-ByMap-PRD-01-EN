import type { AuditEntry } from '../../core/api.types';
import { describeChanges } from './describe-changes';

describe('describeChanges', () => {
  it('lists only what the action changed', () => {
    const entry: AuditEntry = {
      id: '1',
      actor: { email: 'admin@bymap.example', role: 'admin' },
      action: 'warn_author',
      reason: 'First offence',
      createdAt: '2026-01-01T00:00:00Z',
      before: {
        post: { status: 'published' },
        author: { status: 'active', warningCount: 0 },
        reports: { ids: ['a', 'b'], status: 'open' },
      },
      after: {
        post: { status: 'published' },
        author: { status: 'active', warningCount: 1 },
        reports: { ids: ['a', 'b'], status: 'actioned' },
      },
    };
    expect(describeChanges(entry)).toEqual(['Warnings: 0 → 1', '2 reports: Open → Action taken']);
  });
});
