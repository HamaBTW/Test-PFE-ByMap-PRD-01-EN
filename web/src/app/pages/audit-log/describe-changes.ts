import type { AuditEntry } from '../../core/api.types';
import { STATUS_LABELS, plural } from '../../core/labels';

/** Turns the states before and after an action into short readable lines. */
export function describeChanges(entry: AuditEntry): string[] {
  if (entry.action === 'create_campaign') {
    const { title, target, summary } = entry.after;
    return [
      `“${title}” for ${target.name}`,
      `${plural(summary.audience, 'user')}: ${summary.onTime} as scheduled, ${summary.delayed} delayed, ${summary.skipped} skipped`,
    ];
  }

  const { before, after } = entry;
  const changes: string[] = [];
  if (before.post.status !== after.post.status) {
    changes.push(`Post: ${before.post.status} → ${after.post.status}`);
  }
  if (before.author.status !== after.author.status) {
    changes.push(`Author: ${before.author.status} → ${after.author.status}`);
  }
  if (before.author.warningCount !== after.author.warningCount) {
    changes.push(`Warnings: ${before.author.warningCount} → ${after.author.warningCount}`);
  }
  changes.push(
    `${plural(after.reports.ids.length, 'report')}: ` +
      `${STATUS_LABELS[before.reports.status]} → ${STATUS_LABELS[after.reports.status]}`,
  );
  return changes;
}
