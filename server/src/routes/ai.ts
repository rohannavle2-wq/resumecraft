import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db';
import { ah, forbidden, tooMany, badRequest } from '../lib/http';
import { audit } from '../lib/audit';
import { aiLimiter } from '../lib/ratelimit';
import { requireAuth } from '../middleware/auth';
import { aiConfigured, aiNotConfigured, aiProviderName, complete } from '../ai/provider';
import { buildPrompt, parseJsonReply, SKILL_CATEGORIES } from '../ai/prompts';
import { AI_FEATURES, AiFeature, PLAN_LIMITS, PlanId, planAllows, ResumeContent } from '../../../shared/types';
import { integrationHints } from '../env';

export const aiRouter = Router();
aiRouter.use(requireAuth);

const featureSchema = z.enum(['summary', 'bullets', 'grammar', 'skills', 'ats', 'analyze', 'tailor', 'cover-letter']);

const bodySchema = z.object({
  content: z.unknown(),
  text: z.string().max(6000).optional(),
  jobDescription: z.string().max(12000).optional(),
});

function planOf(plan: string): PlanId {
  return (['free', 'pro', 'premium'].includes(plan) ? plan : 'free') as PlanId;
}

function featureKey(feature: string): AiFeature {
  return (feature === 'cover-letter' ? 'coverLetter' : feature) as AiFeature;
}

aiRouter.get('/status', (req, res) => {
  const plan = planOf(req.user!.plan);
  res.json({
    configured: aiConfigured(),
    provider: aiProviderName(),
    hint: aiConfigured() ? undefined : integrationHints.ai,
    plan,
    features: Object.fromEntries(
      Object.entries(AI_FEATURES).map(([k, need]) => [
        k === 'coverLetter' ? 'cover-letter' : k,
        { available: aiConfigured(), planAllows: planAllows(plan, need as PlanId), requires: need },
      ]),
    ),
  });
});

aiRouter.post(
  '/:feature',
  aiLimiter,
  ah(async (req, res) => {
    const feature = featureSchema.parse(req.params.feature);
    const body = bodySchema.parse(req.body ?? {});
    if (!aiConfigured()) throw aiNotConfigured();

    const plan = planOf(req.user!.plan);
    const need = AI_FEATURES[featureKey(feature)];
    if (!planAllows(plan, need as PlanId)) {
      throw forbidden('PLAN_REQUIRED', `This feature is part of ${need === 'premium' ? 'Premium' : 'Pro'}. Upgrade to use it.`, {
        requires: need,
        feature,
      });
    }

    const content = body.content as ResumeContent;
    if (!content || typeof content !== 'object' || !('personal' in content)) {
      throw badRequest('Send the resume content with this request.');
    }
    if (feature === 'bullets' && !body.text?.trim()) throw badRequest('Add a bullet point to improve first.');
    if (feature === 'grammar' && !body.text?.trim()) throw badRequest('Add some text to check first.');
    if (feature === 'tailor' && !body.jobDescription?.trim()) {
      throw badRequest('Paste the job description so the resume can be tailored to it.');
    }

    const start = Date.now();
    const built = buildPrompt(feature, content, body);
    const prompt = {
      system: built.system,
      user: built.user,
      json: built.json,
      maxTokens: built.maxTokens,
    };
    let result;
    try {
      result = await complete(prompt);
    } catch (err) {
      await prisma.aiCall.create({
        data: {
          userId: req.user!.id,
          feature,
          ok: false,
          errorCode: (err as { code?: string }).code ?? 'AI_ERROR',
          latencyMs: Date.now() - start,
        },
      });
      throw err;
    }

    await prisma.aiCall.create({
      data: {
        userId: req.user!.id,
        feature,
        model: result.model,
        tokensIn: result.tokensIn,
        tokensOut: result.tokensOut,
        latencyMs: Date.now() - start,
      },
    });
    audit({ action: `ai.${feature}`, userId: req.user!.id, req, meta: { model: result.model, ms: Date.now() - start } });

    if (!built.json) {
      res.json({ ok: true, feature, text: result.text, model: result.model, latencyMs: Date.now() - start });
      return;
    }

    const parsed = parseJsonReply<Record<string, unknown>>(result.text, {});
    if (feature === 'skills') {
      const raw = Array.isArray(parsed.skills) ? parsed.skills : [];
      const skills = raw
        .map((s) => s as { name?: string; category?: string; reason?: string })
        .filter((s) => typeof s.name === 'string' && s.name.trim())
        .slice(0, 14)
        .map((s, i) => ({
          id: `ai-${Date.now()}-${i}`,
          name: String(s.name).slice(0, 80),
          category: SKILL_CATEGORIES.includes(s.category as never) ? s.category : 'technical',
          reason: typeof s.reason === 'string' ? s.reason.slice(0, 200) : '',
        }));
      res.json({ ok: true, feature, skills, model: result.model, raw: result.text });
      return;
    }
    res.json({ ok: true, feature, data: parsed, model: result.model, raw: result.text });
  }),
);

/** Per-user AI usage for the settings screen. */
aiRouter.get(
  '/usage',
  ah(async (req, res) => {
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const used = await prisma.aiCall.count({ where: { userId: req.user!.id, createdAt: { gte: since } } });
    const plan = planOf(req.user!.plan);
    res.json({ used, limit: PLAN_LIMITS[plan].ai, window: '24h' });
  }),
);
