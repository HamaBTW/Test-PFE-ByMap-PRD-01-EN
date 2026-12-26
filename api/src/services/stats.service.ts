import { Types } from 'mongoose';
import { TUNIS_TIMEZONE, addDays, daysBetween, startOfTunisDay } from '../lib/time.js';
import { CityModel } from '../models/place.js';
import { ReportModel } from '../models/report.js';

export interface StatsQuery {
  /** First and last Tunis days, both included (YYYY-MM-DD). */
  from: string;
  to: string;
  /** Limits the daily figures and the average to one city. */
  cityId?: string;
}

interface Count<K> {
  _id: K;
  count: number;
}

export async function getStats({ from, to, cityId }: StatsQuery) {
  const period = { $gte: startOfTunisDay(from), $lt: startOfTunisDay(addDays(to, 1)) };
  // Aggregations do not convert strings to ObjectId the way find() does.
  const city = cityId ? { cityId: new Types.ObjectId(cityId) } : {};

  const perDay = (field: 'createdAt' | 'closedAt') =>
    ReportModel.aggregate<Count<string>>([
      { $match: { [field]: period, ...city } },
      {
        $group: {
          _id: {
            $dateToString: { date: `$${field}`, format: '%Y-%m-%d', timezone: TUNIS_TIMEZONE },
          },
          count: { $sum: 1 },
        },
      },
    ]);
  const perCity = (field: 'createdAt' | 'closedAt') =>
    ReportModel.aggregate<Count<Types.ObjectId>>([
      { $match: { [field]: period } },
      { $group: { _id: '$cityId', count: { $sum: 1 } } },
    ]);

  const [receivedDays, handledDays, receivedCities, handledCities, cities, average, openNow] =
    await Promise.all([
      perDay('createdAt'),
      perDay('closedAt'),
      perCity('createdAt'),
      perCity('closedAt'),
      CityModel.find().sort({ name: 1 }).lean(),
      ReportModel.aggregate<{ averageMs: number }>([
        { $match: { closedAt: period, ...city } },
        { $group: { _id: null, averageMs: { $avg: { $subtract: ['$closedAt', '$createdAt'] } } } },
      ]),
      ReportModel.countDocuments({ status: 'open', ...city }),
    ]);

  const countOf = <K extends string | Types.ObjectId>(counts: Count<K>[], key: string) =>
    counts.find((c) => c._id.toString() === key)?.count ?? 0;

  const days = daysBetween(from, to).map((date) => ({
    date,
    received: countOf(receivedDays, date),
    handled: countOf(handledDays, date),
  }));

  return {
    from,
    to,
    totals: {
      received: days.reduce((sum, d) => sum + d.received, 0),
      handled: days.reduce((sum, d) => sum + d.handled, 0),
      openNow,
    },
    /** Null when no report was handled in the period. */
    averageHandlingMs: average[0]?.averageMs ?? null,
    days,
    cities: cities.map((c) => ({
      id: c._id.toString(),
      name: c.name,
      received: countOf(receivedCities, c._id.toString()),
      handled: countOf(handledCities, c._id.toString()),
    })),
  };
}
