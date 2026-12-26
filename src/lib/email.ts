import { escapeHtml } from './validation';

export interface EmailSendResult {
  sent: boolean;
  provider: 'resend' | 'unconfigured';
  error?: string;
}

export function isEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

export async function sendPasswordResetEmail(
  to: string,
  name: string,
  resetUrl: string
): Promise<EmailSendResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;

  if (!apiKey || !from) {
    return {
      sent: false,
      provider: 'unconfigured',
      error: 'Layanan email (RESEND_API_KEY & EMAIL_FROM) belum dikonfigurasi pada server.',
    };
  }

  const subject = 'Konfirmasi Reset Password — NusaExport';
  const text = [
    `Halo ${name},`,
    '',
    'Kami menerima permintaan untuk mengatur ulang password akun NusaExport Anda.',
    'Silakan klik tautan konfirmasi berikut (berlaku 30 menit):',
    resetUrl,
    '',
    'Jika Anda tidak meminta reset password, abaikan email ini.',
    '',
    'Tim NusaExport',
  ].join('\n');

  const safeName = escapeHtml(name);
  const safeResetUrl = escapeHtml(resetUrl);
  const html = `
    <div style="font-family: 'Plus Jakarta Sans', Arial, sans-serif; background:#F7F1E8; padding:24px; color:#1F1610;">
      <div style="max-width:520px; margin:0 auto; background:#FFFDF9; border:1px solid #E5DACB; border-radius:12px; padding:28px;">
        <p style="font-size:12px; color:#C87D32; font-weight:600; margin:0;">NUSAEXPORT</p>
        <h2 style="font-size:20px; margin:8px 0 12px;">Konfirmasi Reset Password</h2>
        <p style="font-size:14px; line-height:1.5; color:#4A3A2E;">Halo ${safeName}, kami menerima permintaan reset password untuk akun Anda. Klik tombol di bawah untuk membuat password baru. Tautan ini hanya berlaku <strong>30 menit</strong> dan otomatis hangus setelah digunakan.</p>
        <div style="margin:24px 0;">
          <a href="${safeResetUrl}" style="display:inline-block; background:#1D5B3E; color:#ffffff; text-decoration:none; padding:11px 20px; border-radius:8px; font-size:14px; font-weight:600;">Konfirmasi &amp; Buat Password Baru</a>
        </div>
        <p style="font-size:12px; color:#7A6857; word-break:break-all;">Atau salin tautan ini: ${safeResetUrl}</p>
        <hr style="border:none; border-top:1px solid #E5DACB; margin:20px 0;" />
        <p style="font-size:11px; color:#7A6857; margin:0;">Jika Anda tidak meminta perubahan ini, abaikan email ini.</p>
      </div>
    </div>
  `;

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from, to, subject, text, html }),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      return {
        sent: false,
        provider: 'resend',
        error: `Gagal mengirim email (${res.status}): ${errText.slice(0, 140)}`,
      };
    }
    return { sent: true, provider: 'resend' };
  } catch (err) {
    return {
      sent: false,
      provider: 'resend',
      error: err instanceof Error ? err.message : 'Gagal terhubung ke penyedia email',
    };
  }
}

export async function sendAccountVerificationEmail(
  to: string,
  name: string,
  verifyUrl: string
): Promise<EmailSendResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;

  if (!apiKey || !from) {
    return {
      sent: false,
      provider: 'unconfigured',
      error: 'Layanan email (RESEND_API_KEY & EMAIL_FROM) belum dikonfigurasi pada server.',
    };
  }

  const subject = 'Verifikasi Email Akun Anda — NusaExport';
  const text = [
    `Halo ${name},`,
    '',
    'Terima kasih telah mendaftar di NusaExport.',
    'Silakan klik tautan berikut untuk memverifikasi alamat email Anda (berlaku 24 jam):',
    verifyUrl,
    '',
    'Jika Anda tidak merasa mendaftar, abaikan email ini.',
    '',
    'Tim NusaExport',
  ].join('\n');

  const safeName = escapeHtml(name);
  const safeVerifyUrl = escapeHtml(verifyUrl);
  const html = `
    <div style="font-family: 'Plus Jakarta Sans', Arial, sans-serif; background:#F7F1E8; padding:24px; color:#1F1610;">
      <div style="max-width:520px; margin:0 auto; background:#FFFDF9; border:1px solid #E5DACB; border-radius:12px; padding:28px;">
        <p style="font-size:12px; color:#C87D32; font-weight:600; margin:0;">NUSAEXPORT</p>
        <h2 style="font-size:20px; margin:8px 0 12px;">Verifikasi Alamat Email</h2>
        <p style="font-size:14px; line-height:1.5; color:#4A3A2E;">Halo ${safeName}, klik tombol di bawah untuk mengonfirmasi alamat email akun NusaExport Anda. Tautan berlaku <strong>24 jam</strong>.</p>
        <div style="margin:24px 0;">
          <a href="${safeVerifyUrl}" style="display:inline-block; background:#1D5B3E; color:#ffffff; text-decoration:none; padding:11px 20px; border-radius:8px; font-size:14px; font-weight:600;">Verifikasi Email Saya</a>
        </div>
        <p style="font-size:12px; color:#7A6857; word-break:break-all;">Atau salin tautan ini: ${safeVerifyUrl}</p>
        <hr style="border:none; border-top:1px solid #E5DACB; margin:20px 0;" />
        <p style="font-size:11px; color:#7A6857; margin:0;">Jika Anda tidak membuat akun ini, abaikan email ini.</p>
      </div>
    </div>
  `;

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from, to, subject, text, html }),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      return {
        sent: false,
        provider: 'resend',
        error: `Gagal mengirim email (${res.status}): ${errText.slice(0, 140)}`,
      };
    }
    return { sent: true, provider: 'resend' };
  } catch (err) {
    return {
      sent: false,
      provider: 'resend',
      error: err instanceof Error ? err.message : 'Gagal terhubung ke penyedia email',
    };
  }
}
