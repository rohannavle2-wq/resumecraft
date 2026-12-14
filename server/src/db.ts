import { PrismaClient } from '@prisma/client';

declare global {
  // eslint-disable-next-line no-var
  var __rcPrisma: PrismaClient | undefined;
}

export const prisma =
  globalThis.__rcPrisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') globalThis.__rcPrisma = prisma;

export function dbProvider(): 'postgresql' | 'sqlite' {
  return (process.env.DATABASE_URL ?? '').startsWith('postgres') ? 'postgresql' : 'sqlite';
}
