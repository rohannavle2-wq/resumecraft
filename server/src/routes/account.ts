import { Router } from 'express';
import { prisma } from '../db';
import { ah } from '../lib/http';
import { requireAuth } from '../middleware/auth';
import { PLAN_LIMITS, PlanId } from '../../../shared/types';
import { integrations } from '../env';

export const accountRouter = Router();
accountRouter.use(requireAuth);

function planOf(plan: string): PlanId {
  return (['free', 'pro', 'premium'].includes(plan) ? plan : 'free') as PlanId;
}

/** The activity log the profile screen shows: recent security-relevant events. */
accountRouter.get(
  '/activity',
  ah(async (req, res) => {
    const rows = await prisma.auditLog.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: 'desc' },
      take: 40,
    });
    res.json({
      items: rows.map((r) => ({ id: r.id, action: r.action, entity: r.entity, at: r.createdAt, meta: r.meta ? JSON.parse(r.meta) : null })),
    });
  }),
);

accountRouter.get(
  '/sessions',
  ah(async (req, res) => {
    const rows = await prisma.session.findMany({
      where: { userId: req.user!.id, revokedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: 'desc' },
    });
    res.json({
      items: rows.map((r) => ({ id: r.id, device: r.userAgent ?? 'Unknown device', ip: r.ip, createdAt: r.createdAt })),
    });
  }),
);

accountRouter.post(
  '/sessions/revoke-all',
  ah(async (req, res) => {
    await prisma.session.updateMany({ where: { userId: req.user!.id, revokedAt: null }, data: { revokedAt: new Date() } });
    res.json({ ok: true });
  }),
);

accountRouter.get(
  '/export',
  ah(async (req, res) => {
    const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
    const resumes = await prisma.resume.findMany({ where: { userId: req.user!.id } });
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename="resumecraft-account.json"');
    res.json({
      exportedAt: new Date().toISOString(),
      user: { id: user?.id, email: user?.email, name: user?.name, plan: user?.plan, createdAt: user?.createdAt },
      // Content is encrypted at rest; the export hands it back decrypted.
      resumes: resumes.map((r) => ({ id: r.id, title: r.title, templateId: r.templateId, updatedAt: r.updatedAt })),
      note: 'Resume bodies are excluded from this summary export; use the PDF download for a copy of each resume.',
    });
  }),
);

accountRouter.get(
  '/limits',
  ah(async (req, res) => {
    const plan = planOf(req.user!.plan);
    const resumes = await prisma.resume.count({ where: { userId: req.user!.id } });
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const aiUsed = await prisma.aiCall.count({ where: { userId: req.user!.id, createdAt: { gte: since } } });
    res.json({
      plan,
      resumes,
      resumeLimit: PLAN_LIMITS[plan].resumes === Infinity ? null : PLAN_LIMITS[plan].resumes,
      aiUsed,
      aiLimit: PLAN_LIMITS[plan].ai,
      aiConfigured: integrations.ai.any,
    });
  }),
);
