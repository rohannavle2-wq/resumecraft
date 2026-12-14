import { beforeAll, afterAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Express } from 'express';
import { createApp } from '../src/app';
import { prisma } from '../src/db';
import { resetDb, extractCookie } from './helpers';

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

const creds = { name: 'Test User', email: 'test@example.com', password: 'Passw0rd123' };

describe('auth', () => {
  it('registers a user, sets an httpOnly refresh cookie and returns an access token', async () => {
    const res = await request(app).post('/api/auth/register').send(creds);
    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe(creds.email);
    expect(res.body.user.plan).toBe('free');
    expect(typeof res.body.accessToken).toBe('string');
    const cookie = String(res.headers['set-cookie']?.[0] ?? '');
    expect(cookie).toContain('rc_rt=');
    expect(cookie).toContain('HttpOnly');
    expect(JSON.stringify(res.body)).not.toContain('passwordHash');
  });

  it('rejects a weak password and a duplicate email', async () => {
    const weak = await request(app).post('/api/auth/register').send({ ...creds, password: 'short' });
    expect(weak.status).toBe(422);
    expect(weak.body.error.fields.password).toBeTruthy();

    await request(app).post('/api/auth/register').send(creds).expect(201);
    const dupe = await request(app).post('/api/auth/register').send(creds);
    expect(dupe.status).toBe(409);
    expect(dupe.body.error.code).toBe('EMAIL_TAKEN');
  });

  it('hashes the password and never stores it in plain text', async () => {
    await request(app).post('/api/auth/register').send(creds).expect(201);
    const user = await prisma.user.findUnique({ where: { email: creds.email } });
    expect(user?.passwordHash).toBeTruthy();
    expect(user?.passwordHash).not.toContain(creds.password);
    expect(user?.passwordHash?.startsWith('$2')).toBe(true);
  });

  it('logs in, rejects a wrong password and revokes the session on logout', async () => {
    await request(app).post('/api/auth/register').send(creds).expect(201);
    const login = await request(app).post('/api/auth/login').send({ email: creds.email, password: creds.password });
    expect(login.status).toBe(200);
    const cookie = extractCookie(login);

    const bad = await request(app).post('/api/auth/login').send({ email: creds.email, password: 'WrongPass1' });
    expect(bad.status).toBe(401);
    expect(bad.body.error.message).toMatch(/incorrect/i);

    await request(app).post('/api/auth/logout').set('Cookie', cookie).expect(200);
    const after = await request(app).post('/api/auth/refresh').set('Cookie', cookie);
    expect(after.status).toBe(401);
  });

  it('rotates refresh tokens and detects reuse of a rotated token', async () => {
    const reg = await request(app).post('/api/auth/register').send(creds);
    const firstCookie = extractCookie(reg);

    const refreshed = await request(app).post('/api/auth/refresh').set('Cookie', firstCookie);
    expect(refreshed.status).toBe(200);
    expect(extractCookie(refreshed)).not.toBe(firstCookie);

    // Replaying the old cookie must invalidate the whole family.
    const replay = await request(app).post('/api/auth/refresh').set('Cookie', firstCookie);
    expect(replay.status).toBe(401);

    const fresh = await request(app).post('/api/auth/refresh').set('Cookie', extractCookie(refreshed));
    expect(fresh.status).toBe(401);

    const active = await prisma.session.count({ where: { revokedAt: null } });
    expect(active).toBe(0);
  });

  it('keeps /me private and returns the profile for a valid token', async () => {
    const reg = await request(app).post('/api/auth/register').send(creds);
    await request(app).get('/api/auth/me').expect(401);
    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${reg.body.accessToken}`);
    expect(me.status).toBe(200);
    expect(me.body.user.email).toBe(creds.email);
  });

  it('runs a full password reset without SMTP, surfacing the link for local use', async () => {
    const reg = await request(app).post('/api/auth/register').send(creds);
    const forgot = await request(app).post('/api/auth/forgot-password').send({ email: creds.email });
    expect(forgot.status).toBe(200);
    expect(forgot.body.emailDelivered).toBe(false);
    expect(forgot.body.devResetUrl).toContain('/reset-password?token=');
    const token = new URL(forgot.body.devResetUrl).searchParams.get('token')!;

    const reset = await request(app).post('/api/auth/reset-password').send({ token, password: 'NewPassw0rd' });
    expect(reset.status).toBe(200);

    const login = await request(app).post('/api/auth/login').send({ email: creds.email, password: 'NewPassw0rd' });
    expect(login.status).toBe(200);

    // A used token cannot be replayed.
    const again = await request(app).post('/api/auth/reset-password').send({ token, password: 'Another1Pass' });
    expect(again.status).toBe(400);
    expect(reg.status).toBe(201);
  });

  it('does not reveal whether an email exists', async () => {
    const res = await request(app).post('/api/auth/forgot-password').send({ email: 'nobody@example.com' });
    expect(res.status).toBe(200);
    expect(res.body.devResetUrl).toBeUndefined();
    expect(res.body.message).toMatch(/if that email/i);
  });

  it('changes the password and signs other sessions out', async () => {
    const reg = await request(app).post('/api/auth/register').send(creds);
    const token = reg.body.accessToken as string;
    const cookie = extractCookie(reg);
    expect(cookie).toBeTruthy();

    const res = await request(app)
      .post('/api/auth/change-password')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPassword: creds.password, newPassword: 'Changed0Pass' });
    expect(res.status).toBe(200);

    const oldSession = await prisma.session.count({ where: { revokedAt: null } });
    expect(oldSession).toBe(1); // only the newly issued one

    const oldLogin = await request(app).post('/api/auth/login').send({ email: creds.email, password: creds.password });
    expect(oldLogin.status).toBe(401);
    const newLogin = await request(app).post('/api/auth/login').send({ email: creds.email, password: 'Changed0Pass' });
    expect(newLogin.status).toBe(200);
  });

  it('reports Google as not configured rather than faking a redirect', async () => {
    const res = await request(app).get('/api/auth/google/start');
    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe('GOOGLE_NOT_CONFIGURED');
    expect(res.body.error.hint).toMatch(/GOOGLE_CLIENT_ID/);
  });

  it('rate limits repeated sign-in attempts for one email', async () => {
    process.env.TEST_RATE_LIMIT = '1';
    try {
    await request(app).post('/api/auth/register').send(creds).expect(201);
    let limited = false;
    for (let i = 0; i < 15; i += 1) {
      const res = await request(app).post('/api/auth/login').send({ email: creds.email, password: 'WrongPass1' });
      if (res.status === 429) {
        limited = true;
        expect(res.body.error.code).toBe('AUTH_RATE_LIMITED');
        break;
      }
    }
    expect(limited).toBe(true);
    } finally {
      delete process.env.TEST_RATE_LIMIT;
    }
  });
});
