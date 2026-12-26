import type { RequestHandler, Response } from 'express';
import { forbidden, unauthorized } from '../lib/errors.js';
import type { Role } from '../models/staff.js';
import { type Actor, actorFromToken } from '../services/auth.service.js';

/** Checks the token, then reads the account so that a changed role applies immediately. */
export const requireAuth =
  (jwtSecret: string): RequestHandler =>
  async (req, res, next) => {
    const [scheme, token] = req.headers.authorization?.split(' ') ?? [];
    if (scheme !== 'Bearer' || !token) throw unauthorized();
    res.locals.actor = await actorFromToken(token, jwtSecret);
    next();
  };

export const requireRole =
  (role: Role): RequestHandler =>
  (_req, res, next) => {
    if (getActor(res).role !== role) throw forbidden();
    next();
  };

export const getActor = (res: Response): Actor => res.locals.actor as Actor;
