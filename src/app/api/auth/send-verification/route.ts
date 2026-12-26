import { NextResponse } from 'next/server';
import { getSessionUserId, signEmailVerifyToken } from '@/lib/auth';
import { isEmailConfigured, sendAccountVerificationEmail } from '@/lib/email';
import { getDatabase } from '@/lib/store';
import { checkRateLimit } from '@/lib/validation';

export async function POST(req: Request) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: 'Silakan masuk terlebih dahulu.' }, { status: 401 });

  const rl = checkRateLimit('auth_verify_send', userId, 3, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Email verifikasi baru saja dikirim. Tunggu sebentar sebelum mengirim ulang.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
    );
  }

  if (!isEmailConfigured()) {
    return NextResponse.json(
      {
        error:
          'Layanan email belum diaktifkan di server. Hubungi admin untuk menambahkan RESEND_API_KEY & EMAIL_FROM.',
      },
      { status: 503 }
    );
  }

  const db = await getDatabase();
  const user = db.users.find((u) => u.id === userId);
  if (!user) return NextResponse.json({ error: 'Akun tidak ditemukan.' }, { status: 404 });
  if (user.emailVerified) {
    return NextResponse.json({ ok: true, message: 'Email Anda sudah terverifikasi.' });
  }

  const token = signEmailVerifyToken(user.id, user.email);
  const origin = process.env.NEXT_PUBLIC_APP_URL || new URL(req.url).origin;
  const verifyUrl = `${origin.replace(/\/$/, '')}/verify-email?token=${encodeURIComponent(token)}`;
  const res = await sendAccountVerificationEmail(user.email, user.name, verifyUrl);
  if (!res.sent) {
    return NextResponse.json({ error: res.error || 'Gagal mengirim email verifikasi.' }, { status: 502 });
  }
  return NextResponse.json({ ok: true, message: `Email verifikasi dikirim ke ${user.email}.` });
}
