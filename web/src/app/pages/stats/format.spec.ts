import { formatDuration, tunisDayAgo } from './format';

describe('statistics formatting', () => {
  it('writes durations with useful units', () => {
    const minute = 60_000;
    expect(formatDuration(null)).toBe('–');
    expect(formatDuration(45 * minute)).toBe('45 min');
    expect(formatDuration(150 * minute)).toBe('2 h 30 min');
    expect(formatDuration(28 * 60 * minute)).toBe('1 d 4 h');
  });

  it('uses the Tunis day, not the UTC day', () => {
    const lateEvening = Date.parse('2026-03-09T23:30:00Z');
    expect(tunisDayAgo(0, lateEvening)).toBe('2026-03-10');
    expect(tunisDayAgo(29, lateEvening)).toBe('2026-02-09');
  });
});
