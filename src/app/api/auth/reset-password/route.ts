import { NextResponse } from 'next/server';
import { hashPassword, parsePasswordResetUserId, verifyPasswordResetToken } from '@/lib/auth';
import { getDatabase, saveDatabase } from '@/lib/store';
import { checkRateLimit, getClientIp } from '@/lib/validation';

export async function POST(req: Request) {
  const rl = checkRateLimit('auth_reset', getClientIp(req), 8, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Terlalu banyak percobaan reset password. Coba lagi sebentar.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
    );
  }
  const body = (await req.json().catch(() => ({}))) as {
    token?: string;
    newPassword?: string;
  };
  const token = String(body.token || '').trim();
  const newPassword = String(body.newPassword || '');

  if (!token) {
    return NextResponse.json({ error: 'Token konfirmasi email tidak ditemukan.' }, { status: 400 });
  }
  if (newPassword.length < 6) {
    return NextResponse.json({ error: 'Password baru minimal 6 karakter.' }, { status: 400 });
  }

  const uid = parsePasswordResetUserId(token);
  if (!uid) {
    return NextResponse.json(
      { error: 'Tautan reset password tidak valid atau sudah kedaluwarsa.' },
      { status: 400 }
    );
  }

  const db = await getDatabase();
  const user = db.users.find((u) => u.id === uid);
  if (!user) {
    return NextResponse.json({ error: 'Akun tidak ditemukan.' }, { status: 404 });
  }

  const verifiedUid = verifyPasswordResetToken(token, user.passwordHash);
  if (!verifiedUid) {
    return NextResponse.json(
      { error: 'Tautan reset password sudah pernah digunakan atau tidak berlaku lagi.' },
      { status: 400 }
    );
  }

  user.passwordHash = hashPassword(newPassword);
  await saveDatabase(db);

  return NextResponse.json({
    ok: true,
    message: 'Password berhasil diperbarui. Silakan masuk dengan password baru Anda.',
  });
}
