import { NextResponse } from 'next/server';
import {
  isHttpsRequest,
  normalizeUsername,
  SESSION_COOKIE,
  signSessionToken,
  toPublicUser,
  verifyPassword,
} from '@/lib/auth';
import { getDatabase } from '@/lib/store';
import { checkRateLimit, getClientIp } from '@/lib/validation';

export async function POST(req: Request) {
  const rl = checkRateLimit('auth_login', getClientIp(req), 12, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Terlalu banyak percobaan login. Tunggu sebentar sebelum mencoba lagi.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
    );
  }
  const body = (await req.json().catch(() => ({}))) as {
    identifier?: string;
    email?: string;
    password?: string;
  };
  const rawId = String(body.identifier || body.email || '').trim().toLowerCase();
  const normalizedId = normalizeUsername(rawId);
  const password = String(body.password || '');

  if (!rawId || !password) {
    return NextResponse.json({ error: 'Username/email dan password wajib diisi' }, { status: 400 });
  }

  const db = await getDatabase();
  const user = db.users.find(
    (u) =>
      u.email.toLowerCase() === rawId ||
      u.username.toLowerCase() === rawId ||
      (normalizedId.length > 0 && u.username.toLowerCase() === normalizedId)
  );
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return NextResponse.json(
      { error: 'Username/email atau password tidak sesuai' },
      { status: 401 }
    );
  }
  if (user.verificationStatus === 'SUSPENDED') {
    return NextResponse.json({ error: 'Akun ini sedang dinonaktifkan oleh Admin' }, { status: 403 });
  }

  const token = signSessionToken(user.id);
  if (user.role !== 'admin' && !user.emailVerified) {
    const pendingRes = NextResponse.json(
      {
        error: 'Email Anda belum diverifikasi. Silakan buka email konfirmasi di kotak masuk Anda terlebih dahulu.',
        code: 'EMAIL_NOT_VERIFIED',
        email: user.email,
      },
      { status: 403 }
    );
    pendingRes.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: isHttpsRequest(req),
      path: '/',
      maxAge: 60 * 60 * 24,
    });
    return pendingRes;
  }

  const res = NextResponse.json({ user: toPublicUser(user) });
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttpsRequest(req),
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}
