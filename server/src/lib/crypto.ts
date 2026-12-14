import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { env } from '../env';

const BCRYPT_ROUNDS = 11;

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, BCRYPT_ROUNDS);
}

export async function verifyPassword(plain: string, hash: string | null | undefined): Promise<boolean> {
  if (!hash) return false;
  try {
    return await bcrypt.compare(plain, hash);
  } catch {
    return false;
  }
}

/** Opaque token for sessions and reset links: 32 random bytes, base64url. */
export function randomToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString('base64url');
}

export function sha256(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

/** AES-256-GCM: ciphertext is `v1.<iv>.<tag>.<payload>` in base64url pieces. */
export function encrypt(plain: string): string {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', env.encryptionKey, iv);
  const enc = Buffer.concat([c.update(plain, 'utf8'), c.final()]);
  const tag = c.getAuthTag();
  return ['v1', iv.toString('base64url'), tag.toString('base64url'), enc.toString('base64url')].join('.');
}

export function decrypt(payload: string): string {
  if (!payload.startsWith('v1.')) return payload; // legacy/plain value
  const [, ivB64, tagB64, dataB64] = payload.split('.');
  const d = crypto.createDecipheriv('aes-256-gcm', env.encryptionKey, Buffer.from(ivB64, 'base64url'));
  d.setAuthTag(Buffer.from(tagB64, 'base64url'));
  return Buffer.concat([d.update(Buffer.from(dataB64, 'base64url')), d.final()]).toString('utf8');
}

export function encryptJson(value: unknown): string {
  return encrypt(JSON.stringify(value));
}

export function decryptJson<T>(payload: string, fallback: T): T {
  try {
    return JSON.parse(decrypt(payload)) as T;
  } catch {
    return fallback;
  }
}
