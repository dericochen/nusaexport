import { NextResponse } from 'next/server';
import { signPasswordResetToken } from '@/lib/auth';
import { isEmailConfigured, sendPasswordResetEmail } from '@/lib/email';
import { getDatabase } from '@/lib/store';
import { checkRateLimit, getClientIp } from '@/lib/validation';

export async function POST(req: Request) {
  const rl = checkRateLimit('auth_forgot', getClientIp(req), 5, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Terlalu banyak permintaan reset password. Coba lagi sebentar.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
    );
  }
  const body = (await req.json().catch(() => ({}))) as { email?: string };
  const email = String(body.email || '').trim().toLowerCase();

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: 'Masukkan alamat email yang valid.' }, { status: 400 });
  }

  if (!isEmailConfigured()) {
    return NextResponse.json(
      {
        error:
          'Layanan konfirmasi email belum diaktifkan di server. Hubungi administrator untuk menambahkan RESEND_API_KEY & EMAIL_FROM.',
        emailConfigured: false,
      },
      { status: 503 }
    );
  }

  const db = await getDatabase();
  const user = db.users.find((u) => u.email.toLowerCase() === email);

  // Never leak whether an email is registered
  if (!user) {
    return NextResponse.json({
      ok: true,
      message: 'Jika email terdaftar, tautan konfirmasi reset password telah dikirim (berlaku 30 menit).',
    });
  }

  const token = signPasswordResetToken(user.id, user.passwordHash);
  const origin = process.env.NEXT_PUBLIC_APP_URL || new URL(req.url).origin;
  const resetUrl = `${origin.replace(/\/$/, '')}/reset-password?token=${encodeURIComponent(token)}`;

  const result = await sendPasswordResetEmail(user.email, user.name, resetUrl, user.preferredLang);
  if (!result.sent) {
    return NextResponse.json(
      { error: result.error || 'Gagal mengirim email konfirmasi.' },
      { status: 502 }
    );
  }

  return NextResponse.json({
    ok: true,
    message: 'Jika email terdaftar, tautan konfirmasi reset password telah dikirim (berlaku 30 menit).',
  });
}
