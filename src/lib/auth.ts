import crypto from 'crypto';
import type { PublicUser, UserAccount } from './types';

export const SESSION_COOKIE = 'nusaexport_session';
// shortcut: fallback secret for zero-config demo; set AUTH_SECRET in production env for rotation
const AUTH_SECRET = process.env.AUTH_SECRET || 'nusaexport-techleague-2026-session-secret';

export function hashPassword(password: string): string {
  return crypto.scryptSync(password, 'nusaexport-salt-v1', 32).toString('hex');
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const hash = hashPassword(password);
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(storedHash, 'hex'));
}

export function signSessionToken(userId: string): string {
  const payload = Buffer.from(JSON.stringify({ uid: userId, iat: Date.now() })).toString('base64url');
  const sig = crypto.createHmac('sha256', AUTH_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string | undefined | null): string | null {
  if (!token || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', AUTH_SECRET).update(payload).digest('base64url');
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as { uid?: string };
    return typeof parsed.uid === 'string' ? parsed.uid : null;
  } catch {
    return null;
  }
}

export async function getSessionUserId(): Promise<string | null> {
  const { cookies } = await import('next/headers');
  const store = await cookies();
  return verifySessionToken(store.get(SESSION_COOKIE)?.value);
}

export function toPublicUser(user: UserAccount): PublicUser {
  const { passwordHash: _ignored, ...pub } = user;
  void _ignored;
  return pub;
}
