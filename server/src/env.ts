import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(here, '../.data');

/** A stable key for encrypting sensitive columns. Generated once in dev. */
function encryptionKey(): Buffer {
  const fromEnv = process.env.APP_ENCRYPTION_KEY?.trim();
  if (fromEnv) {
    const buf = /^[0-9a-f]{64}$/i.test(fromEnv)
      ? Buffer.from(fromEnv, 'hex')
      : Buffer.from(fromEnv, 'base64');
    if (buf.length !== 32) {
      throw new Error('APP_ENCRYPTION_KEY must be 32 bytes (64 hex chars or base64)');
    }
    return buf;
  }
  fs.mkdirSync(dataDir, { recursive: true });
  const file = path.join(dataDir, 'secret.key');
  if (fs.existsSync(file)) return Buffer.from(fs.readFileSync(file, 'utf8').trim(), 'hex');
  const key = crypto.randomBytes(32);
  fs.writeFileSync(file, key.toString('hex'), { mode: 0o600 });
  // eslint-disable-next-line no-console
  console.warn('[resumecraft] APP_ENCRYPTION_KEY not set — generated .data/secret.key for local development.');
  return key;
}

function jwtSecret(): string {
  const fromEnv = process.env.JWT_SECRET?.trim();
  if (fromEnv && fromEnv !== 'change-me') return fromEnv;
  fs.mkdirSync(dataDir, { recursive: true });
  const file = path.join(dataDir, 'jwt.secret');
  if (fs.existsSync(file)) return fs.readFileSync(file, 'utf8').trim();
  const secret = crypto.randomBytes(48).toString('hex');
  fs.writeFileSync(file, secret, { mode: 0o600 });
  // eslint-disable-next-line no-console
  console.warn('[resumecraft] JWT_SECRET not set — generated .data/jwt.secret for local development.');
  return secret;
}

const num = (v: string | undefined, d: number) => (v && !Number.isNaN(Number(v)) ? Number(v) : d);

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  isProd: process.env.NODE_ENV === 'production',
  isTest: process.env.NODE_ENV === 'test',
  port: num(process.env.PORT, 4000),
  appUrl: process.env.APP_URL ?? 'http://localhost:5173',
  databaseUrl: process.env.DATABASE_URL ?? 'file:./dev.db',
  jwtSecret: jwtSecret(),
  encryptionKey: encryptionKey(),
  accessTtlMin: num(process.env.ACCESS_TOKEN_TTL_MIN, 20),
  refreshTtlDays: num(process.env.REFRESH_TOKEN_TTL_DAYS, 30),
  chromePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome',
};

export const integrations = {
  get google() {
    return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
  },
  ai: {
    get openai() {
      return Boolean(process.env.OPENAI_API_KEY);
    },
    get gemini() {
      return Boolean(process.env.GEMINI_API_KEY);
    },
    get any() {
      return Boolean(process.env.OPENAI_API_KEY || process.env.GEMINI_API_KEY);
    },
  },
  get stripe() {
    return Boolean(process.env.STRIPE_SECRET_KEY && !process.env.STRIPE_SECRET_KEY.startsWith('sk_live_'));
  },
  get stripeKeyLooksLive() {
    return Boolean(process.env.STRIPE_SECRET_KEY?.startsWith('sk_live_'));
  },
  get smtp() {
    return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER);
  },
};

/** What the UI shows in plain words when a feature has no credentials. */
export const integrationHints = {
  google: 'Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET (Google Cloud Console → Credentials → OAuth client → Web).',
  ai: 'Set OPENAI_API_KEY (or GEMINI_API_KEY) in the server environment.',
  stripe: 'Set STRIPE_SECRET_KEY (test mode), STRIPE_PRICE_PRO and STRIPE_PRICE_PREMIUM.',
  smtp: 'Set SMTP_HOST, SMTP_USER and SMTP_PASS so reset emails can be delivered.',
};
