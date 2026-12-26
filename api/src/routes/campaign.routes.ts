import { Router } from 'express';
import { z } from 'zod';
import { idParams, objectId } from '../lib/validation.js';
import { getActor } from '../middleware/auth.js';
import { TARGET_TYPES } from '../models/campaign.js';
import { createCampaign, getCampaign, listCampaigns } from '../services/campaign.service.js';

const campaignBody = z.object({
  title: z.string().trim().min(1).max(100),
  message: z.string().trim().min(1).max(500),
  target: z.object({ type: z.enum(TARGET_TYPES), id: objectId }),
  scheduledAt: z.iso.datetime({ offset: true }).transform((value) => new Date(value)),
});

export const campaignRoutes = Router()
  .get('/', async (_req, res) => {
    res.json(await listCampaigns());
  })
  .post('/', async (req, res) => {
    const campaign = await createCampaign(campaignBody.parse(req.body), getActor(res));
    res.status(201).json(campaign);
  })
  .get('/:id', async (req, res) => {
    res.json(await getCampaign(idParams.parse(req.params).id));
  });
