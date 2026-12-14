import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { ZodError } from 'zod';

export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;
  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const badRequest = (message: string, details?: unknown) =>
  new ApiError(400, 'BAD_REQUEST', message, details);
export const unauthorized = (message = 'Please sign in to continue.') =>
  new ApiError(401, 'UNAUTHORIZED', message);
export const forbidden = (code: string, message: string, details?: unknown) =>
  new ApiError(403, code, message, details);
export const notFound = (message = 'Not found.') => new ApiError(404, 'NOT_FOUND', message);
export const conflict = (code: string, message: string) => new ApiError(409, code, message);
export const tooMany = (code: string, message: string) => new ApiError(429, code, message);

/** Wraps an async handler so rejected promises reach the error middleware. */
export const ah =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler =>
  (req, res, next) => {
    fn(req, res, next).catch(next);
  };

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ZodError) {
    const fields: Record<string, string> = {};
    for (const issue of err.issues) {
      const key = issue.path.join('.') || '_';
      if (!fields[key]) fields[key] = issue.message;
    }
    return res.status(422).json({ error: { code: 'VALIDATION_ERROR', message: 'Please check the highlighted fields.', fields } });
  }
  if (err instanceof ApiError) {
    const details = err.details as Record<string, unknown> | undefined;
    return res.status(err.status).json({
      error: {
        code: err.code,
        message: err.message,
        // `hint` is lifted to the top level so every client shows the same one line.
        ...(typeof details?.hint === 'string' ? { hint: details.hint } : {}),
        ...(err.details ? { details: err.details } : {}),
      },
    });
  }
  // eslint-disable-next-line no-console
  console.error('[resumecraft] unhandled error', err);
  return res.status(500).json({ error: { code: 'INTERNAL', message: 'Something went wrong on our side. Please try again.' } });
}

export function clientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length) return fwd.split(',')[0].trim();
  return req.ip ?? req.socket?.remoteAddress ?? 'unknown';
}
