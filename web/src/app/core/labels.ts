import type { AuditEntry, PlanStatus, ReportReason, ReportStatus, Role } from './api.types';

export const ROLE_LABELS: Record<Role, string> = { admin: 'Admin', moderator: 'Moderator' };

export const REASON_LABELS: Record<ReportReason, string> = {
  spam: 'Spam',
  scam: 'Scam',
  hateful: 'Hateful content',
  other: 'Other',
};

export const STATUS_LABELS: Record<ReportStatus, string> = {
  open: 'Open',
  dismissed: 'Dismissed',
  actioned: 'Action taken',
};

export const ACTION_LABELS: Record<AuditEntry['action'], string> = {
  dismiss: 'Dismissed the report',
  remove_post: 'Removed the post',
  warn_author: 'Warned the author',
  suspend_author: 'Suspended the author',
  create_campaign: 'Created a campaign',
};

export const PLAN_LABELS: Record<PlanStatus, string> = {
  on_time: 'As scheduled',
  delayed: 'Delayed: quiet hours',
  skipped: 'Skipped: 2 notifications in 24 h',
};

export const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;
