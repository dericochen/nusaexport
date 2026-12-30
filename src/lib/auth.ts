import crypto from 'crypto';
import type { PublicUser, UserAccount } from './types';

export const SESSION_COOKIE = 'nusaexport_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days
const RESET_TTL_MS = 1000 * 60 * 30; // 30 minutes

const gAuth = globalThis as unknown as { __nusaDevAuthSecret?: string };
function getAuthSecret(): string {
  const envSecret = process.env.AUTH_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) return envSecret;
  if (process.env.NODE_ENV === 'production' && process.env.VERCEL) {
    throw new Error('FATAL: AUTH_SECRET environment variable must be set in production.');
  }
  if (!gAuth.__nusaDevAuthSecret) {
    gAuth.__nusaDevAuthSecret = crypto.randomBytes(32).toString('hex');
  }
  return gAuth.__nusaDevAuthSecret;
}

export function signWebhookSignature(body: string): string {
  const secret = process.env.WEBHOOK_SECRET?.trim() || getAuthSecret();
  return crypto.createHmac('sha256', secret).update(body).digest('hex');
}

export function verifyWebhookSignature(body: string, signature: string | null): boolean {
  if (!signature || signature.length !== 64) return false;
  const expected = signWebhookSignature(body);
  return crypto.timingSafeEqual(Buffer.from(signature, 'utf8'), Buffer.from(expected, 'utf8'));
}

export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase().replace(/[^a-z0-9._-]/g, '');
}

export function isHttpsRequest(req: Request): boolean {
  const proto = req.headers.get('x-forwarded-proto');
  if (proto) return proto.split(',')[0].trim() === 'https';
  return req.url.startsWith('https://');
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 32).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  if (storedHash.includes(':')) {
    const [salt, keyHex] = storedHash.split(':');
    if (!salt || !keyHex) return false;
    const derived = crypto.scryptSync(password, salt, 32);
    const stored = Buffer.from(keyHex, 'hex');
    if (derived.length !== stored.length) return false;
    return crypto.timingSafeEqual(derived, stored);
  }
  const legacy = crypto.scryptSync(password, 'nusaexport-salt-v1', 32);
  const stored = Buffer.from(storedHash, 'hex');
  if (legacy.length !== stored.length) return false;
  return crypto.timingSafeEqual(legacy, stored);
}

export function signSessionToken(userId: string, ttlMs: number = SESSION_TTL_MS): string {
  const now = Date.now();
  const payload = Buffer.from(
    JSON.stringify({ uid: userId, iat: now, exp: now + ttlMs })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', getAuthSecret()).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string | undefined | null): string | null {
  if (!token || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', getAuthSecret()).update(payload).digest('base64url');
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      uid?: string;
      exp?: number;
    };
    if (typeof parsed.uid !== 'string') return null;
    if (typeof parsed.exp === 'number' && Date.now() > parsed.exp) return null;
    return parsed.uid;
  } catch {
    return null;
  }
}

/**
 * Stateless single-use password reset token.
 * HMAC key binds to the user's current passwordHash so any password change
 * automatically invalidates previously issued reset links.
 */
export function signPasswordResetToken(
  userId: string,
  currentPasswordHash: string,
  ttlMs: number = RESET_TTL_MS
): string {
  const exp = Date.now() + ttlMs;
  const payload = Buffer.from(JSON.stringify({ uid: userId, exp, purpose: 'pwd_reset' })).toString(
    'base64url'
  );
  const key = `${getAuthSecret()}:reset:${currentPasswordHash}`;
  const sig = crypto.createHmac('sha256', key).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function parsePasswordResetUserId(token: string | undefined | null): string | null {
  if (!token || !token.includes('.')) return null;
  const [payload] = token.split('.');
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      uid?: string;
      exp?: number;
      purpose?: string;
    };
    if (parsed.purpose !== 'pwd_reset' || typeof parsed.uid !== 'string') return null;
    if (typeof parsed.exp !== 'number' || Date.now() > parsed.exp) return null;
    return parsed.uid;
  } catch {
    return null;
  }
}

export function verifyPasswordResetToken(
  token: string | undefined | null,
  currentPasswordHash: string
): string | null {
  if (!token || !token.includes('.')) return null;
  const uid = parsePasswordResetUserId(token);
  if (!uid) return null;
  const [payload, sig] = token.split('.');
  const key = `${getAuthSecret()}:reset:${currentPasswordHash}`;
  const expected = crypto.createHmac('sha256', key).update(payload).digest('base64url');
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  return uid;
}

export function signEmailVerifyToken(
  userId: string,
  email: string,
  ttlMs: number = 1000 * 60 * 60 * 24
): string {
  const exp = Date.now() + ttlMs;
  const payload = Buffer.from(
    JSON.stringify({ uid: userId, email: email.toLowerCase(), exp, purpose: 'email_verify' })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', `${getAuthSecret()}:verify:${email.toLowerCase()}`)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyEmailVerifyToken(
  token: string | undefined | null
): { uid: string; email: string } | null {
  if (!token || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      uid?: string;
      email?: string;
      exp?: number;
      purpose?: string;
    };
    if (
      parsed.purpose !== 'email_verify' ||
      typeof parsed.uid !== 'string' ||
      typeof parsed.email !== 'string' ||
      typeof parsed.exp !== 'number' ||
      Date.now() > parsed.exp
    ) {
      return null;
    }
    const expected = crypto
      .createHmac('sha256', `${getAuthSecret()}:verify:${parsed.email.toLowerCase()}`)
      .update(payload)
      .digest('base64url');
    if (sig.length !== expected.length) return null;
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
    return { uid: parsed.uid, email: parsed.email.toLowerCase() };
  } catch {
    return null;
  }
}

export async function getSessionUserId(): Promise<string | null> {
  const { cookies } = await import('next/headers');
  const store = await cookies();
  return verifySessionToken(store.get(SESSION_COOKIE)?.value);
}

/**
 * Resolves the authenticated session user via targeted SQL lookup and enforces
 * immediate server-side suspension revocation (fixes stale 7-day cookie bypass).
 */
export async function getActiveSessionUser(): Promise<
  | { status: 'OK'; user: UserAccount }
  | { status: 'UNAUTHENTICATED'; error: string; httpStatus: 401 }
  | { status: 'SUSPENDED'; error: string; httpStatus: 403 }
  | { status: 'EMAIL_UNVERIFIED'; error: string; httpStatus: 403 }
> {
  const uid = await getSessionUserId();
  if (!uid) {
    return { status: 'UNAUTHENTICATED', error: 'Silakan masuk terlebih dahulu.', httpStatus: 401 };
  }
  const { getUserById } = await import('./store');
  const user = await getUserById(uid);
  if (!user) {
    return { status: 'UNAUTHENTICATED', error: 'Sesi tidak valid atau akun tidak ditemukan.', httpStatus: 401 };
  }
  if (user.verificationStatus === 'SUSPENDED') {
    return {
      status: 'SUSPENDED',
      error: 'Akun Anda sedang dinonaktifkan oleh Admin. Hubungi tim NusaExport untuk informasi lanjut.',
      httpStatus: 403,
    };
  }
  if (user.role !== 'admin' && !user.emailVerified) {
    return {
      status: 'EMAIL_UNVERIFIED',
      error: 'Email Anda belum dikonfirmasi. Cek kotak masuk email untuk mengaktifkan akun terlebih dahulu.',
      httpStatus: 403,
    };
  }
  return { status: 'OK', user };
}

export function toPublicUser(user: UserAccount): PublicUser {
  const { passwordHash: _ignored, ...pub } = user;
  void _ignored;
  return pub;
}
