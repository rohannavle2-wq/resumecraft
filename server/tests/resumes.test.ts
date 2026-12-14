import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Express } from 'express';
import { createApp } from '../src/app';
import { prisma } from '../src/db';
import { resetDb } from './helpers';
import { emptyContent, type ResumeContent } from '../../shared/types';

let app: Express;

const sample: ResumeContent = {
  ...emptyContent(),
  personal: {
    fullName: 'Isolation Tester',
    title: 'Senior Engineer',
    email: 'iso@example.com',
    phone: '+1 555 0100',
    location: 'Remote',
    linkedin: 'linkedin.com/in/iso',
    portfolio: '',
  },
  summary:
    'Engineer with eight years building payment systems, focused on reliability and measurable outcomes for customers.',
  experience: [
    {
      id: 'e1',
      company: 'ACME',
      role: 'Engineer',
      start: 'Jan 2020',
      end: '',
      current: true,
      bullets: ['Cut p95 latency from 820 ms to 310 ms.'],
      achievements: [],
    },
  ],
};

async function register(email: string, plan: 'free' | 'pro' | 'premium' = 'free') {
  const res = await request(app).post('/api/auth/register').send({ name: `User ${email}`, email, password: 'Passw0rd123' });
  expect(res.status).toBe(201);
  if (plan !== 'free') await prisma.user.update({ where: { id: res.body.user.id }, data: { plan } });
  return { token: res.body.accessToken as string, id: res.body.user.id as string };
}

const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

beforeAll(() => {
  app = createApp();
});

afterAll(async () => {
  await prisma.$disconnect();
});

beforeEach(async () => {
  await resetDb();
});

describe('resumes', () => {
  it('creates a starter resume on registration and lists it', async () => {
    const { token } = await register('a@example.com');
    const list = await request(app).get('/api/resumes').set(auth(token));
    expect(list.status).toBe(200);
    expect(list.body.resumes).toHaveLength(1);
    expect(list.body.resumes[0].completion).toBe(0);
  });

  it('enforces the free plan resume limit but lets Pro through', async () => {
    const free = await register('free@example.com');
    const second = await request(app).post('/api/resumes').set(auth(free.token)).send({ title: 'Second' });
    expect(second.status).toBe(403);
    expect(second.body.error.code).toBe('PLAN_LIMIT');

    const pro = await register('pro@example.com', 'pro');
    const ok = await request(app).post('/api/resumes').set(auth(pro.token)).send({ title: 'Second' });
    expect(ok.status).toBe(201);
  });

  it('saves content, computes completion and returns it on reload', async () => {
    const { token } = await register('save@example.com');
    const list = await request(app).get('/api/resumes').set(auth(token));
    const id = list.body.resumes[0].id;

    const saved = await request(app).put(`/api/resumes/${id}`).set(auth(token)).send({ title: 'Engineer CV', content: sample });
    expect(saved.status).toBe(200);
    expect(saved.body.resume.completion).toBeGreaterThan(40);

    const reload = await request(app).get(`/api/resumes/${id}`).set(auth(token));
    expect(reload.body.resume.title).toBe('Engineer CV');
    expect(reload.body.resume.content.personal.fullName).toBe('Isolation Tester');
    expect(reload.body.resume.content.experience[0].company).toBe('ACME');
  });

  it('keeps resumes encrypted at rest', async () => {
    const { token } = await register('enc@example.com');
    const list = await request(app).get('/api/resumes').set(auth(token));
    const id = list.body.resumes[0].id;
    await request(app).put(`/api/resumes/${id}`).set(auth(token)).send({ content: sample }).expect(200);
    const row = await prisma.resume.findUnique({ where: { id } });
    expect(row?.contentEnc.startsWith('v1.')).toBe(true);
    expect(row?.contentEnc).not.toContain('Isolation Tester');
  });

  it('isolates resumes per user on every route', async () => {
    const owner = await register('owner@example.com');
    const other = await register('other@example.com', 'pro');
    const list = await request(app).get('/api/resumes').set(auth(owner.token));
    const id = list.body.resumes[0].id;

    await request(app).get(`/api/resumes/${id}`).set(auth(other.token)).expect(404);
    await request(app).put(`/api/resumes/${id}`).set(auth(other.token)).send({ title: 'hijacked' }).expect(404);
    await request(app).delete(`/api/resumes/${id}`).set(auth(other.token)).expect(404);
    await request(app).post(`/api/resumes/${id}/duplicate`).set(auth(other.token)).expect(404);
    await request(app).get(`/api/resumes/${id}/pdf`).set(auth(other.token)).expect(404);

    const still = await request(app).get(`/api/resumes/${id}`).set(auth(owner.token));
    expect(still.status).toBe(200);
    expect(still.body.resume.title).not.toBe('hijacked');
  });

  it('locks Pro templates on the free plan and allows them on Pro', async () => {
    const free = await register('tpl-free@example.com');
    const list = await request(app).get('/api/resumes').set(auth(free.token));
    const id = list.body.resumes[0].id;

    const locked = await request(app)
      .put(`/api/resumes/${id}`)
      .set(auth(free.token))
      .send({ theme: { templateId: 'executive' } });
    expect(locked.status).toBe(403);
    expect(locked.body.error.code).toBe('TEMPLATE_LOCKED');

    const pro = await register('tpl-pro@example.com', 'pro');
    const proList = await request(app).get('/api/resumes').set(auth(pro.token));
    const proId = proList.body.resumes[0].id;
    const allowed = await request(app)
      .put(`/api/resumes/${proId}`)
      .set(auth(pro.token))
      .send({ theme: { templateId: 'executive' } });
    expect(allowed.status).toBe(200);
    expect(allowed.body.resume.theme.templateId).toBe('executive');
  });

  it('duplicates and deletes', async () => {
    const { token } = await register('dup@example.com', 'pro');
    const list = await request(app).get('/api/resumes').set(auth(token));
    const id = list.body.resumes[0].id;
    const dup = await request(app).post(`/api/resumes/${id}/duplicate`).set(auth(token));
    expect(dup.status).toBe(201);
    expect(dup.body.resume.title).toMatch(/copy/);

    await request(app).delete(`/api/resumes/${id}`).set(auth(token)).expect(200);
    await request(app).get(`/api/resumes/${id}`).set(auth(token)).expect(404);
  });

  it('rejects malformed content with field-level validation errors', async () => {
    const { token } = await register('bad@example.com');
    const list = await request(app).get('/api/resumes').set(auth(token));
    const id = list.body.resumes[0].id;
    const res = await request(app)
      .put(`/api/resumes/${id}`)
      .set(auth(token))
      .send({ content: { personal: { fullName: 42 } } });
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.fields['content.personal.fullName']).toBeTruthy();
  });

  it('renders a PDF from the chosen template and counts the export', async () => {
    const { token } = await register('pdf@example.com', 'premium');
    const list = await request(app).get('/api/resumes').set(auth(token));
    const id = list.body.resumes[0].id;
    await request(app)
      .put(`/api/resumes/${id}`)
      .set(auth(token))
      .send({ content: sample, theme: { templateId: 'corporate', accent: '#1e3a8a' } })
      .expect(200);

    const pdf = await request(app).get(`/api/resumes/${id}/pdf`).set(auth(token)).buffer(true).parse((res, cb) => {
      const chunks: Buffer[] = [];
      res.on('data', (c: Buffer) => chunks.push(c));
      res.on('end', () => cb(null, Buffer.concat(chunks)));
    });
    expect(pdf.status).toBe(200);
    expect(pdf.headers['content-type']).toContain('application/pdf');
    const buf = pdf.body as Buffer;
    expect(buf.length).toBeGreaterThan(20_000);
    expect(buf.subarray(0, 5).toString()).toBe('%PDF-');

    const row = await prisma.resume.findUnique({ where: { id } });
    expect(row?.exports).toBe(1);
  });

  it('returns the same HTML for preview that the PDF renderer uses', async () => {
    const { token } = await register('prev@example.com');
    const list = await request(app).get('/api/resumes').set(auth(token));
    const id = list.body.resumes[0].id;
    await request(app).put(`/api/resumes/${id}`).set(auth(token)).send({ content: sample }).expect(200);
    const preview = await request(app).get(`/api/resumes/${id}/preview`).set(auth(token));
    expect(preview.status).toBe(200);
    expect(preview.body.html).toContain('Isolation Tester');
    expect(preview.body.html).toContain('/fonts/Inter-400.woff2');
    expect(preview.body.html).toContain('tpl-modern');
    expect(preview.body.html).toContain("font-family:'Inter'");
  });
});
