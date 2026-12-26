const HOUR_MS = 60 * 60 * 1000;
const TUNIS_OFFSET_MS = HOUR_MS;

/** Calendar day in Tunis (UTC+1 all year), a number of days ago, as YYYY-MM-DD. */
export const tunisDayAgo = (days: number, now = Date.now()): string =>
  new Date(now + TUNIS_OFFSET_MS - days * 24 * HOUR_MS).toISOString().slice(0, 10);

/** A duration in the two largest useful units, such as "1 d 4 h". */
export function formatDuration(ms: number | null | undefined): string {
  if (ms == null) return '–';
  const minutes = Math.round(ms / 60_000);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ${minutes % 60} min`;
  return `${Math.floor(hours / 24)} d ${hours % 24} h`;
}
