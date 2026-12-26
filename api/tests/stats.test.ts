import { beforeEach, describe, expect, it } from 'vitest';
import { createCity, createReportedPost, createStaff, signIn, testApp, useDatabase } from './helpers.js';

useDatabase();

let moderator: { Authorization: string };
beforeEach(async () => {
  await createStaff();
  moderator = await signIn('moderator');
});
const getStats = (query: string) => testApp().get(`/api/stats?${query}`).set(moderator);
const at = (iso: string) => new Date(iso);

describe('statistics', () => {
  it('counts per Tunis day and per city, and averages the handling time', async () => {
    const sfax = await createCity('Sfax');
    const tunis = await createCity('Tunis');
    await createReportedPost(sfax, [
      // 23:30 UTC on the 9th is already 00:30 on the 10th in Tunis. Handled in 2 hours.
      {
        createdAt: at('2026-03-09T23:30:00Z'),
        closedAt: at('2026-03-10T01:30:00Z'),
        status: 'dismissed',
      },
      // Handled in 4 hours, still on the 10th.
      {
        createdAt: at('2026-03-10T10:00:00Z'),
        closedAt: at('2026-03-10T14:00:00Z'),
        status: 'actioned',
      },
      // One minute before the period starts in Tunis: not counted.
      { createdAt: at('2026-03-09T22:59:00Z') },
    ]);
    await createReportedPost(tunis, [{ createdAt: at('2026-03-12T09:00:00Z') }]);

    const { status, body } = await getStats('from=2026-03-10&to=2026-03-12');

    expect(status).toBe(200);
    expect(body.days).toEqual([
      { date: '2026-03-10', received: 2, handled: 2 },
      { date: '2026-03-11', received: 0, handled: 0 },
      { date: '2026-03-12', received: 1, handled: 0 },
    ]);
    expect(body.cities).toMatchObject([
      { name: 'Sfax', received: 2, handled: 2 },
      { name: 'Tunis', received: 1, handled: 0 },
    ]);
    expect(body.totals).toEqual({ received: 3, handled: 2, openNow: 2 });
    expect(body.averageHandlingMs).toBe(3 * 60 * 60 * 1000);
  });

  it('can be limited to one city, and gives no average when nothing was handled', async () => {
    const sfax = await createCity('Sfax');
    const tunis = await createCity('Tunis');
    await createReportedPost(sfax, [{ createdAt: at('2026-03-10T09:00:00Z') }]);
    await createReportedPost(tunis, [{ createdAt: at('2026-03-10T09:00:00Z') }]);

    const { body } = await getStats(`from=2026-03-10&to=2026-03-10&cityId=${sfax.cityId}`);

    expect(body.totals).toEqual({ received: 1, handled: 0, openNow: 1 });
    expect(body.averageHandlingMs).toBeNull();
  });

  it('covers the last 30 days by default', async () => {
    expect((await getStats('')).body.days).toHaveLength(30);
  });

  it.each(['from=2026-03-12&to=2026-03-10', 'from=2020-01-01&to=2026-01-01', 'from=yesterday'])(
    'refuses the period %s',
    async (query) => {
      expect((await getStats(query)).status).toBe(400);
    },
  );
});
