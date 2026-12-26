import { Router } from 'express';
import { z } from 'zod';
import { addDays, toTunisDay } from '../lib/time.js';
import { objectId } from '../lib/validation.js';
import { getStats } from '../services/stats.service.js';

const DEFAULT_DAYS = 30;
const MAX_DAYS = 366;

const statsQuery = z
  .strictObject({
    from: z.iso.date().optional(),
    to: z.iso.date().optional(),
    cityId: objectId.optional(),
  })
  .transform(({ from, to = toTunisDay(new Date()), cityId }) => ({
    from: from ?? addDays(to, 1 - DEFAULT_DAYS),
    to,
    cityId,
  }))
  .refine(({ from, to }) => from <= to, 'from must not be after to')
  .refine(({ from, to }) => addDays(from, MAX_DAYS) > to, `the period is limited to ${MAX_DAYS} days`);

export const statsRoutes = Router().get('/', async (req, res) => {
  res.json(await getStats(statsQuery.parse(req.query)));
});
