import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db';
import { encryptJson, decryptJson } from '../lib/crypto';
import { ah, badRequest, forbidden, notFound } from '../lib/http';
import { audit } from '../lib/audit';
import { requireAuth } from '../middleware/auth';
import { htmlToPdf } from '../pdf';
import {
  PLAN_LIMITS,
  ResumeContent,
  ResumeTheme,
  TEMPLATES,
  TEMPLATE_MAP,
  computeCompletion,
  defaultTheme,
  emptyContent,
  PlanId,
} from '../../../shared/types';
import { renderResumeHtml } from '../../../shared/templates';
import { integrationHints } from '../env';

const PLAN_LIMIT_FREE = 'The Free plan includes one resume. Upgrade to Pro for unlimited resumes and every template.';

export const resumesRouter = Router();
resumesRouter.use(requireAuth);

const contentSchema = z.object({
  personal: z.object({
    fullName: z.string().max(120).default(''),
    title: z.string().max(160).default(''),
    email: z.string().max(200).default(''),
    phone: z.string().max(60).default(''),
    location: z.string().max(160).default(''),
    linkedin: z.string().max(240).default(''),
    portfolio: z.string().max(240).default(''),
    photo: z.string().max(700_000).optional(),
  }),
  summary: z.string().max(4000).default(''),
  experience: z
    .array(
      z.object({
        id: z.string().max(60),
        company: z.string().max(160).default(''),
        role: z.string().max(160).default(''),
        start: z.string().max(40).default(''),
        end: z.string().max(40).default(''),
        current: z.boolean().optional(),
        location: z.string().max(120).optional(),
        bullets: z.array(z.string().max(1200)).max(20).default([]),
        achievements: z.array(z.string().max(1200)).max(20).default([]),
      }),
    )
    .max(20)
    .default([]),
  education: z
    .array(
      z.object({
        id: z.string().max(60),
        institution: z.string().max(200).default(''),
        degree: z.string().max(160).default(''),
        field: z.string().max(160).default(''),
        year: z.string().max(40).default(''),
        achievements: z.string().max(1200).default(''),
      }),
    )
    .max(10)
    .default([]),
  skills: z
    .array(
      z.object({
        id: z.string().max(60),
        name: z.string().max(80).default(''),
        category: z.enum(['technical', 'soft', 'language', 'tool']).default('technical'),
        level: z.number().min(0).max(5).default(0),
      }),
    )
    .max(60)
    .default([]),
  projects: z
    .array(
      z.object({
        id: z.string().max(60),
        name: z.string().max(160).default(''),
        description: z.string().max(1600).default(''),
        tech: z.string().max(240).default(''),
        link: z.string().max(240).default(''),
      }),
    )
    .max(12)
    .default([]),
  certifications: z
    .array(
      z.object({
        id: z.string().max(60),
        name: z.string().max(200).default(''),
        issuer: z.string().max(160).default(''),
        date: z.string().max(40).default(''),
      }),
    )
    .max(15)
    .default([]),
});

const themeSchema = z.object({
  templateId: z.enum(TEMPLATES.map((t) => t.id) as [string, ...string[]]),
  accent: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Pick a valid colour.'),
  font: z.enum(['sans', 'serif', 'mixed']),
  fontScale: z.number().min(0.9).max(1.12),
  density: z.enum(['compact', 'normal', 'relaxed']),
  sectionOrder: z.array(z.enum(['summary', 'experience', 'education', 'skills', 'projects', 'certifications'])),
  showPhoto: z.boolean(),
});

const createSchema = z.object({
  title: z.string().trim().max(120).optional(),
  templateId: z.string().max(40).optional(),
  content: contentSchema.optional(),
  theme: themeSchema.partial().optional(),
});

const saveSchema = z.object({
  title: z.string().trim().max(120).optional(),
  content: contentSchema.optional(),
  theme: themeSchema.partial().optional(),
});

function planOf(user: { plan: string }): PlanId {
  return (['free', 'pro', 'premium'].includes(user.plan) ? user.plan : 'free') as PlanId;
}

function assertTemplateAllowed(plan: PlanId, templateId: string) {
  const tpl = TEMPLATE_MAP[templateId];
  if (!tpl) throw badRequest('That template does not exist.');
  if (tpl.premium && PLAN_LIMITS[plan].templates === 'basic') {
    throw forbidden('TEMPLATE_LOCKED', `${tpl.name} is a Pro template. Upgrade to apply it.`, {
      templateId,
      requires: 'pro',
    });
  }
}

function shape(resume: {
  id: string;
  title: string;
  templateId: string;
  completion: number;
  exports: number;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    id: resume.id,
    title: resume.title,
    templateId: resume.templateId,
    completion: resume.completion,
    exports: resume.exports,
    createdAt: resume.createdAt,
    updatedAt: resume.updatedAt,
  };
}

function decode(resume: { contentEnc: string; themeEnc: string }): { content: ResumeContent; theme: ResumeTheme } {
  const content = decryptJson<ResumeContent>(resume.contentEnc, emptyContent());
  const theme = { ...defaultTheme(), ...decryptJson<Partial<ResumeTheme>>(resume.themeEnc, {}) };
  return { content, theme };
}

resumesRouter.get(
  '/',
  ah(async (req, res) => {
    const list = await prisma.resume.findMany({
      where: { userId: req.user!.id },
      orderBy: { updatedAt: 'desc' },
    });
    res.json({
      resumes: list.map((r) => ({ ...shape(r), ...decode(r) })),
      plan: planOf(req.user!),
      limits: {
        resumes: PLAN_LIMITS[planOf(req.user!)].resumes === Infinity ? null : PLAN_LIMITS[planOf(req.user!)].resumes,
      },
    });
  }),
);

resumesRouter.post(
  '/',
  ah(async (req, res) => {
    const body = createSchema.parse(req.body ?? {});
    const plan = planOf(req.user!);
    const count = await prisma.resume.count({ where: { userId: req.user!.id } });
    if (count >= PLAN_LIMITS[plan].resumes) {
      throw forbidden('PLAN_LIMIT', plan === 'free' ? PLAN_LIMIT_FREE : 'This plan has reached its resume limit.', {
        limit: PLAN_LIMITS[plan].resumes,
        requires: 'pro',
      });
    }
    const templateId = body.templateId ?? 'modern';
    assertTemplateAllowed(plan, templateId);
    const tpl = TEMPLATE_MAP[templateId];
    const theme: ResumeTheme = {
      ...defaultTheme(),
      ...(body.theme ?? {}),
      templateId: templateId as ResumeTheme['templateId'],
      accent: body.theme?.accent ?? tpl.accent,
      font: body.theme?.font ?? tpl.font,
      density: body.theme?.density ?? tpl.density,
    };
    const content = (body.content ?? emptyContent()) as ResumeContent;
    const resume = await prisma.resume.create({
      data: {
        userId: req.user!.id,
        title: body.title?.trim() || 'Untitled resume',
        templateId,
        contentEnc: encryptJson(content),
        themeEnc: encryptJson(theme),
        completion: computeCompletion(content),
      },
    });
    audit({ action: 'resume.created', userId: req.user!.id, req, entity: 'resume', entityId: resume.id });
    res.status(201).json({ resume: { ...shape(resume), content, theme } });
  }),
);

resumesRouter.get(
  '/:id',
  ah(async (req, res) => {
    const resume = await prisma.resume.findFirst({ where: { id: req.params.id, userId: req.user!.id } });
    if (!resume) throw notFound('That resume does not exist.');
    const { content, theme } = decode(resume);
    res.json({ resume: { ...shape(resume), content, theme } });
  }),
);

resumesRouter.put(
  '/:id',
  ah(async (req, res) => {
    const body = saveSchema.parse(req.body ?? {});
    const existing = await prisma.resume.findFirst({ where: { id: req.params.id, userId: req.user!.id } });
    if (!existing) throw notFound('That resume does not exist.');
    const plan = planOf(req.user!);
    if (body.theme?.templateId) assertTemplateAllowed(plan, body.theme.templateId);
    const current = decode(existing);
    const content = (body.content ?? current.content) as ResumeContent;
    const theme = { ...current.theme, ...(body.theme ?? {}) } as typeof current.theme;
    const updated = await prisma.resume.update({
      where: { id: existing.id },
      data: {
        title: body.title?.trim() || existing.title,
        templateId: theme.templateId,
        contentEnc: encryptJson(content),
        themeEnc: encryptJson(theme),
        completion: computeCompletion(content),
      },
    });
    res.json({ resume: { ...shape(updated), content, theme } });
  }),
);

resumesRouter.post(
  '/:id/duplicate',
  ah(async (req, res) => {
    const source = await prisma.resume.findFirst({ where: { id: req.params.id, userId: req.user!.id } });
    if (!source) throw notFound('That resume does not exist.');
    const plan = planOf(req.user!);
    const count = await prisma.resume.count({ where: { userId: req.user!.id } });
    if (count >= PLAN_LIMITS[plan].resumes) {
      throw forbidden('PLAN_LIMIT', 'A duplicate needs another resume slot. Upgrade for unlimited resumes.', {
        limit: PLAN_LIMITS[plan].resumes,
        requires: 'pro',
      });
    }
    const copy = await prisma.resume.create({
      data: {
        userId: req.user!.id,
        title: `${source.title} (copy)`.slice(0, 120),
        templateId: source.templateId,
        contentEnc: source.contentEnc,
        themeEnc: source.themeEnc,
        completion: source.completion,
      },
    });
    audit({ action: 'resume.duplicated', userId: req.user!.id, req, entity: 'resume', entityId: copy.id, meta: { from: source.id } });
    res.status(201).json({ resume: shape(copy) });
  }),
);

resumesRouter.delete(
  '/:id',
  ah(async (req, res) => {
    const resume = await prisma.resume.findFirst({ where: { id: req.params.id, userId: req.user!.id } });
    if (!resume) throw notFound('That resume does not exist.');
    await prisma.resume.delete({ where: { id: resume.id } });
    audit({ action: 'resume.deleted', userId: req.user!.id, req, entity: 'resume', entityId: resume.id });
    res.json({ ok: true });
  }),
);

/** HTML the client can print, and the server can hand to Chromium. */
resumesRouter.get(
  '/:id/preview',
  ah(async (req, res) => {
    const resume = await prisma.resume.findFirst({ where: { id: req.params.id, userId: req.user!.id } });
    if (!resume) throw notFound('That resume does not exist.');
    const { content, theme } = decode(resume);
    const base = `${req.protocol}://${req.get('host')}`;
    res.json({ html: renderResumeHtml(content, theme, { baseUrl: base, forPrint: false }) });
  }),
);

resumesRouter.get(
  '/:id/pdf',
  ah(async (req, res) => {
    const resume = await prisma.resume.findFirst({ where: { id: req.params.id, userId: req.user!.id } });
    if (!resume) throw notFound('That resume does not exist.');
    const { content, theme } = decode(resume);
    const base = `${req.protocol}://${req.get('host')}`;
    const html = renderResumeHtml(content, theme, { baseUrl: base, forPrint: true });
    const pdf = await htmlToPdf(html);
    await prisma.resume.update({ where: { id: resume.id }, data: { exports: { increment: 1 } } });
    audit({ action: 'resume.pdf_exported', userId: req.user!.id, req, entity: 'resume', entityId: resume.id, meta: { bytes: pdf.length } });
    const safe = (content.personal.fullName || resume.title || 'resume')
      .replace(/[^a-z0-9]+/gi, '-')
      .replace(/^-+|-+$/g, '')
      .toLowerCase();
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${safe || 'resume'}-resumecraft.pdf"`);
    res.setHeader('Content-Length', String(pdf.length));
    res.send(pdf);
  }),
);

export { decode as decodeResume };
