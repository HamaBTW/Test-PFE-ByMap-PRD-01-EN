import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';
import { HttpError } from '../lib/errors.js';

export const notFoundHandler: RequestHandler = (_req, res) => {
  res.status(404).json({ error: { code: 'not_found', message: 'This route does not exist.' } });
};

export const errorHandler: ErrorRequestHandler = (err, _req, res, next) => {
  if (res.headersSent) return next(err);

  if (err instanceof HttpError) {
    res.status(err.status).json({ error: { code: err.code, message: err.message } });
  } else if (err instanceof ZodError) {
    const message = err.issues
      .map((i) => (i.path.length ? `${i.path.join('.')}: ${i.message}` : i.message))
      .join('; ');
    res.status(400).json({ error: { code: 'invalid_input', message } });
  } else if (isBodyParserError(err)) {
    res
      .status(err.status)
      .json({ error: { code: 'invalid_input', message: 'The request body cannot be read.' } });
  } else {
    // The details stay in the server log; the client only learns that something failed.
    console.error(err);
    res
      .status(500)
      .json({ error: { code: 'internal_error', message: 'Something went wrong on the server.' } });
  }
};

/** Malformed JSON (400) or a body that is too large (413). */
const isBodyParserError = (err: unknown): err is { status: number } =>
  err instanceof Error &&
  'type' in err &&
  'status' in err &&
  typeof err.status === 'number' &&
  err.status >= 400 &&
  err.status < 500;
