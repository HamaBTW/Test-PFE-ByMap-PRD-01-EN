import { Router } from 'express';
import { z } from 'zod';
import { pagination } from '../lib/validation.js';
import { listAuditLogs } from '../services/audit.service.js';

const listQuery = z.strictObject(pagination);

/** Read only on purpose: the log has no route that adds, changes or deletes an entry. */
export const auditRoutes = Router().get('/', async (req, res) => {
  res.json(await listAuditLogs(listQuery.parse(req.query)));
});
