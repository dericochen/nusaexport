import { NextResponse } from 'next/server';
import { verifyEmailVerifyToken } from '@/lib/auth';
import { getDatabase, saveDatabase } from '@/lib/store';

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
  await saveDatabase(db);
  return NextResponse.json({ ok: true, email: user.email });
}
