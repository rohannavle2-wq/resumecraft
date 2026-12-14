import type { NextFunction, Request, Response } from 'express';
import { prisma } from '../db';
import { unauthorized } from '../lib/http';
import { verifyAccess } from '../lib/tokens';

export interface AuthedUser {
  id: string;
  email: string;
  name: string;
  plan: string;
  role: string;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthedUser;
    }
  }
}

export async function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return next();
  const payload = verifyAccess(header.slice(7));
  if (!payload) return next();
  const user = await prisma.user.findUnique({ where: { id: payload.sub } });
  if (user) req.user = { id: user.id, email: user.email, name: user.name, plan: user.plan, role: user.role };
  return next();
}

export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return next(unauthorized());
  const payload = verifyAccess(header.slice(7));
  if (!payload) return next(unauthorized('Your session expired. Please sign in again.'));
  const user = await prisma.user.findUnique({ where: { id: payload.sub } });
  if (!user) return next(unauthorized('This account no longer exists.'));
  req.user = { id: user.id, email: user.email, name: user.name, plan: user.plan, role: user.role };
  return next();
}
