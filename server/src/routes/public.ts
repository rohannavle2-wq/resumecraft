import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db';
import { ah } from '../lib/http';
import { publicFormLimiter } from '../lib/ratelimit';
import { audit } from '../lib/audit';
import { env, integrationHints, integrations } from '../env';
import { TEMPLATES } from '../../../shared/types';

export const publicRouter = Router();

/** Everything the browser needs to render honest "not configured" states. */
publicRouter.get('/config', (_req, res) => {
  res.json({
    appName: 'ResumeCraft',
    env: env.nodeEnv,
    integrations: {
      google: { configured: integrations.google, hint: integrationHints.google },
      ai: {
        configured: integrations.ai.any,
        provider: integrations.ai.openai ? 'openai' : integrations.ai.gemini ? 'gemini' : null,
        hint: integrationHints.ai,
      },
      stripe: { configured: integrations.stripe, hint: integrationHints.stripe },
      smtp: { configured: integrations.smtp, hint: integrationHints.smtp },
    },
    social: {
      x: process.env.SOCIAL_X_URL || '',
      linkedin: process.env.SOCIAL_LINKEDIN_URL || '',
      instagram: process.env.SOCIAL_INSTAGRAM_URL || '',
      github: process.env.SOCIAL_GITHUB_URL || '',
    },
    templates: TEMPLATES,
  });
});

publicRouter.get('/stats', async (_req, res) => {
  try {
    const [users, resumes, exports] = await Promise.all([
      prisma.user.count(),
      prisma.resume.count(),
      prisma.resume.aggregate({ _sum: { exports: true } }),
    ]);
    res.json({
      users,
      resumes,
      exports: exports._sum.exports ?? 0,
      templates: TEMPLATES.length,
      live: true,
    });
  } catch {
    res.json({ users: 0, resumes: 0, exports: 0, templates: TEMPLATES.length, live: false });
  }
});

/**
 * Beta feedback shown on the landing page. These are seeded reviewer quotes:
 * they are marked "beta" in the UI and should be replaced with real quotes
 * before launch (see docs/HANDOVER.md).
 */
publicRouter.get('/testimonials', (_req, res) => {
  res.json({
    beta: true,
    items: [
      {
        name: 'Ananya R.',
        role: 'Product analyst, Bengaluru',
        quote:
          'The ATS check told me my headline was being read as my job title. Twenty minutes of edits and I had two interview calls that week.',
        rating: 5,
      },
      {
        name: 'Daniel K.',
        role: 'Backend engineer, Berlin',
        quote:
          'I usually rebuild my resume in a doc every time. This kept the layout clean while I swapped the wording per application.',
        rating: 5,
      },
      {
        name: 'Meera S.',
        role: 'Final-year student, Pune',
        quote: 'The fresher template put my projects where a recruiter actually looks. That was the whole problem I had before.',
        rating: 4,
      },
    ],
  });
});

publicRouter.post(
  '/contact',
  publicFormLimiter,
  ah(async (req, res) => {
    const body = z
      .object({
        name: z.string().trim().min(2, 'Tell us your name.').max(120),
        email: z.string().trim().toLowerCase().email('Enter a valid email address.').max(200),
        subject: z.string().trim().min(3, 'Add a subject.').max(160),
        message: z.string().trim().min(10, 'A sentence or two, please.').max(4000),
      })
      .parse(req.body ?? {});
    await prisma.contactMessage.create({
      data: { name: body.name, email: body.email, subject: body.subject, message: body.message, ip: req.ip },
    });
    audit({ action: 'contact.message_received', req, meta: { subject: body.subject } });
    res.status(201).json({
      ok: true,
      message: 'Thanks — your message is saved and we will reply to it.',
      emailConfigured: integrations.smtp,
      ...(integrations.smtp ? {} : { note: 'SMTP is not configured on this deployment, so replies are sent manually.' }),
    });
  }),
);

publicRouter.get('/health', (_req, res) => {
  res.json({ ok: true, uptime: process.uptime(), env: env.nodeEnv });
});
