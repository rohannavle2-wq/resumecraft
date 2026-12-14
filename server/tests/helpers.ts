import { prisma } from '../src/db';

export async function resetDb() {
  await prisma.aiCall.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.passwordReset.deleteMany();
  await prisma.session.deleteMany();
  await prisma.resume.deleteMany();
  await prisma.contactMessage.deleteMany();
  await prisma.billingEvent.deleteMany();
  await prisma.user.deleteMany();
}

export interface Registered {
  token: string;
  user: { id: string; email: string; plan: string };
  cookie: string;
}

export function extractCookie(res: { headers: Record<string, unknown> }): string {
  const raw = res.headers['set-cookie'];
  const list = Array.isArray(raw) ? raw : raw ? [String(raw)] : [];
  return list.map((c) => c.split(';')[0]).join('; ');
}
