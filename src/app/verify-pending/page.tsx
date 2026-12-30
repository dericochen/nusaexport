'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, CheckCircle2, LogOut, Mail, RefreshCw, Send } from 'lucide-react';
import CoffeeBeanLogo from '@/components/CoffeeBeanLogo';
import { LanguageToggle, useLang } from '@/components/LanguageProvider';
import { SpotlightTiltCard } from '@/components/MotionPrimitives';

function VerifyPendingInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { t } = useLang();
  const [email, setEmail] = useState(params.get('email') || '');
  const [sending, setSending] = useState(false);
  const [checking, setChecking] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/state', { cache: 'no-store' })
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        if (data.pendingEmail && !email) setEmail(data.pendingEmail);
        if (data.currentUser) {
          const role = data.currentUser.role;
          router.replace(role === 'buyer' || role === 'exporter' ? '/marketplace' : '/dashboard');
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [email, router]);

  async function handleResend() {
    setSending(true);
    setNotice(null);
    setError(null);
    try {
      const res = await fetch('/api/auth/send-verification', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t('Gagal mengirim ulang email.', 'Failed to resend email.'));
      setNotice(
        t(
          `Email verifikasi baru telah dikirim ke ${email || 'alamat email Anda'}. Cek folder Kotak Masuk atau Spam.`,
          `A new verification email has been sent to ${email || 'your email'}. Please check your Inbox or Spam folder.`
        )
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Gagal mengirim ulang email.', 'Failed to resend email.'));
    } finally {
      setSending(false);
    }
  }

  async function handleCheckStatus() {
    setChecking(true);
    setNotice(null);
    setError(null);
    try {
      const res = await fetch('/api/state', { cache: 'no-store' });
      const data = await res.json();
      if (data.currentUser) {
        const role = data.currentUser.role;
        router.replace(role === 'buyer' || role === 'exporter' ? '/marketplace' : '/dashboard');
        return;
      }
      setError(
        t(
          'Email Anda belum terkonfirmasi. Klik tombol "Konfirmasi Email" di dalam pesan email yang kami kirim terlebih dahulu.',
          'Your email is not confirmed yet. Please click the "Confirm Email" button inside the message we sent first.'
        )
      );
    } finally {
      setChecking(false);
    }
  }

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.replace('/login');
  }

  return (
    <div className="p-7 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-soft text-accent">
        <Mail className="h-7 w-7" />
      </div>
      <p className="mt-4 font-mono text-xs text-caramel">
        {t('Langkah terakhir sebelum masuk', 'Final step before entering')}
      </p>
      <h1 className="mt-1 text-xl font-semibold text-ink">
        {t('Cek Email untuk Konfirmasi Akun Anda', 'Check Your Email to Confirm Account')}
      </h1>
      <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
        {t(
          'Kami telah mengirimkan tautan konfirmasi ke alamat email Anda:',
          'We have sent a confirmation link to your email address:'
        )}
      </p>
      <p className="mt-2 inline-block rounded-lg border border-border bg-canvas px-3.5 py-1.5 font-mono text-xs font-semibold text-ink">
        {email || t('Alamat email pendaftaran Anda', 'Your registered email')}
      </p>

      <div className="mt-4 rounded-xl border border-border bg-canvas p-3.5 text-left text-xs leading-relaxed text-ink-secondary">
        <p className="font-medium text-ink">
          {t('Cara mengaktifkan akun:', 'How to activate your account:')}
        </p>
        <ol className="mt-1.5 list-decimal space-y-1 pl-4">
          <li>{t('Buka aplikasi email Anda (Gmail, Outlook, Yahoo, dll.).', 'Open your email inbox (Gmail, Outlook, Yahoo, etc.).')}</li>
          <li>{t('Cari email dari NusaExport (cek juga folder Spam/Promosi jika belum terlihat).', 'Find the message from NusaExport (check Spam/Promotions if not in Inbox).')}</li>
          <li>{t('Klik tautan konfirmasi di dalam email tersebut untuk langsung mengakses web.', 'Click the confirmation link inside the email to enter the app.')}</li>
        </ol>
      </div>

      {notice && (
        <div className="mt-4 rounded-lg border border-accent/30 bg-accent-soft px-3 py-2 text-xs text-accent">
          {notice}
        </div>
      )}
      {error && (
        <div className="mt-4 rounded-lg border border-[#e7cbc6] bg-[#f7ebe9] px-3 py-2 text-xs text-[#8a2f22]">
          {error}
        </div>
      )}

      <div className="mt-5 flex flex-col gap-2.5">
        <button
          type="button"
          onClick={handleCheckStatus}
          disabled={checking}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-accent-hover disabled:opacity-50"
        >
          {checking ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
          {checking
            ? t('Memeriksa status konfirmasi...', 'Checking status...')
            : t('Saya Sudah Konfirmasi Email — Masuk Sekarang', 'I Confirmed My Email — Enter Now')}
        </button>

        <button
          type="button"
          onClick={handleResend}
          disabled={sending}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-border bg-canvas px-4 py-2.5 text-xs font-medium text-ink transition-colors hover:border-caramel disabled:opacity-50"
        >
          <Send className="h-3.5 w-3.5 text-caramel" />
          {sending
            ? t('Mengirim ulang...', 'Resending...')
            : t('Kirim Ulang Email Verifikasi', 'Resend Verification Email')}
        </button>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-border pt-4 text-xs text-ink-secondary">
        <Link href="/marketplace" className="hover:text-ink hover:underline">
          {t('Lihat Katalog Kopi', 'Browse Coffee Catalog')}
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-1 text-[#8a2f22] hover:underline"
        >
          <LogOut className="h-3.5 w-3.5" /> {t('Keluar / Ganti Akun', 'Sign Out')}
        </button>
      </div>
    </div>
  );
}

export default function VerifyPendingPage() {
  const { t } = useLang();
  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-canvas">
      <header className="border-b border-[#1c1009] bg-roast text-[#ffffff]">
        <div className="mx-auto flex max-w-[1140px] items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2">
            <CoffeeBeanLogo className="h-8 w-8 shrink-0" />
            <span className="text-base font-semibold tracking-tight text-[#ffffff]">NusaExport</span>
          </Link>
          <div className="flex items-center gap-3">
            <LanguageToggle compact />
            <Link href="/" className="inline-flex items-center gap-1 text-xs text-[#f0c674] hover:text-white">
              <ArrowLeft className="h-3.5 w-3.5" /> {t('Beranda', 'Home')}
            </Link>
          </div>
        </div>
      </header>

      <div className="mx-auto my-auto w-full max-w-[490px] px-4 py-10 animate-fade-rise sm:px-6">
        <SpotlightTiltCard tilt={false} className="rounded-2xl border border-border bg-surface shadow-sm">
          <Suspense fallback={<div className="p-7 text-center text-sm text-ink-secondary">{t('Memuat...', 'Loading...')}</div>}>
            <VerifyPendingInner />
          </Suspense>
        </SpotlightTiltCard>
      </div>
    </div>
  );
}
