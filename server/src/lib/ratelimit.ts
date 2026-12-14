import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import type { Request } from 'express';
import { clientIp } from './http';

const json = (code: string, message: string) => ({ error: { code, message } });

/**
 * Automated tests share one IP and one email, so limits are switched off there
 * unless a test explicitly turns them on (the rate-limit test does).
 */
const skipInTests = () => process.env.NODE_ENV === 'test' && process.env.TEST_RATE_LIMIT !== '1';

/** Credential endpoints: tight, keyed by IP + submitted email when present. */
export const authLimiter = rateLimit({
  skip: skipInTests,
  windowMs: 15 * 60 * 1000,
  limit: 12,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: (req: Request) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.toLowerCase().slice(0, 120) : '';
    return `${ipKeyGenerator(clientIp(req))}:${email}`;
  },
  message: json('AUTH_RATE_LIMITED', 'Too many attempts. Wait 15 minutes and try again.'),
});

/** Password reset requests: even tighter, per IP. */
export const resetLimiter = rateLimit({
  skip: skipInTests,
  windowMs: 60 * 60 * 1000,
  limit: 6,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: (req: Request) => ipKeyGenerator(clientIp(req)),
  message: json('RESET_RATE_LIMITED', 'Too many reset requests from this network. Try again later.'),
});

/** AI endpoints: per signed-in user, 30 requests / 5 minutes. */
export const aiLimiter = rateLimit({
  skip: skipInTests,
  windowMs: 5 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: (req: Request) => req.user?.id ?? ipKeyGenerator(clientIp(req)),
  message: json('AI_RATE_LIMITED', 'You are asking a lot at once — give it a minute.'),
});

/** Public form posts (contact, newsletter): per IP. */
export const publicFormLimiter = rateLimit({
  skip: skipInTests,
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: (req: Request) => ipKeyGenerator(clientIp(req)),
  message: json('FORM_RATE_LIMITED', 'Too many submissions. Please try again later.'),
});

export const globalLimiter = rateLimit({
  skip: skipInTests,
  windowMs: 60 * 1000,
  limit: 600,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: json('RATE_LIMITED', 'Too many requests.'),
});
