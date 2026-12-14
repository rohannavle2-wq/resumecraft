import { prisma } from '../db';
import { clientIp } from './http';
import type { Request } from 'express';

export interface AuditInput {
  action: string;
  userId?: string | null;
  entity?: string;
  entityId?: string;
  meta?: Record<string, unknown>;
  req?: Request;
}

/** Fire-and-forget audit write: never let logging break a request. */
export function audit(input: AuditInput): void {
  const ip = input.req ? clientIp(input.req) : undefined;
  const userAgent = input.req?.headers['user-agent']?.toString().slice(0, 250);
  prisma.auditLog
    .create({
      data: {
        action: input.action,
        userId: input.userId ?? undefined,
        entity: input.entity,
        entityId: input.entityId,
        meta: input.meta ? JSON.stringify(input.meta).slice(0, 2000) : undefined,
        ip,
        userAgent,
      },
    })
    .catch((err) => {
      // eslint-disable-next-line no-console
      console.error('[resumecraft] audit write failed', err?.message);
    });
}
