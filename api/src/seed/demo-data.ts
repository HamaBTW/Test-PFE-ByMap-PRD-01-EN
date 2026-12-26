import { Types } from 'mongoose';
import { DAY_MS, HOUR_MS } from '../lib/time.js';
import type { AuditLog } from '../models/audit-log.js';
import type { City, Zone } from '../models/place.js';
import type { Post } from '../models/post.js';
import type { DecisionAction, Report, ReportReason, ReportStatus } from '../models/report.js';
import type { Staff } from '../models/staff.js';
import type { User } from '../models/user.js';
import { snapshot } from '../services/decision.service.js';

/**
 * Invented demo data. Only the city and district names are real; people, shops and posts are not.
 * The random generator has a fixed seed: every run gives the same content, with dates relative
 * to `now`.
 */
const PLACES: Record<string, string[]> = {
  'Sidi Bouzid': ['Centre-ville', 'Cité Ennour', 'Cité El Khadra', 'Route de Gafsa'],
  Sfax: ['Médina', 'Sakiet Ezzit', 'Sakiet Eddaier', 'Route de Tunis'],
  Tunis: ['La Marsa', 'Le Bardo', 'Lafayette', 'El Menzah'],
};
const USER_COUNT = 50;
const POST_COUNT = 200;
/** Number of reports on each reported post, for posts already handled and posts still waiting. */
const HANDLED_GROUPS = [1, 2, 1, 3, 1, 1, 2, 1, 1, 2, 1, 1, 3, 1, 1, 2, 1, 1, 1, 2, 1, 1];
const OPEN_GROUPS = [3, 1, 1, 2, 1, 1, 4, 1, 2, 1, 1, 1, 2, 1, 1, 3, 1, 1, 2, 1, 1, 1, 2, 1, 1];

const NAMES_A = ['Olive', 'Jasmine', 'Harbour', 'Desert', 'Citrus', 'Mosaic', 'Sunny', 'Cactus'];
const NAMES_B = ['Reader', 'Walker', 'Baker', 'Cyclist', 'Gardener', 'Painter', 'Traveller'];
const SHOPS = ['Café', 'Bakery', 'Bookshop', 'Grocery', 'Pharmacy', 'Garage', 'Florist', 'Gym'];
const SHOP_NAMES = ['El Amal', 'Yasmine', 'Le Palmier', 'Ennakhil', 'La Rose', 'El Baraka'];
const NORMAL_POSTS = [
  'New opening hours this week: we are open until 8 pm.',
  '20% off everything on Saturday. Come and see us!',
  'Does anyone know if this place is open on Sunday?',
  'Great service today, I recommend it.',
  'We are looking for a part-time assistant. Ask at the counter.',
  'Fresh products every morning from 7 am.',
];
const REPORTED_POSTS: Record<ReportReason, string[]> = {
  spam: [
    'BUY NOW!!! Best prices!!! Share with 20 friends!!!',
    'Follow my page, follow my page, follow my page.',
  ],
  scam: [
    'You have won a phone! Send 50 dinars to receive your prize.',
    'Double your money in two days, guaranteed. Pay the deposit first.',
  ],
  hateful: [
    '[Demo text standing in for a hateful comment about a group of residents.]',
    '[Demo text standing in for insults aimed at the shop staff.]',
  ],
  other: [
    'This shop closed a year ago, but the offer is still being posted.',
    'The photo does not show this place at all.',
  ],
};
const DECISION_REASONS: Record<DecisionAction, string> = {
  dismiss: 'Checked the post: it follows the rules.',
  remove_post: 'The post breaks the publishing rules.',
  warn_author: 'First offence: a warning is enough.',
  suspend_author: 'Repeated scam attempts from this account.',
};
const REASONS: ReportReason[] = ['spam', 'scam', 'hateful', 'other'];
const HANDLED_ACTIONS: DecisionAction[] = ['dismiss', 'remove_post', 'warn_author', 'remove_post'];

/** Small seeded generator (mulberry32), enough for repeatable demo data. */
function createRandom(seed: number) {
  let state = seed;
  const next = () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    between: (min: number, max: number) => min + next() * (max - min),
    pick: <T>(items: readonly T[]): T => items[Math.floor(next() * items.length)]!,
  };
}

export interface DemoStaff {
  admin: Staff;
  moderator: Staff;
}

export function buildDemoData(now: Date, staff: DemoStaff) {
  const random = createRandom(2027);
  const ago = (ms: number) => new Date(now.getTime() - ms);

  const cities: City[] = [];
  const zones: Zone[] = [];
  for (const [name, zoneNames] of Object.entries(PLACES)) {
    const city = { _id: new Types.ObjectId(), name };
    cities.push(city);
    zones.push(
      ...zoneNames.map((zone) => ({ _id: new Types.ObjectId(), name: zone, cityId: city._id })),
    );
  }

  const users: User[] = Array.from({ length: USER_COUNT }, (_, i) => {
    const zone = zones[i % zones.length]!;
    const name = `${NAMES_A[i % NAMES_A.length]} ${NAMES_B[i % NAMES_B.length]}`;
    return {
      _id: new Types.ObjectId(),
      displayName: `${name} ${String(i + 1).padStart(2, '0')}`,
      cityId: zone.cityId,
      zoneId: zone._id,
      status: 'active',
      warningCount: 0,
    };
  });

  const posts: Post[] = Array.from({ length: POST_COUNT }, (_, i) => {
    const author = users[i % users.length]!;
    return {
      _id: new Types.ObjectId(),
      authorId: author._id,
      cityId: author.cityId,
      zoneId: author.zoneId,
      placeName: `${random.pick(SHOPS)} ${random.pick(SHOP_NAMES)}`,
      content: random.pick(NORMAL_POSTS),
      status: 'published',
      // Older than every report, so a post always exists before it is reported.
      createdAt: ago(random.between(30, 60) * DAY_MS),
    };
  });

  const reports: Report[] = [];
  const auditLogs: AuditLog[] = [];

  /** Adds reports to one post, the first `firstAgo` ms ago and the others within the next day. */
  const reportPost = (post: Post, count: number, firstAgo: number, reason: ReportReason) => {
    post.content = random.pick(REPORTED_POSTS[reason]);
    const reporters = users.filter((u) => !u._id.equals(post.authorId));
    const offset = Math.floor(random.between(0, reporters.length));
    return Array.from({ length: count }, (_, i): Report => ({
      _id: new Types.ObjectId(),
      postId: post._id,
      // Consecutive users: nobody reports the same post twice.
      reporterId: reporters[(offset + i) % reporters.length]!._id,
      cityId: post.cityId,
      reason: i === 0 ? reason : random.pick([reason, reason, 'other' as const]),
      status: 'open',
      createdAt: ago(firstAgo - (i === 0 ? 0 : random.between(0, Math.min(DAY_MS, firstAgo)))),
      closedAt: null,
      decision: null,
    }));
  };

  // Reported posts are the first ones of the list, one per author, so that a past decision about
  // an author never contradicts a report on another of their posts.
  const reportedPosts = posts.slice(0, HANDLED_GROUPS.length + OPEN_GROUPS.length);

  HANDLED_GROUPS.forEach((count, i) => {
    const post = reportedPosts[i]!;
    const author = users.find((u) => u._id.equals(post.authorId))!;
    // The single past suspension is a scam handled by the admin.
    const action = i === 1 ? 'suspend_author' : HANDLED_ACTIONS[i % HANDLED_ACTIONS.length]!;
    const actor = action === 'suspend_author' || i % 5 === 0 ? staff.admin : staff.moderator;

    // From 29.5 to 4 days ago: even the slowest decision (3 days later) is in the past.
    const firstAgo = (29.5 - (i * 25.5) / (HANDLED_GROUPS.length - 1)) * DAY_MS;
    const group = reportPost(post, count, firstAgo, REASONS[i % REASONS.length]!);
    const lastReport = Math.max(...group.map((r) => r.createdAt.getTime()));
    const closedAt = new Date(lastReport + random.between(1, 47) * HOUR_MS);

    const ids = group.map((r) => r._id);
    const status: ReportStatus = action === 'dismiss' ? 'dismissed' : 'actioned';
    const before = snapshot(post, author, ids, 'open');
    if (action === 'remove_post') post.status = 'removed';
    if (action === 'warn_author') author.warningCount += 1;
    if (action === 'suspend_author') author.status = 'suspended';

    const reason = DECISION_REASONS[action];
    for (const report of group) {
      report.status = status;
      report.closedAt = closedAt;
      report.decision = { action, reason, staffId: actor._id };
    }
    reports.push(...group);
    auditLogs.push({
      _id: new Types.ObjectId(),
      actor: { id: actor._id, email: actor.email, role: actor.role },
      action,
      target: { type: 'post', id: post._id },
      reason,
      before,
      after: snapshot(post, author, ids, status),
      createdAt: closedAt,
    });
  });

  OPEN_GROUPS.forEach((count, i) => {
    const post = reportedPosts[HANDLED_GROUPS.length + i]!;
    // Mostly recent, with a few that have waited up to ten days.
    const firstAgo = random.between(0.1, i % 6 === 0 ? 10 : 4) * DAY_MS;
    reports.push(...reportPost(post, count, firstAgo, REASONS[i % REASONS.length]!));
  });

  return { cities, zones, users, posts, reports, auditLogs };
}
