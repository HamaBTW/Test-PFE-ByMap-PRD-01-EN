import { DAY_MS, HOUR_MS, startOfTunisDay, addDays, toTunisDay, tunisHour } from '../lib/time.js';
import type { PlanStatus } from '../models/campaign.js';

/** Pure rules of the send plan: no database, so they are easy to unit test. */
export const QUIET_START_HOUR = 22;
export const QUIET_END_HOUR = 8;
export const MAX_PER_WINDOW = 2;
export const WINDOW_MS = DAY_MS;

export const isQuietHour = (date: Date): boolean => {
  const hour = tunisHour(date);
  return hour >= QUIET_START_HOUR || hour < QUIET_END_HOUR;
};

/** Returns the same moment, or the next 08:00 in Tunis if it falls in quiet hours. */
export function moveOutOfQuietHours(date: Date): Date {
  if (!isQuietHour(date)) return date;
  const today = toTunisDay(date);
  const day = tunisHour(date) >= QUIET_START_HOUR ? addDays(today, 1) : today;
  return new Date(startOfTunisDay(day).getTime() + QUIET_END_HOUR * HOUR_MS);
}

/**
 * True if adding `sendAt` would put more than the allowed number of notifications in some
 * 24-hour window. `existing` may hold sends planned before and after `sendAt`.
 */
export function exceedsCap(sendAt: Date, existing: Date[]): boolean {
  const times = [...existing, sendAt].map((d) => d.getTime()).sort((a, b) => a - b);
  return times.some((time, i) => {
    const next = times[i + MAX_PER_WINDOW];
    return next !== undefined && next - time < WINDOW_MS;
  });
}

export function planSend(
  scheduledAt: Date,
  existing: Date[],
): { status: PlanStatus; sendAt: Date | null } {
  const sendAt = moveOutOfQuietHours(scheduledAt);
  if (exceedsCap(sendAt, existing)) return { status: 'skipped', sendAt: null };
  return { status: sendAt.getTime() === scheduledAt.getTime() ? 'on_time' : 'delayed', sendAt };
}
