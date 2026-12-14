import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { env, integrations } from './env';
import { errorHandler } from './lib/http';
import { globalLimiter } from './lib/ratelimit';
import { optionalAuth } from './middleware/auth';
import { authRouter } from './routes/auth';
import { resumesRouter } from './routes/resumes';
import { aiRouter } from './routes/ai';
import { billingRouter } from './routes/billing';
import { publicRouter } from './routes/public';
import { accountRouter } from './routes/account';

const here = path.dirname(fileURLToPath(import.meta.url));
const clientDist = path.resolve(here, '../../client/dist');
const publicDir = path.resolve(here, '../public');

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(
    cors({
      origin: (origin, cb) => {
        if (!origin) return cb(null, true);
        const allowed = [env.appUrl, 'http://localhost:5173', 'http://127.0.0.1:5173'];
        if (allowed.includes(origin) || env.nodeEnv !== 'production') return cb(null, true);
        return cb(null, false);
      },
      credentials: true,
    }),
  );

  // Stripe needs the raw body for signature verification; everything else JSON.
  app.use(
    '/api/billing/webhook',
    express.raw({ type: 'application/json' }),
    (req, _res, next) => {
      (req as unknown as { rawBody: Buffer }).rawBody = req.body as Buffer;
      next();
    },
  );
  app.use(express.json({ limit: '3mb' }));
  app.use(cookieParser());
  app.use(optionalAuth);

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    if (env.isProd) {
      res.setHeader(
        'Content-Security-Policy',
        [
          "default-src 'self'",
          "img-src 'self' data: https:",
          "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
          "font-src 'self' data: https://fonts.gstatic.com",
          "script-src 'self'",
          // The support chat is a hosted Botpress page; nothing else may be framed.
          "frame-src 'self' https://*.botpress.cloud https://*.bpcontent.cloud",
          "connect-src 'self' https://*.botpress.cloud",
          "base-uri 'self'",
          "form-action 'self'",
        ].join('; '),
      );
    }
    next();
  });

  app.use('/fonts', express.static(path.join(publicDir, 'fonts'), { maxAge: '30d', immutable: true }));

  app.use('/api', globalLimiter);
  app.use('/api/public', publicRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/resumes', resumesRouter);
  app.use('/api/ai', aiRouter);
  app.use('/api/billing', billingRouter);
  app.use('/api/account', accountRouter);

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'That API endpoint does not exist.' } });
  });

  if (fs.existsSync(clientDist)) {
    app.use(
      express.static(clientDist, {
        index: false,
        setHeaders: (res, filePath) => {
          if (filePath.includes('/assets/')) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        },
      }),
    );
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      res.sendFile(path.join(clientDist, 'index.html'));
    });
  } else {
    app.get('/', (_req, res) => {
      res
        .status(200)
        .type('html')
        .send(
          `<body style="font-family:system-ui;padding:40px;line-height:1.6;max-width:640px">
             <h1>ResumeCraft API is running</h1>
             <p>The web app has not been built yet. Run <code>npm run build</code> in the project root, or <code>npm run dev</code> for the dev server on port 5173.</p>
             <p>API health: <a href="/api/public/health">/api/public/health</a></p>
           </body>`,
        );
    });
  }

  app.use(errorHandler);

  return app;
}

export const integrationSummary = {
  google: integrations.google,
  ai: integrations.ai.any,
  stripe: integrations.stripe,
  smtp: integrations.smtp,
};
