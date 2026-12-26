import { Types } from 'mongoose';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuditLogModel } from '../src/models/audit-log.js';
import { PostModel } from '../src/models/post.js';
import { ReportModel } from '../src/models/report.js';
import type { Role } from '../src/models/staff.js';
import { UserModel } from '../src/models/user.js';
import {
  createCity,
  createReportedPost,
  createStaff,
  emailOf,
  signIn,
  testApp,
  useDatabase,
} from './helpers.js';

useDatabase();

let headers: Record<Role, { Authorization: string }>;
let place: Awaited<ReturnType<typeof createCity>>;
beforeEach(async () => {
  await createStaff();
  headers = { admin: await signIn('admin'), moderator: await signIn('moderator') };
  place = await createCity();
});

const decide = (reportId: string, body: object, role: Role = 'moderator') =>
  testApp().post(`/api/reports/${reportId}/decision`).set(headers[role]).send(body);

/** Current state of a post, its author and its reports. */
async function stateOf({ post, author }: Awaited<ReturnType<typeof createReportedPost>>) {
  const [savedPost, savedAuthor, reports] = await Promise.all([
    PostModel.findById(post._id).lean(),
    UserModel.findById(author._id).lean(),
    ReportModel.find({ postId: post._id }).lean(),
  ]);
  return {
    post: savedPost?.status,
    author: savedAuthor?.status,
    warnings: savedAuthor?.warningCount,
    reports: reports.map((r) => r.status),
  };
}
const UNTOUCHED = { post: 'published', author: 'active', warnings: 0, reports: ['open'] };

describe('decision effects', () => {
  it.each([
    ['dismiss', { ...UNTOUCHED, reports: ['dismissed'] }],
    ['remove_post', { ...UNTOUCHED, post: 'removed', reports: ['actioned'] }],
    ['warn_author', { ...UNTOUCHED, warnings: 1, reports: ['actioned'] }],
    ['suspend_author', { ...UNTOUCHED, author: 'suspended', reports: ['actioned'] }],
  ])('%s has only its own effect', async (action, expected) => {
    const reported = await createReportedPost(place);

    const res = await decide(reported.reportId, { action, reason: 'Checked' }, 'admin');

    expect(res.status).toBe(200);
    expect(await stateOf(reported)).toEqual(expected);
  });

  it('closes every open report on the post and leaves the others alone', async () => {
    const earlier = new Date('2026-01-03T10:00:00Z');
    const reported = await createReportedPost(place, [
      {},
      {},
      {},
      { status: 'dismissed', closedAt: earlier },
    ]);
    const other = await createReportedPost(place);

    const res = await decide(reported.reportId, { action: 'remove_post', reason: 'Spam' });

    expect(res.body.closedReports).toBe(3);
    const saved = await ReportModel.find({ postId: reported.post._id }).lean();
    expect(saved.filter((r) => r.status === 'actioned')).toHaveLength(3);
    expect(saved.filter((r) => r.decision?.reason === 'Spam')).toHaveLength(3);
    expect(saved.find((r) => r.status === 'dismissed')?.closedAt).toEqual(earlier);
    expect(await stateOf(other)).toEqual(UNTOUCHED);
  });
});

describe('refused decisions', () => {
  it.each([
    ['no reason', { action: 'dismiss' }],
    ['a blank reason', { action: 'dismiss', reason: '   ' }],
    ['an unknown action', { action: 'delete_everything', reason: 'Checked' }],
  ])('refuses %s', async (_name, body) => {
    const reported = await createReportedPost(place);
    expect((await decide(reported.reportId, body)).status).toBe(400);
    expect(await stateOf(reported)).toEqual(UNTOUCHED);
  });

  it('answers 404 for an unknown report', async () => {
    const res = await decide(new Types.ObjectId().toString(), { action: 'dismiss', reason: 'Ok' });
    expect(res.status).toBe(404);
  });

  it('refuses a second decision on a closed report', async () => {
    const reported = await createReportedPost(place);
    await decide(reported.reportId, { action: 'dismiss', reason: 'Fine' });

    const res = await decide(reported.reportId, { action: 'remove_post', reason: 'Not fine' });

    expect(res.status).toBe(409);
    expect((await stateOf(reported)).post).toBe('published');
  });

  it('accepts only one of several simultaneous decisions', async () => {
    const reported = await createReportedPost(place, [{}, {}]);
    const ids = reported.reports.map((r) => r._id.toString());

    const results = await Promise.all(
      [...ids, ...ids].map((id) => decide(id, { action: 'warn_author', reason: 'Warning' })),
    );

    expect(results.map((r) => r.status).sort()).toEqual([200, 409, 409, 409]);
    expect((await stateOf(reported)).warnings).toBe(1);
    expect(await AuditLogModel.countDocuments()).toBe(1);
  });

  it('saves nothing if the audit entry cannot be written', async () => {
    const reported = await createReportedPost(place);
    const create = vi.spyOn(AuditLogModel, 'create').mockRejectedValueOnce(new Error('disk full'));
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});

    const res = await decide(reported.reportId, { action: 'remove_post', reason: 'Spam' });

    expect(res.status).toBe(500);
    expect(JSON.stringify(res.body)).not.toContain('disk full');
    expect(await stateOf(reported)).toEqual(UNTOUCHED);
    create.mockRestore();
    consoleError.mockRestore();
  });
});

describe('permissions', () => {
  it('stops a moderator from suspending an author, and changes nothing', async () => {
    const reported = await createReportedPost(place);

    const res = await decide(reported.reportId, { action: 'suspend_author', reason: 'Scam' });

    expect(res.status).toBe(403);
    expect(await stateOf(reported)).toEqual(UNTOUCHED);
    expect(await AuditLogModel.countDocuments()).toBe(0);
  });

  it('lets only an admin read the log', async () => {
    const read = (role: Role) => testApp().get('/api/audit-logs').set(headers[role]);
    expect((await read('moderator')).status).toBe(403);
    expect((await read('admin')).status).toBe(200);
  });
});

describe('audit log', () => {
  it('records who, what, when, why, and the state before and after', async () => {
    const reported = await createReportedPost(place, [{}, {}]);
    const start = Date.now();
    await decide(reported.reportId, { action: 'warn_author', reason: 'First offence' });

    const { body } = await testApp().get('/api/audit-logs').set(headers.admin);

    expect(body.total).toBe(1);
    const entry = body.items[0];
    const ids = reported.reports.map((r) => r._id.toString());
    expect(entry).toMatchObject({
      actor: { email: emailOf('moderator'), role: 'moderator' },
      action: 'warn_author',
      target: { type: 'post', id: reported.post._id.toString() },
      reason: 'First offence',
      before: { author: { warningCount: 0 }, reports: { status: 'open' } },
      after: { author: { warningCount: 1 }, reports: { status: 'actioned' } },
    });
    expect(entry.after.reports.ids.sort()).toEqual(ids.sort());
    expect(Date.parse(entry.createdAt)).toBeGreaterThanOrEqual(start);
  });

  it('offers no way to change an entry, even to an admin', async () => {
    const reported = await createReportedPost(place);
    await decide(reported.reportId, { action: 'dismiss', reason: 'Fine' });
    const entry = (await AuditLogModel.findOne())!;
    const before = entry.toObject();

    for (const path of ['/api/audit-logs', `/api/audit-logs/${entry.id}`]) {
      for (const method of ['post', 'put', 'patch', 'delete'] as const) {
        const res = await testApp()[method](path).set(headers.admin).send({ reason: 'Changed' });
        expect(res.status).toBe(404);
      }
    }
    await expect(AuditLogModel.updateOne({}, { reason: 'Changed' })).rejects.toThrow();
    await expect(AuditLogModel.deleteMany({})).rejects.toThrow();
    await expect(entry.set('reason', 'Changed').save()).rejects.toThrow();
    await expect(entry.deleteOne()).rejects.toThrow();
    await expect(
      AuditLogModel.bulkWrite([{ deleteOne: { filter: { _id: entry._id } } }]),
    ).rejects.toThrow();

    expect((await AuditLogModel.findById(entry._id))?.toObject()).toEqual(before);
  });
});
