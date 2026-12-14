import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import type { Express } from 'express';
import { createApp } from '../src/app';
import { prisma } from '../src/db';
import { resetDb } from './helpers';
import { emptyContent } from '../../shared/types';

let app: Express;

const content = {
  ...emptyContent(),
  personal: { fullName: 'Aarav Mehta', title: 'Software Engineer', email: 'a@b.co', phone: '', location: '', linkedin: '', portfolio: '' },
  summary: 'Engineer with eight years building payment systems at scale, focused on latency and reliability.',
  skills: [{ id: 's1', name: 'TypeScript', category: 'technical', level: 4 }],
};

async function register(email: string, plan: 'free' | 'pro' | 'premium' = 'free') {
  const res = await request(app).post('/api/auth/register').send({ name: 'AI User', email, password: 'Passw0rd123' });
  if (plan !== 'free') await prisma.user.update({ where: { id: res.body.user.id }, data: { plan } });
  return { token: res.body.accessToken as string, id: res.body.user.id as string };
}

const auth = (t: string) => ({ Authorization: `Bearer ${t}` });

beforeAll(() => {
  app = createApp();
});

afterAll(async () => {
  await prisma.$disconnect();
});

beforeEach(async () => {
  await resetDb();
});

afterEach(() => {
  vi.unstubAllGlobals();
  delete process.env.OPENAI_API_KEY;
});

describe('AI endpoints', () => {
  it('reports AI as not configured instead of pretending', async () => {
    const { token } = await register('noai@example.com', 'premium');
    const status = await request(app).get('/api/ai/status').set(auth(token));
    expect(status.body.configured).toBe(false);
    expect(status.body.hint).toMatch(/OPENAI_API_KEY|GEMINI_API_KEY/);

    const res = await request(app).post('/api/ai/summary').set(auth(token)).send({ content });
    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe('AI_NOT_CONFIGURED');
    expect(res.body.error.hint).toMatch(/OPENAI_API_KEY|GEMINI_API_KEY/);
  });

  it('blocks features the plan does not include, before any provider call', async () => {
    process.env.OPENAI_API_KEY = 'sk-test';
    const { token } = await register('freeai@example.com', 'free');
    const res = await request(app).post('/api/ai/summary').set(auth(token)).send({ content });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('PLAN_REQUIRED');
    expect(res.body.error.details.requires).toBe('pro');
  });

  it('keeps premium-only features for premium plans', async () => {
    process.env.OPENAI_API_KEY = 'sk-test';
    const { token } = await register('pronotpremium@example.com', 'pro');
    const res = await request(app).post('/api/ai/analyze').set(auth(token)).send({ content });
    expect(res.status).toBe(403);
    expect(res.body.error.details.requires).toBe('premium');
  });

  it('calls the provider server-side and returns the model output for Pro', async () => {
    process.env.OPENAI_API_KEY = 'sk-test';
    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({
          choices: [{ message: { content: 'Senior engineer with 8 years in payments, cutting checkout latency 62%.' } }],
          usage: { prompt_tokens: 120, completion_tokens: 40 },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    const { token, id } = await register('proai@example.com', 'pro');
    const res = await request(app).post('/api/ai/summary').set(auth(token)).send({ content });
    expect(res.status).toBe(200);
    expect(res.body.text).toContain('Senior engineer');
    expect(fetchMock).toHaveBeenCalledOnce();

    const call = await prisma.aiCall.findFirst({ where: { userId: id } });
    expect(call?.feature).toBe('summary');
    expect(call?.ok).toBe(true);
    expect(call?.tokensIn).toBe(120);
    expect(call?.model).toBeTruthy();
  });

  it('parses JSON features defensively, including fenced output', async () => {
    process.env.OPENAI_API_KEY = 'sk-test';
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            choices: [
              {
                message: {
                  content:
                    '```json\n{"score":72,"issues":[{"severity":"high","message":"No dates on one role","fix":"Add Mar 2021 – Present"}],"keywordsPresent":["TypeScript"],"keywordsMissing":["testing"]}\n```',
                },
              },
            ],
            usage: { prompt_tokens: 10, completion_tokens: 5 },
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        ),
      ),
    );

    const { token } = await register('json@example.com', 'pro');
    const res = await request(app).post('/api/ai/ats').set(auth(token)).send({ content });
    expect(res.status).toBe(200);
    expect(res.body.data.score).toBe(72);
    expect(res.body.data.issues[0].fix).toMatch(/Mar 2021/);
  });

  it('surfaces provider failures as a 502 and records the failed call', async () => {
    process.env.OPENAI_API_KEY = 'sk-test';
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ error: { message: 'rate limited' } }), { status: 429 })));

    const { token, id } = await register('fail@example.com', 'pro');
    const res = await request(app).post('/api/ai/summary').set(auth(token)).send({ content });
    expect(res.status).toBe(502);
    expect(res.body.error.code).toBe('AI_PROVIDER_ERROR');
    const call = await prisma.aiCall.findFirst({ where: { userId: id } });
    expect(call?.ok).toBe(false);
    expect(call?.errorCode).toBe('AI_PROVIDER_ERROR');
  });

  it('requires a job description before tailoring', async () => {
    process.env.OPENAI_API_KEY = 'sk-test';
    const { token } = await register('tailor@example.com', 'premium');
    const res = await request(app).post('/api/ai/tailor').set(auth(token)).send({ content });
    expect(res.status).toBe(400);
    expect(res.body.error.message).toMatch(/job description/i);
  });

  it('reports usage for the settings screen', async () => {
    const { token } = await register('usage@example.com', 'pro');
    const res = await request(app).get('/api/ai/usage').set(auth(token));
    expect(res.status).toBe(200);
    expect(res.body.limit).toBe(200);
    expect(res.body.used).toBe(0);
  });
});
