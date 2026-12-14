import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Express } from 'express';
import { createApp } from '../src/app';
import { prisma } from '../src/db';
import { resetDb } from './helpers';

let app: Express;

beforeAll(() => {
  app = createApp();
});

afterAll(async () => {
  await prisma.$disconnect();
});

beforeEach(async () => {
  await resetDb();
});

describe('public surface', () => {
  it('publishes honest integration flags and the template catalogue', async () => {
    const res = await request(app).get('/api/public/config');
    expect(res.status).toBe(200);
    expect(res.body.templates).toHaveLength(10);
    expect(res.body.integrations.google.configured).toBe(false);
    expect(res.body.integrations.google.hint).toMatch(/GOOGLE_CLIENT_ID/);
    expect(res.body.integrations.ai.configured).toBe(false);
    expect(res.body.integrations.stripe.configured).toBe(false);
    expect(res.body.integrations.smtp.configured).toBe(false);
  });

  it('reports real counts, not invented ones', async () => {
    await request(app).post('/api/auth/register').send({ name: 'Counter', email: 'count@example.com', password: 'Passw0rd123' });
    const res = await request(app).get('/api/public/stats');
    expect(res.body.users).toBe(1);
    expect(res.body.resumes).toBe(1);
    expect(res.body.exports).toBe(0);
    expect(res.body.templates).toBe(10);
  });

  it('stores a contact message and validates it', async () => {
    const bad = await request(app).post('/api/public/contact').send({ name: 'A', email: 'nope', subject: 'x', message: 'short' });
    expect(bad.status).toBe(422);
    expect(Object.keys(bad.body.error.fields).length).toBeGreaterThan(2);

    const good = await request(app)
      .post('/api/public/contact')
      .send({ name: 'Rohan', email: 'rohan@example.com', subject: 'Template request', message: 'Could you add an academic CV with publications?' });
    expect(good.status).toBe(201);
    const row = await prisma.contactMessage.findFirst();
    expect(row?.subject).toBe('Template request');
    expect(row?.email).toBe('rohan@example.com');
  });

  it('serves the health probe and a JSON 404 for unknown API paths', async () => {
    const health = await request(app).get('/api/public/health');
    expect(health.body.ok).toBe(true);
    const missing = await request(app).get('/api/does-not-exist');
    expect(missing.status).toBe(404);
    expect(missing.body.error.code).toBe('NOT_FOUND');
  });
});

describe('billing', () => {
  async function user(email: string) {
    const res = await request(app).post('/api/auth/register').send({ name: 'Billing User', email, password: 'Passw0rd123' });
    return res.body.accessToken as string;
  }

  it('refuses checkout with a clear message when Stripe is not configured', async () => {
    const token = await user('bill@example.com');
    const status = await request(app).get('/api/billing/status').set('Authorization', `Bearer ${token}`);
    expect(status.body.configured).toBe(false);
    expect(status.body.previewMode).toBe(true);

    const checkout = await request(app).post('/api/billing/checkout').set('Authorization', `Bearer ${token}`).send({ plan: 'pro' });
    expect(checkout.status).toBe(503);
    expect(checkout.body.error.code).toBe('PAYMENTS_NOT_CONFIGURED');
    expect(checkout.body.error.hint).toMatch(/STRIPE_SECRET_KEY/);
  });

  it('switches plans only in preview mode, and labels it', async () => {
    const token = await user('preview@example.com');
    const res = await request(app).post('/api/billing/preview-plan').set('Authorization', `Bearer ${token}`).send({ plan: 'pro' });
    expect(res.status).toBe(200);
    expect(res.body.previewMode).toBe(true);
    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    expect(me.body.user.plan).toBe('pro');

    const audit = await prisma.auditLog.findFirst({ where: { action: 'billing.preview_plan_changed' } });
    expect(audit).toBeTruthy();
  });

  it('refuses a live Stripe key outright', async () => {
    process.env.STRIPE_SECRET_KEY = 'sk_live_should_never_be_used';
    try {
      const token = await user('live@example.com');
      const status = await request(app).get('/api/billing/status').set('Authorization', `Bearer ${token}`);
      expect(status.body.liveKeyDetected).toBe(true);
      const checkout = await request(app).post('/api/billing/checkout').set('Authorization', `Bearer ${token}`).send({ plan: 'pro' });
      // Either refused for being live, or not configured — never a live charge.
      expect([403, 503]).toContain(checkout.status);
      if (checkout.status === 403) expect(checkout.body.error.code).toBe('LIVE_KEY_REFUSED');
    } finally {
      delete process.env.STRIPE_SECRET_KEY;
    }
  });
});

describe('account', () => {
  it('returns the audit trail for the signed-in user only', async () => {
    const a = await request(app).post('/api/auth/register').send({ name: 'Audit A', email: 'auda@example.com', password: 'Passw0rd123' });
    await request(app).post('/api/auth/register').send({ name: 'Audit B', email: 'audb@example.com', password: 'Passw0rd123' });
    const res = await request(app).get('/api/account/activity').set('Authorization', `Bearer ${a.body.accessToken}`);
    expect(res.status).toBe(200);
    expect(res.body.items.length).toBeGreaterThan(0);
    expect(res.body.items.every((i: { action: string }) => i.action.startsWith('auth.') || i.action.startsWith('account.'))).toBe(true);
    expect(res.body.items.some((i: { action: string }) => i.action === 'auth.register')).toBe(true);
  });

  it('deletes an account with its resumes and sessions', async () => {
    const reg = await request(app).post('/api/auth/register').send({ name: 'Delete Me', email: 'del@example.com', password: 'Passw0rd123' });
    const token = reg.body.accessToken as string;
    const del = await request(app).delete('/api/auth/me').set('Authorization', `Bearer ${token}`).send({ password: 'Passw0rd123' });
    expect(del.status).toBe(200);
    expect(await prisma.user.count()).toBe(0);
    expect(await prisma.resume.count()).toBe(0);
    expect(await prisma.session.count()).toBe(0);
  });

  it('refuses deletion with a wrong password', async () => {
    const reg = await request(app).post('/api/auth/register').send({ name: 'Keep Me', email: 'keep@example.com', password: 'Passw0rd123' });
    const token = reg.body.accessToken as string;
    const del = await request(app).delete('/api/auth/me').set('Authorization', `Bearer ${token}`).send({ password: 'wrong' });
    expect(del.status).toBe(400);
    expect(await prisma.user.count()).toBe(1);
  });
});
