import { Router } from 'express';
import { z } from 'zod';
import { idParams, objectId, pagination } from '../lib/validation.js';
import { getActor } from '../middleware/auth.js';
import { DECISION_ACTIONS, REPORT_REASONS, REPORT_STATUSES } from '../models/report.js';
import { decide } from '../services/decision.service.js';
import { getReport, listReports } from '../services/report.service.js';

const listQuery = z.strictObject({
  status: z.enum(REPORT_STATUSES).optional(),
  reason: z.enum(REPORT_REASONS).optional(),
  cityId: objectId.optional(),
  ...pagination,
});

const decisionBody = z.object({
  action: z.enum(DECISION_ACTIONS),
  reason: z
    .string('a written reason is required')
    .trim()
    .min(1, 'a written reason is required')
    .max(1000),
});

export const reportRoutes = Router()
  .get('/', async (req, res) => {
    res.json(await listReports(listQuery.parse(req.query)));
  })
  .get('/:id', async (req, res) => {
    res.json(await getReport(idParams.parse(req.params).id));
  })
  .post('/:id/decision', async (req, res) => {
    const { id } = idParams.parse(req.params);
    const { action, reason } = decisionBody.parse(req.body);
    res.json(await decide({ reportId: id, action, reason, actor: getActor(res) }));
  });
