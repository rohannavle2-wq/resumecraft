import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db';
import { encrypt, decrypt, encryptJson, decryptJson, hashPassword, randomToken, sha256, verifyPassword } from '../lib/crypto';
import { ApiError, ah, badRequest, conflict, notFound, unauthorized } from '../lib/http';
import { audit } from '../lib/audit';
import { authLimiter, resetLimiter } from '../lib/ratelimit';
import {
  REFRESH_COOKIE,
  clearRefreshCookie,
  createSession,
  setRefreshCookie,
  signAccess,
} from '../lib/tokens';
import { requireAuth } from '../middleware/auth';
import { env, integrationHints, integrations } from '../env';
import { sendMail } from '../lib/mailer';
import { DEFAULT_ORDER, emptyContent, computeCompletion, ResumeContent } from '../../../shared/types';

export const authRouter = Router();

const emailSchema = z.string().trim().toLowerCase().email('Enter a valid email address.').max(200);
const passwordSchema = z
  .string()
  .min(8, 'Use at least 8 characters.')
  .max(200)
  .refine((v) => /[a-zA-Z]/.test(v) && /[0-9]/.test(v), 'Include at least one letter and one number.');

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Tell us your name.').max(120),
  email: emailSchema,
  password: passwordSchema,
});

const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Enter your password.').max(200),
});

function publicUser(user: {
  id: string;
  email: string;
  name: string;
  plan: string;
  role: string;
  provider: string;
  avatarUrl: string | null;
  phoneEnc: string | null;
  headline: string | null;
  location: string | null;
  website: string | null;
  linkedin: string | null;
  createdAt: Date;
}) {
  let phone = '';
  try {
    phone = user.phoneEnc ? decrypt(user.phoneEnc) : '';
  } catch {
    phone = '';
  }
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    plan: user.plan,
    role: user.role,
    provider: user.provider,
    avatarUrl: user.avatarUrl,
    phone,
    headline: user.headline,
    location: user.location,
    website: user.website,
    linkedin: user.linkedin,
    createdAt: user.createdAt,
  };
}

authRouter.post(
  '/register',
  authLimiter,
  ah(async (req, res) => {
    const body = registerSchema.parse(req.body);
    const existing = await prisma.user.findUnique({ where: { email: body.email } });
    if (existing) throw conflict('EMAIL_TAKEN', 'An account with that email already exists. Try signing in.');

    const user = await prisma.user.create({
      data: {
        email: body.email,
        name: body.name,
        passwordHash: await hashPassword(body.password),
        provider: 'local',
      },
    });

    // Give every new account one starter resume so the dashboard is never empty.
    const starter: ResumeContent = emptyContent();
    await prisma.resume.create({
      data: {
        userId: user.id,
        title: 'My first resume',
        templateId: 'modern',
        contentEnc: encryptJson(starter),
        themeEnc: encryptJson({ templateId: 'modern', accent: '#4f46e5', font: 'sans', fontScale: 1, density: 'normal', sectionOrder: DEFAULT_ORDER, showPhoto: true }),
        completion: computeCompletion(starter),
      },
    });

    const token = await createSession(user.id, req);
    setRefreshCookie(req, res, token);
    audit({ action: 'auth.register', userId: user.id, req, entity: 'user', entityId: user.id });
    res.status(201).json({ user: publicUser(user), accessToken: signAccess({ sub: user.id, email: user.email, plan: user.plan, role: user.role }) });
  }),
);

authRouter.post(
  '/login',
  authLimiter,
  ah(async (req, res) => {
    const body = loginSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email: body.email } });
    const ok = user ? await verifyPassword(body.password, user.passwordHash) : false;
    if (!user || !ok) {
      audit({ action: 'auth.login_failed', userId: user?.id, req, meta: { email: body.email } });
      throw unauthorized('Email or password is incorrect.');
    }
    const token = await createSession(user.id, req);
    setRefreshCookie(req, res, token);
    audit({ action: 'auth.login', userId: user.id, req });
    res.json({ user: publicUser(user), accessToken: signAccess({ sub: user.id, email: user.email, plan: user.plan, role: user.role }) });
  }),
);

authRouter.post(
  '/refresh',
  ah(async (req, res) => {
    const raw = req.cookies?.[REFRESH_COOKIE];
    if (!raw) throw unauthorized('No active session.');
    const session = await prisma.session.findUnique({ where: { tokenHash: sha256(raw) }, include: { user: true } });
    if (!session) {
      clearRefreshCookie(req, res);
      throw unauthorized('No active session.');
    }
    if (session.revokedAt) {
      // Reuse of a rotated token: assume theft and drop every session for the user.
      await prisma.session.updateMany({ where: { userId: session.userId, revokedAt: null }, data: { revokedAt: new Date() } });
      clearRefreshCookie(req, res);
      audit({ action: 'auth.refresh_reuse_detected', userId: session.userId, req });
      throw unauthorized('For your security we signed you out everywhere. Please sign in again.');
    }
    if (session.expiresAt.getTime() < Date.now()) {
      clearRefreshCookie(req, res);
      throw unauthorized('Your session expired. Please sign in again.');
    }
    await prisma.session.update({ where: { id: session.id }, data: { revokedAt: new Date() } });
    const next = await createSession(session.userId, req);
    setRefreshCookie(req, res, next);
    const user = session.user;
    res.json({ user: publicUser(user), accessToken: signAccess({ sub: user.id, email: user.email, plan: user.plan, role: user.role }) });
  }),
);

authRouter.post(
  '/logout',
  ah(async (req, res) => {
    const raw = req.cookies?.[REFRESH_COOKIE];
    if (raw) {
      await prisma.session
        .updateMany({ where: { tokenHash: sha256(raw), revokedAt: null }, data: { revokedAt: new Date() } })
        .catch(() => undefined);
    }
    clearRefreshCookie(req, res);
    audit({ action: 'auth.logout', userId: req.user?.id, req });
    res.json({ ok: true });
  }),
);

authRouter.get(
  '/me',
  requireAuth,
  ah(async (req, res) => {
    const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
    if (!user) throw unauthorized();
    res.json({ user: publicUser(user) });
  }),
);

const profileSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  headline: z.string().trim().max(160).optional(),
  location: z.string().trim().max(160).optional(),
  phone: z.string().trim().max(40).optional(),
  website: z.string().trim().max(200).optional(),
  linkedin: z.string().trim().max(200).optional(),
});

authRouter.patch(
  '/me',
  requireAuth,
  ah(async (req, res) => {
    const body = profileSchema.parse(req.body);
    const data: Record<string, unknown> = {};
    if (body.name !== undefined) data.name = body.name;
    if (body.headline !== undefined) data.headline = body.headline;
    if (body.location !== undefined) data.location = body.location;
    if (body.website !== undefined) data.website = body.website;
    if (body.linkedin !== undefined) data.linkedin = body.linkedin;
    if (body.phone !== undefined) data.phoneEnc = body.phone ? encrypt(body.phone) : null;
    const user = await prisma.user.update({ where: { id: req.user!.id }, data });
    audit({ action: 'account.profile_updated', userId: user.id, req, entity: 'user', entityId: user.id });
    res.json({ user: publicUser(user) });
  }),
);

const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1, 'Enter your current password.'),
  newPassword: passwordSchema,
});

authRouter.post(
  '/change-password',
  requireAuth,
  authLimiter,
  ah(async (req, res) => {
    const body = passwordChangeSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
    if (!user) throw unauthorized();
    if (!user.passwordHash) throw badRequest('This account signs in with Google, so it has no password yet.');
    if (!(await verifyPassword(body.currentPassword, user.passwordHash))) {
      throw badRequest('That current password is not right.');
    }
    await prisma.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(body.newPassword) } });
    // Sign out every other device.
    await prisma.session.updateMany({ where: { userId: user.id, revokedAt: null }, data: { revokedAt: new Date() } });
    const fresh = await createSession(user.id, req);
    setRefreshCookie(req, res, fresh);
    audit({ action: 'account.password_changed', userId: user.id, req });
    res.json({ ok: true, user: publicUser(user), accessToken: signAccess({ sub: user.id, email: user.email, plan: user.plan, role: user.role }) });
  }),
);

authRouter.post(
  '/forgot-password',
  resetLimiter,
  ah(async (req, res) => {
    const { email } = z.object({ email: emailSchema }).parse(req.body);
    const user = await prisma.user.findUnique({ where: { email } });
    let devResetUrl: string | undefined;
    let delivered = false;

    if (user) {
      const token = randomToken(32);
      await prisma.passwordReset.create({
        data: { userId: user.id, tokenHash: sha256(token), expiresAt: new Date(Date.now() + 60 * 60 * 1000) },
      });
      const origin = typeof req.headers.origin === 'string' && /^https?:\/\//.test(req.headers.origin)
        ? req.headers.origin
        : env.appUrl;
      const link = `${origin.replace(/\/$/, '')}/reset-password?token=${token}`;
      const mail = await sendMail({
        to: user.email,
        subject: 'Reset your ResumeCraft password',
        text: `Use this link within the hour to set a new password:\n\n${link}\n\nIf you did not ask for this, you can ignore this email.`,
        html: `<p>Use the link below within the hour to set a new password.</p><p><a href="${link}">Reset my password</a></p><p>If you did not ask for this, you can ignore this email.</p>`,
      });
      delivered = mail.sent;
      if (!mail.sent) {
        // No SMTP here: surface the link in the response so the flow is still
        // usable locally, clearly marked as a development convenience.
        devResetUrl = link;
      }
      audit({ action: 'auth.password_reset_requested', userId: user.id, req, meta: { delivered } });
    }

    res.json({
      ok: true,
      message: 'If that email has an account, a reset link is on its way.',
      emailDelivered: delivered,
      ...(devResetUrl ? { devResetUrl, devNote: 'SMTP is not configured, so the link is shown here instead of being emailed.' } : {}),
      smtpHint: integrations.smtp ? undefined : integrationHints.smtp,
    });
  }),
);

authRouter.post(
  '/reset-password',
  resetLimiter,
  ah(async (req, res) => {
    const body = z
      .object({ token: z.string().min(10, 'This reset link is not valid.'), password: passwordSchema })
      .parse(req.body);
    const record = await prisma.passwordReset.findUnique({ where: { tokenHash: sha256(body.token) } });
    if (!record || record.usedAt || record.expiresAt.getTime() < Date.now()) {
      throw badRequest('This reset link has expired. Request a new one.');
    }
    const user = await prisma.user.update({
      where: { id: record.userId },
      data: { passwordHash: await hashPassword(body.password), provider: 'local' },
    });
    await prisma.passwordReset.update({ where: { id: record.id }, data: { usedAt: new Date() } });
    await prisma.session.updateMany({ where: { userId: user.id, revokedAt: null }, data: { revokedAt: new Date() } });
    const token = await createSession(user.id, req);
    setRefreshCookie(req, res, token);
    audit({ action: 'auth.password_reset_completed', userId: user.id, req });
    res.json({ ok: true, user: publicUser(user), accessToken: signAccess({ sub: user.id, email: user.email, plan: user.plan, role: user.role }) });
  }),
);

/* ------------------------------- Google OAuth ------------------------------ */

const googleState = new Map<string, number>();

authRouter.get('/google/start', (req, res) => {
  if (!integrations.google) {
    res.status(503).json({
      error: {
        code: 'GOOGLE_NOT_CONFIGURED',
        message: 'Google sign-in is not configured on this deployment.',
        hint: integrationHints.google,
      },
    });
    return;
  }
  const state = randomToken(16);
  googleState.set(state, Date.now() + 10 * 60 * 1000);
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    redirect_uri: process.env.GOOGLE_REDIRECT_URI ?? `${env.appUrl}/api/auth/google/callback`,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    access_type: 'offline',
    prompt: 'select_account',
  });
  res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
});

authRouter.get(
  '/google/callback',
  ah(async (req, res) => {
    if (!integrations.google) throw new ApiError(503, 'GOOGLE_NOT_CONFIGURED', 'Google sign-in is not configured on this deployment.', { hint: integrationHints.google });
    const { code, state, error } = req.query as Record<string, string | undefined>;
    if (error) {
      res.redirect(`${env.appUrl}/login?error=google_denied`);
      return;
    }
    const expires = state ? googleState.get(state) : undefined;
    if (!state || !expires || expires < Date.now()) {
      res.redirect(`${env.appUrl}/login?error=google_state`);
      return;
    }
    googleState.delete(state);

    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code: code ?? '',
        client_id: process.env.GOOGLE_CLIENT_ID!,
        client_secret: process.env.GOOGLE_CLIENT_SECRET!,
        redirect_uri: process.env.GOOGLE_REDIRECT_URI ?? `${env.appUrl}/api/auth/google/callback`,
        grant_type: 'authorization_code',
      }),
    });
    if (!tokenRes.ok) {
      res.redirect(`${env.appUrl}/login?error=google_token`);
      return;
    }
    const tokens = (await tokenRes.json()) as { access_token?: string };
    const profileRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { authorization: `Bearer ${tokens.access_token}` },
    });
    if (!profileRes.ok) {
      res.redirect(`${env.appUrl}/login?error=google_profile`);
      return;
    }
    const profile = (await profileRes.json()) as { sub: string; email?: string; name?: string; picture?: string };
    if (!profile.email) {
      res.redirect(`${env.appUrl}/login?error=google_email`);
      return;
    }
    const email = profile.email.toLowerCase();
    let user = await prisma.user.findFirst({ where: { OR: [{ googleId: profile.sub }, { email }] } });
    if (!user) {
      user = await prisma.user.create({
        data: {
          email,
          name: profile.name ?? email.split('@')[0],
          provider: 'google',
          googleId: profile.sub,
          avatarUrl: profile.picture,
        },
      });
      const starter = emptyContent();
      await prisma.resume.create({
        data: {
          userId: user.id,
          title: 'My first resume',
          templateId: 'modern',
          contentEnc: encryptJson(starter),
          themeEnc: encryptJson({ templateId: 'modern', accent: '#4f46e5', font: 'sans', fontScale: 1, density: 'normal', sectionOrder: DEFAULT_ORDER, showPhoto: true }),
          completion: computeCompletion(starter),
        },
      });
    } else if (!user.googleId) {
      user = await prisma.user.update({ where: { id: user.id }, data: { googleId: profile.sub, provider: 'local' } });
    }
    const token = await createSession(user.id, req);
    setRefreshCookie(req, res, token);
    audit({ action: 'auth.google_login', userId: user.id, req });
    res.redirect(`${env.appUrl}/auth/callback`);
  }),
);

/* --------------------------------- account -------------------------------- */

authRouter.delete(
  '/me',
  requireAuth,
  ah(async (req, res) => {
    const body = z.object({ password: z.string().optional() }).parse(req.body ?? {});
    const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
    if (!user) throw notFound();
    if (user.passwordHash) {
      const ok = await verifyPassword(body.password ?? '', user.passwordHash);
      if (!ok) throw badRequest('Enter your password to confirm.', { password: 'That password is not right.' });
    }
    await prisma.user.delete({ where: { id: user.id } });
    clearRefreshCookie(req, res);
    audit({ action: 'account.deleted', userId: undefined, req, meta: { email: user.email } });
    res.json({ ok: true });
  }),
);

// Exported for tests that need to reset the in-memory OAuth state map.
export function _clearGoogleState() {
  googleState.clear();
}
