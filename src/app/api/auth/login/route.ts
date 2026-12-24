import { NextResponse } from 'next/server';
import { SESSION_COOKIE, signSessionToken, toPublicUser, verifyPassword } from '@/lib/auth';
import { getDatabase } from '@/lib/store';

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { email?: string; password?: string; demoUserId?: string };
  const db = await getDatabase();

  let user = null;
  if (body.demoUserId) {
    user = db.users.find((u) => u.id === body.demoUserId) || null;
  } else {
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const found = db.users.find((u) => u.email.toLowerCase() === email);
    if (!found || !verifyPassword(password, found.passwordHash)) {
      return NextResponse.json({ error: 'Email atau password tidak sesuai' }, { status: 401 });
    }
    user = found;
  }

  if (!user) return NextResponse.json({ error: 'Akun tidak ditemukan' }, { status: 404 });

  const token = signSessionToken(user.id);
  const res = NextResponse.json({ user: toPublicUser(user) });
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}
