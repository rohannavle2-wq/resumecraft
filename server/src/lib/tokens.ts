import jwt from 'jsonwebtoken';
import type { Request, Response } from 'express';
import { env } from '../env';
import { prisma } from '../db';
import { randomToken, sha256 } from './crypto';
import { clientIp } from './http';

export const REFRESH_COOKIE = 'rc_rt';

export interface AccessPayload {
  sub: string;
  email: string;
  plan: string;
  role: string;
}

export function signAccess(payload: AccessPayload): string {
  return jwt.sign(payload, env.jwtSecret, {
    expiresIn: `${env.accessTtlMin}m`,
    issuer: 'resumecraft',
    audience: 'resumecraft-web',
  });
}

export function verifyAccess(token: string): AccessPayload | null {
  try {
    return jwt.verify(token, env.jwtSecret, {
      issuer: 'resumecraft',
      audience: 'resumecraft-web',
    }) as AccessPayload;
  } catch {
    return null;
  }
}

export async function createSession(userId: string, req: Request): Promise<string> {
  const token = randomToken(32);
  await prisma.session.create({
    data: {
      userId,
      tokenHash: sha256(token),
      userAgent: req.headers['user-agent']?.toString().slice(0, 250),
      ip: clientIp(req),
      expiresAt: new Date(Date.now() + env.refreshTtlDays * 24 * 60 * 60 * 1000),
    },
  });
  return token;
}

export function setRefreshCookie(req: Request, res: Response, token: string): void {
  const secure = req.secure || req.headers['x-forwarded-proto'] === 'https';
  res.cookie(REFRESH_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure,
    path: '/api/auth',
    maxAge: env.refreshTtlDays * 24 * 60 * 60 * 1000,
  });
}

export function clearRefreshCookie(req: Request, res: Response): void {
  const secure = req.secure || req.headers['x-forwarded-proto'] === 'https';
  res.clearCookie(REFRESH_COOKIE, { path: '/api/auth', httpOnly: true, sameSite: 'lax', secure });
}
