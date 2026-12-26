import { Types } from 'mongoose';
import { beforeEach, describe, expect, it } from 'vitest';
import { createCity, createReportedPost, createStaff, signIn, testApp, useDatabase } from './helpers.js';

useDatabase();

let moderator: { Authorization: string };
beforeEach(async () => {
  await createStaff();
  moderator = await signIn('moderator');
});

const get = (path: string) => testApp().get(path).set(moderator);
const day = (n: number) => new Date(Date.UTC(2026, 0, n));

describe('report list', () => {
  it('is sorted oldest first and split into pages that do not overlap', async () => {
    const sfax = await createCity();
    await createReportedPost(sfax, [3, 1, 5, 2, 4].map((n) => ({ createdAt: day(n) })));

    const first = await get('/api/reports?limit=2&page=1');
    const second = await get('/api/reports?limit=2&page=2');
    const last = await get('/api/reports?limit=2&page=3');

    expect(first.body.total).toBe(5);
    const dates = [first, second, last].flatMap((res) =>
      res.body.items.map((r: { createdAt: string }) => r.createdAt),
    );
    expect(dates).toEqual([1, 2, 3, 4, 5].map((n) => day(n).toISOString()));
  });

  it('filters by status, reason and city, alone or together', async () => {
    const sfax = await createCity('Sfax');
    const tunis = await createCity('Tunis');
    await createReportedPost(sfax, [
      { reason: 'scam' },
      { reason: 'spam' },
      { reason: 'scam', status: 'dismissed', closedAt: day(3) },
    ]);
    await createReportedPost(tunis, [{ reason: 'scam' }]);

    const count = async (query: string) => (await get(`/api/reports?${query}`)).body.total;

    expect(await count('status=open')).toBe(3);
    expect(await count('reason=scam')).toBe(3);
    expect(await count(`cityId=${sfax.cityId}`)).toBe(3);
    expect(await count(`status=open&reason=scam&cityId=${sfax.cityId}`)).toBe(1);
  });

  it.each([
    'status=unknown',
    'reason=unknown',
    'cityId=abc',
    'page=0',
    'limit=1000',
    'city=Sfax',
    'status[$ne]=open',
  ])(
    'refuses the invalid filter %s',
    async (query) => {
      expect((await get(`/api/reports?${query}`)).status).toBe(400);
    },
  );
});

describe('report detail', () => {
  it('returns the report with its post, author and other reports', async () => {
    const { reportId, post, author } = await createReportedPost(await createCity(), [{}, {}]);

    const res = await get(`/api/reports/${reportId}`);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      id: reportId,
      post: { id: post._id.toString(), content: post.content, status: 'published', city: 'Sfax' },
      author: { id: author._id.toString(), status: 'active', warningCount: 0 },
      openReportsOnPost: 2,
    });
    expect(res.body.otherReports).toHaveLength(1);
  });

  it('answers 404 for an unknown report and 400 for an invalid id', async () => {
    expect((await get(`/api/reports/${new Types.ObjectId()}`)).status).toBe(404);
    expect((await get('/api/reports/not-an-id')).status).toBe(400);
  });
});
