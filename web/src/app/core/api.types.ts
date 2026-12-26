export type Role = 'admin' | 'moderator';
export type ReportStatus = 'open' | 'dismissed' | 'actioned';
export type ReportReason = 'spam' | 'scam' | 'hateful' | 'other';
export type DecisionAction = 'dismiss' | 'remove_post' | 'warn_author' | 'suspend_author';
export type PostStatus = 'published' | 'removed';
export type UserStatus = 'active' | 'suspended';
export type PlanStatus = 'on_time' | 'delayed' | 'skipped';

export interface SessionUser {
  email: string;
  role: Role;
}

export interface Page<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
}

export interface City {
  id: string;
  name: string;
  zones: { id: string; name: string }[];
}

export interface ReportSummary {
  id: string;
  reason: ReportReason;
  status: ReportStatus;
  createdAt: string;
  closedAt: string | null;
  city: string | null;
  post?: { id: string; placeName: string; content: string };
}

export interface ReportDetail {
  id: string;
  reason: ReportReason;
  status: ReportStatus;
  createdAt: string;
  closedAt: string | null;
  reporter: string | null;
  decision: { action: DecisionAction; reason: string; by: string | null } | null;
  post: {
    id: string;
    placeName: string;
    content: string;
    status: PostStatus;
    createdAt: string;
    city: string | null;
    zone: string | null;
  };
  author: { id: string; displayName: string; status: UserStatus; warningCount: number } | null;
  otherReports: { id: string; reason: ReportReason; status: ReportStatus; createdAt: string }[];
  openReportsOnPost: number;
}

export interface DecisionResult {
  action: DecisionAction;
  status: ReportStatus;
  closedReports: number;
}

/** State saved by a moderation decision. */
export interface DecisionSnapshot {
  post: { status: PostStatus };
  author: { status: UserStatus; warningCount: number };
  reports: { ids: string[]; status: ReportStatus };
}

export interface CampaignSnapshot {
  title: string;
  target: { type: 'city' | 'zone'; name: string };
  summary: PlanSummary;
}

interface AuditEntryBase {
  id: string;
  actor: SessionUser;
  reason: string | null;
  createdAt: string;
}

export type AuditEntry =
  | (AuditEntryBase & {
      action: DecisionAction;
      before: DecisionSnapshot;
      after: DecisionSnapshot;
    })
  | (AuditEntryBase & { action: 'create_campaign'; before: null; after: CampaignSnapshot });

export interface DayCount {
  date: string;
  received: number;
  handled: number;
}

export interface StatsData {
  from: string;
  to: string;
  totals: { received: number; handled: number; openNow: number };
  averageHandlingMs: number | null;
  days: DayCount[];
  cities: { id: string; name: string; received: number; handled: number }[];
}

export interface PlanSummary {
  audience: number;
  onTime: number;
  delayed: number;
  skipped: number;
}

export interface CampaignSummary {
  id: string;
  title: string;
  message: string;
  target: { type: 'city' | 'zone'; name: string };
  scheduledAt: string;
  createdAt: string;
}

export interface CampaignDetail extends CampaignSummary {
  summary: PlanSummary;
  plan: {
    userId: string;
    displayName: string | null;
    status: PlanStatus;
    sendAt: string | null;
  }[];
}
