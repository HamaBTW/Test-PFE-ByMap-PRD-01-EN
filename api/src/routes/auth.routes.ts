import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import type { Config } from '../config.js';
import { login } from '../services/auth.service.js';

const loginBody = z.object({ email: z.string().min(1), password: z.string().min(1) });

export function authRoutes(config: Config) {
  // Ten failed attempts per address, then a 15-minute wait. Successful sign-ins do not count.
  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    skipSuccessfulRequests: true,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: {
      error: { code: 'too_many_attempts', message: 'Too many attempts. Try again in 15 minutes.' },
    },
  });

  return Router().post('/login', loginLimiter, async (req, res) => {
    const { email, password } = loginBody.parse(req.body);
    res.json(
      await login(email, password, {
        jwtSecret: config.JWT_SECRET,
        expiresInSeconds: config.JWT_EXPIRES_IN_SECONDS,
      }),
    );
  });
}
