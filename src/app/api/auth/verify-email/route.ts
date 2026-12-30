import { NextResponse } from 'next/server';
import { isHttpsRequest, SESSION_COOKIE, signSessionToken, verifyEmailVerifyToken } from '@/lib/auth';
import { getDatabase, upsertUserRow } from '@/lib/store';

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { token?: string };
  const token = String(body.token || '').trim();
  const parsed = verifyEmailVerifyToken(token);
  if (!parsed) {
    return NextResponse.json(
      { error: 'Tautan verifikasi email tidak valid atau sudah kedaluwarsa.' },
      { status: 400 }
    );
  }

  const db = await getDatabase();
  const user = db.users.find(
    (u) => u.id === parsed.uid && u.email.toLowerCase() === parsed.email
  );
  if (!user) {
    return NextResponse.json({ error: 'Akun tidak ditemukan.' }, { status: 404 });
  }

  user.emailVerified = true;
  await upsertUserRow(user, db);

  const sessionToken = signSessionToken(user.id);
  const res = NextResponse.json({ ok: true, email: user.email, role: user.role });
  res.cookies.set(SESSION_COOKIE, sessionToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttpsRequest(req),
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}
