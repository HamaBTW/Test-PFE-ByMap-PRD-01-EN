import { describe, expect, it } from 'vitest';
import { exceedsCap, moveOutOfQuietHours, planSend } from '../src/services/send-plan.js';

/** A moment written in Tunis time (UTC+1). */
const tunis = (dateTime: string) => new Date(`${dateTime}+01:00`);

describe('quiet hours (22:00 to 08:00, Tunis time)', () => {
  it.each([
    ['21:59 is allowed', '2026-05-10T21:59:59', '2026-05-10T21:59:59'],
    ['22:00 waits for the next morning', '2026-05-10T22:00:00', '2026-05-11T08:00:00'],
    ['midnight waits for the same morning', '2026-05-11T00:00:00', '2026-05-11T08:00:00'],
    ['07:59 waits for 08:00', '2026-05-11T07:59:59', '2026-05-11T08:00:00'],
    ['08:00 is allowed', '2026-05-11T08:00:00', '2026-05-11T08:00:00'],
    ['the last evening of the year', '2026-12-31T23:30:00', '2027-01-01T08:00:00'],
  ])('%s', (_name, scheduled, expected) => {
    expect(moveOutOfQuietHours(tunis(scheduled))).toEqual(tunis(expected));
  });
});

describe('cap of 2 notifications per user in any 24 hours', () => {
  const noon = tunis('2026-05-10T12:00:00');

  it('accepts a second notification and refuses a third', () => {
    expect(exceedsCap(noon, [tunis('2026-05-10T09:00:00')])).toBe(false);
    expect(exceedsCap(noon, [tunis('2026-05-10T09:00:00'), tunis('2026-05-10T10:00:00')])).toBe(true);
  });

  it('accepts again exactly 24 hours after the first one, not before', () => {
    const recent = tunis('2026-05-10T09:00:00');
    expect(exceedsCap(noon, [tunis('2026-05-09T12:00:01'), recent])).toBe(true);
    expect(exceedsCap(noon, [tunis('2026-05-09T12:00:00'), recent])).toBe(false);
  });

  it('also counts notifications planned later', () => {
    expect(exceedsCap(noon, [tunis('2026-05-10T18:00:00'), tunis('2026-05-10T19:00:00')])).toBe(true);
    // One on each side, more than 24 hours apart: never three in the same window.
    expect(exceedsCap(noon, [tunis('2026-05-09T20:00:00'), tunis('2026-05-10T21:00:00')])).toBe(false);
  });
});

describe('plan for one user', () => {
  const evening = tunis('2026-05-10T23:00:00');

  it('applies the cap to the moment after quiet hours', () => {
    // 23:00 is within 24 h of both sends; 08:00 the next day is not.
    const existing = [tunis('2026-05-10T08:00:00'), tunis('2026-05-10T09:00:00')];
    expect(planSend(evening, [])).toEqual({
      status: 'delayed',
      sendAt: tunis('2026-05-11T08:00:00'),
    });
    expect(planSend(evening, existing).status).toBe('delayed');
    expect(planSend(tunis('2026-05-10T21:00:00'), existing)).toEqual({
      status: 'skipped',
      sendAt: null,
    });
  });
});
