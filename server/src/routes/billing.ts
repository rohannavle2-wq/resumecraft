import { Router } from 'express';
import crypto from 'node:crypto';
import { z } from 'zod';
import { prisma } from '../db';
import { ah, badRequest, forbidden } from '../lib/http';
import { audit } from '../lib/audit';
import { requireAuth } from '../middleware/auth';
import { env, integrationHints, integrations } from '../env';

export const billingRouter = Router();

const PLANS = {
  pro: { name: 'Pro', priceId: () => process.env.STRIPE_PRICE_PRO, amount: 900, currency: 'usd' },
  premium: { name: 'Premium', priceId: () => process.env.STRIPE_PRICE_PREMIUM, amount: 1900, currency: 'usd' },
} as const;

function notConfigured() {
  return {
    error: {
      code: 'PAYMENTS_NOT_CONFIGURED',
      message: 'Payments are not connected on this deployment, so nothing can be charged.',
      hint: integrationHints.stripe,
    },
  };
}

billingRouter.get('/status', (req, res) => {
  res.json({
    configured: integrations.stripe,
    liveKeyDetected: integrations.stripeKeyLooksLive,
    hint: integrations.stripe ? undefined : integrationHints.stripe,
    plan: req.user?.plan ?? 'free',
    previewMode: !integrations.stripe,
    prices: {
      pro: priceInfo('pro'),
      premium: priceInfo('premium'),
    },
  });
});

function priceInfo(plan: keyof typeof PLANS) {
  const p = PLANS[plan];
  return { amount: p.amount, currency: p.currency, configured: Boolean(p.priceId()) };
}

/** Creates a real Stripe Checkout Session in TEST mode, or explains what is missing. */
billingRouter.post(
  '/checkout',
  requireAuth,
  ah(async (req, res) => {
    const { plan } = z.object({ plan: z.enum(['pro', 'premium']) }).parse(req.body ?? {});
    if (!integrations.stripe) {
      res.status(503).json(notConfigured());
      return;
    }
    if (integrations.stripeKeyLooksLive) {
      throw forbidden('LIVE_KEY_REFUSED', 'This deployment is refusing a live Stripe key. Use a test-mode key.');
    }
    const priceId = PLANS[plan].priceId();
    if (!priceId) {
      res.status(503).json({
        error: {
          code: 'PAYMENTS_NOT_CONFIGURED',
          message: `Stripe is connected but no ${PLANS[plan].name} price is set.`,
          hint: `Set STRIPE_PRICE_${plan.toUpperCase()} to the price ID from your Stripe test dashboard.`,
        },
      });
      return;
    }
    const body = new URLSearchParams({
      mode: 'subscription',
      'line_items[0][price]': priceId,
      'line_items[0][quantity]': '1',
      success_url: `${env.appUrl}/billing?checkout=success&plan=${plan}`,
      cancel_url: `${env.appUrl}/billing?checkout=cancelled`,
      client_reference_id: req.user!.id,
      customer_email: req.user!.email,
      'metadata[plan]': plan,
      'metadata[userId]': req.user!.id,
    });
    const resp = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
        'content-type': 'application/x-www-form-urlencoded',
      },
      body,
    });
    const data = (await resp.json()) as { url?: string; id?: string; error?: { message?: string } };
    if (!resp.ok || !data.url) {
      res.status(502).json({
        error: {
          code: 'STRIPE_ERROR',
          message: data.error?.message ?? 'Stripe rejected the checkout request.',
        },
      });
      return;
    }
    audit({ action: 'billing.checkout_started', userId: req.user!.id, req, meta: { plan, session: data.id } });
    res.json({ url: data.url, sessionId: data.id });
  }),
);

/**
 * Without Stripe, the deployment still needs to be usable: this switches the
 * plan for preview purposes, is clearly labelled in the UI, and changes nothing
 * about money. It refuses the moment payments are configured.
 */
billingRouter.post(
  '/preview-plan',
  requireAuth,
  ah(async (req, res) => {
    const { plan } = z.object({ plan: z.enum(['free', 'pro', 'premium']) }).parse(req.body ?? {});
    if (integrations.stripe) {
      throw forbidden('PREVIEW_DISABLED', 'Payments are connected, so plans change through checkout.');
    }
    const user = await prisma.user.update({
      where: { id: req.user!.id },
      data: { plan, planUpdatedAt: new Date() },
    });
    audit({ action: 'billing.preview_plan_changed', userId: user.id, req, meta: { plan, note: 'payments not configured' } });
    res.json({ ok: true, plan: user.plan, previewMode: true });
  }),
);

/** Stripe webhook. Test mode only; signature is verified with the endpoint secret. */
billingRouter.post(
  '/webhook',
  ah(async (req, res) => {
    const secret = process.env.STRIPE_WEBHOOK_SECRET;
    const raw: Buffer = (req as unknown as { rawBody?: Buffer }).rawBody ?? Buffer.from('');
    if (!integrations.stripe || !secret) {
      res.status(503).json(notConfigured());
      return;
    }
    const sig = req.headers['stripe-signature'];
    if (typeof sig !== 'string') throw badRequest('Missing Stripe signature.');
    const parts = Object.fromEntries(sig.split(',').map((p) => p.split('=') as [string, string]));
    const expected = crypto
      .createHmac('sha256', secret)
      .update(`${parts.t}.${raw.toString('utf8')}`)
      .digest('hex');
    if (!parts.v1 || !crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(parts.v1))) {
      throw forbidden('BAD_SIGNATURE', 'Stripe signature did not verify.');
    }
    const event = JSON.parse(raw.toString('utf8')) as {
      type: string;
      data: { object: Record<string, unknown> };
    };
    if (event.type === 'checkout.session.completed') {
      const obj = event.data.object as {
        client_reference_id?: string;
        metadata?: { plan?: string; userId?: string };
        id?: string;
        amount_total?: number;
      };
      const userId = obj.client_reference_id ?? obj.metadata?.userId;
      const plan = obj.metadata?.plan;
      if (userId && plan && ['pro', 'premium'].includes(plan)) {
        await prisma.user.update({ where: { id: userId }, data: { plan, planUpdatedAt: new Date() } }).catch(() => undefined);
        await prisma.billingEvent.create({
          data: { userId, kind: 'checkout_completed', plan, amount: obj.amount_total ?? null, reference: obj.id },
        });
        audit({ action: 'billing.plan_activated', userId, meta: { plan } });
      }
    }
    res.json({ received: true });
  }),
);
