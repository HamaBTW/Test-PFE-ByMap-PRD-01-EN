/**
 * Tunis time helpers. Tunisia has used UTC+1 all year since 2009 (no daylight saving time),
 * so a fixed offset is enough here. MongoDB queries use the zone name instead.
 */
export const TUNIS_TIMEZONE = 'Africa/Tunis';
export const HOUR_MS = 60 * 60 * 1000;
export const DAY_MS = 24 * HOUR_MS;
const TUNIS_OFFSET_MS = HOUR_MS;

/** Calendar day in Tunis, as YYYY-MM-DD. */
export const toTunisDay = (date: Date): string =>
  new Date(date.getTime() + TUNIS_OFFSET_MS).toISOString().slice(0, 10);

/** Moment at which a Tunis calendar day starts. */
export const startOfTunisDay = (day: string): Date =>
  new Date(Date.parse(`${day}T00:00:00Z`) - TUNIS_OFFSET_MS);

export const tunisHour = (date: Date): number =>
  new Date(date.getTime() + TUNIS_OFFSET_MS).getUTCHours();

/** Moves a YYYY-MM-DD day by a number of days. */
export const addDays = (day: string, count: number): string =>
  new Date(Date.parse(`${day}T00:00:00Z`) + count * DAY_MS).toISOString().slice(0, 10);

/** Every day from `from` to `to`, both included. */
export function daysBetween(from: string, to: string): string[] {
  const days: string[] = [];
  for (let day = from; day <= to; day = addDays(day, 1)) days.push(day);
  return days;
}
