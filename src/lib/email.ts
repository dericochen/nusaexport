import type { AppLanguage } from './types';
import { escapeHtml } from './validation';

export interface EmailSendResult {
  sent: boolean;
  provider: 'resend' | 'unconfigured';
  error?: string;
}

export function isEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

async function dispatchResendEmail(params: {
  to: string;
  subject: string;
  text: string;
  html: string;
}): Promise<EmailSendResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;

  if (!apiKey || !from) {
    return {
      sent: false,
      provider: 'unconfigured',
      error: 'Email service (RESEND_API_KEY & EMAIL_FROM) is not configured on this server.',
    };
  }

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from, to: params.to, subject: params.subject, text: params.text, html: params.html }),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      return {
        sent: false,
        provider: 'resend',
        error: `Failed to send email (${res.status}): ${errText.slice(0, 140)}`,
      };
    }
    return { sent: true, provider: 'resend' };
  } catch (err) {
    return {
      sent: false,
      provider: 'resend',
      error: err instanceof Error ? err.message : 'Failed to connect to email provider',
    };
  }
}

export async function sendPasswordResetEmail(
  to: string,
  name: string,
  resetUrl: string,
  lang: AppLanguage = 'id'
): Promise<EmailSendResult> {
  const en = lang === 'en';
  const subject = en ? 'Password Reset Confirmation — NusaExport' : 'Konfirmasi Reset Password — NusaExport';
  const text = en
    ? [
        `Hello ${name},`,
        '',
        'We received a request to reset your NusaExport password.',
        'Click the confirmation link below (valid for 30 minutes):',
        resetUrl,
        '',
        'If you did not request a password reset, you can safely ignore this email.',
        '',
        'NusaExport Team',
      ].join('\n')
    : [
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
        <h2 style="font-size:20px; margin:8px 0 12px;">${en ? 'Password Reset Confirmation' : 'Konfirmasi Reset Password'}</h2>
        <p style="font-size:14px; line-height:1.5; color:#4A3A2E;">${
          en
            ? `Hello ${safeName}, we received a request to reset your password. Click below to choose a new password. This link expires in <strong>30 minutes</strong> and is single-use.`
            : `Halo ${safeName}, kami menerima permintaan reset password untuk akun Anda. Klik tombol di bawah untuk membuat password baru. Tautan ini hanya berlaku <strong>30 menit</strong> dan otomatis hangus setelah digunakan.`
        }</p>
        <div style="margin:24px 0;">
          <a href="${safeResetUrl}" style="display:inline-block; background:#1D5B3E; color:#ffffff; text-decoration:none; padding:11px 20px; border-radius:8px; font-size:14px; font-weight:600;">${
            en ? 'Confirm &amp; Set New Password' : 'Konfirmasi &amp; Buat Password Baru'
          }</a>
        </div>
        <p style="font-size:12px; color:#7A6857; word-break:break-all;">${en ? 'Or copy this link:' : 'Atau salin tautan ini:'} ${safeResetUrl}</p>
        <hr style="border:none; border-top:1px solid #E5DACB; margin:20px 0;" />
        <p style="font-size:11px; color:#7A6857; margin:0;">${en ? 'If you did not request this change, ignore this email.' : 'Jika Anda tidak meminta perubahan ini, abaikan email ini.'}</p>
      </div>
    </div>
  `;

  return dispatchResendEmail({ to, subject, text, html });
}

export async function sendAccountVerificationEmail(
  to: string,
  name: string,
  verifyUrl: string,
  lang: AppLanguage = 'id'
): Promise<EmailSendResult> {
  const en = lang === 'en';
  const subject = en ? 'Verify Your Email Address — NusaExport' : 'Verifikasi Email Akun Anda — NusaExport';
  const text = en
    ? [
        `Hello ${name},`,
        '',
        'Thank you for registering with NusaExport.',
        'Please verify your email address using the link below (valid for 24 hours):',
        verifyUrl,
        '',
        'If you did not create this account, ignore this email.',
        '',
        'NusaExport Team',
      ].join('\n')
    : [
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
        <h2 style="font-size:20px; margin:8px 0 12px;">${en ? 'Verify Your Email Address' : 'Verifikasi Alamat Email'}</h2>
        <p style="font-size:14px; line-height:1.5; color:#4A3A2E;">${
          en
            ? `Hello ${safeName}, click the button below to verify your NusaExport account email. This link is valid for <strong>24 hours</strong>.`
            : `Halo ${safeName}, klik tombol di bawah untuk mengonfirmasi alamat email akun NusaExport Anda. Tautan berlaku <strong>24 jam</strong>.`
        }</p>
        <div style="margin:24px 0;">
          <a href="${safeVerifyUrl}" style="display:inline-block; background:#1D5B3E; color:#ffffff; text-decoration:none; padding:11px 20px; border-radius:8px; font-size:14px; font-weight:600;">${
            en ? 'Verify My Email' : 'Verifikasi Email Saya'
          }</a>
        </div>
        <p style="font-size:12px; color:#7A6857; word-break:break-all;">${en ? 'Or copy this link:' : 'Atau salin tautan ini:'} ${safeVerifyUrl}</p>
        <hr style="border:none; border-top:1px solid #E5DACB; margin:20px 0;" />
        <p style="font-size:11px; color:#7A6857; margin:0;">${en ? 'If you did not create this account, ignore this email.' : 'Jika Anda tidak membuat akun ini, abaikan email ini.'}</p>
      </div>
    </div>
  `;

  return dispatchResendEmail({ to, subject, text, html });
}

/**
 * Sends bilingual transactional order/payment/shipment notifications (non-blocking best effort).
 */
export async function sendOrderEventEmail(params: {
  to: string;
  recipientName: string;
  lang?: AppLanguage;
  subjectId: string;
  subjectEn: string;
  headingId: string;
  headingEn: string;
  bodyId: string;
  bodyEn: string;
  ctaUrl?: string;
}): Promise<EmailSendResult> {
  if (!params.to || !params.to.includes('@') || params.to.endsWith('.local')) {
    return { sent: false, provider: 'unconfigured' };
  }
  const en = params.lang === 'en';
  const subject = en ? `${params.subjectEn} — NusaExport` : `${params.subjectId} — NusaExport`;
  const heading = en ? params.headingEn : params.headingId;
  const bodyText = en ? params.bodyEn : params.bodyId;
  const cta = params.ctaUrl || 'https://nusaexport.vercel.app/dashboard';

  const html = `
    <div style="font-family: 'Plus Jakarta Sans', Arial, sans-serif; background:#F7F1E8; padding:24px; color:#1F1610;">
      <div style="max-width:540px; margin:0 auto; background:#FFFDF9; border:1px solid #E5DACB; border-radius:12px; padding:28px;">
        <p style="font-size:12px; color:#C87D32; font-weight:700; margin:0;">NUSAEXPORT · TRADE UPDATE</p>
        <h2 style="font-size:19px; margin:8px 0 12px;">${escapeHtml(heading)}</h2>
        <p style="font-size:14px; line-height:1.6; color:#4A3A2E;">${en ? 'Hello' : 'Halo'} ${escapeHtml(params.recipientName)},<br/><br/>${escapeHtml(bodyText)}</p>
        <div style="margin:22px 0;">
          <a href="${escapeHtml(cta)}" style="display:inline-block; background:#3F210E; color:#F8EAD3; text-decoration:none; padding:11px 20px; border-radius:8px; font-size:14px; font-weight:600;">${
            en ? 'Open NusaExport Dashboard' : 'Buka Dashboard NusaExport'
          }</a>
        </div>
        <p style="font-size:11px; color:#7A6857; margin:0;">NusaExport — Direct Indonesian Coffee Export Marketplace</p>
      </div>
    </div>
  `;

  return dispatchResendEmail({
    to: params.to,
    subject,
    text: `${heading}\n\n${bodyText}\n\n${cta}`,
    html,
  });
}
