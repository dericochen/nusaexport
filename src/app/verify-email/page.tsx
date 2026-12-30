'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft, CheckCircle2, MailCheck, XCircle } from 'lucide-react';
import CoffeeBeanLogo from '@/components/CoffeeBeanLogo';
import { LanguageToggle, useLang } from '@/components/LanguageProvider';
import { SpotlightTiltCard } from '@/components/MotionPrimitives';

function VerifyEmailInner() {
  const params = useSearchParams();
  const { t } = useLang();
  const token = params.get('token') || '';
  const [status, setStatus] = useState<'loading' | 'ok' | 'err'>(token ? 'loading' : 'err');
  const [verifiedEmail, setVerifiedEmail] = useState<string | null>(null);
  const [verifiedRole, setVerifiedRole] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    fetch('/api/auth/verify-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Verification failed');
        if (!cancelled) {
          setStatus('ok');
          setVerifiedEmail(data.email || null);
          setVerifiedRole(data.role || null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setStatus('err');
          setApiError(err instanceof Error ? err.message : null);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  const message =
    status === 'ok'
      ? t(
          `Email ${verifiedEmail || ''} berhasil diverifikasi! Akun Anda kini aktif sepenuhnya.`,
          `Email ${verifiedEmail || ''} has been verified! Your account is now fully active.`
        )
      : status === 'loading'
      ? t('Memverifikasi alamat email Anda...', 'Verifying your email address...')
      : !token
      ? t('Tautan verifikasi tidak memuat token yang valid.', 'Verification link does not contain a valid token.')
      : apiError || t('Verifikasi email gagal.', 'Email verification failed.');

  return (
    <div className="p-7 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-accent-soft text-accent">
        {status === 'ok' ? (
          <CheckCircle2 className="h-6 w-6 text-accent" />
        ) : status === 'err' ? (
          <XCircle className="h-6 w-6 text-[#8a2f22]" />
        ) : (
          <MailCheck className="h-6 w-6 text-caramel" />
        )}
      </div>
      <h1 className="mt-4 text-xl font-semibold text-ink">
        {status === 'ok'
          ? t('Email Terverifikasi', 'Email Verified')
          : status === 'err'
          ? t('Verifikasi Gagal', 'Verification Failed')
          : t('Memverifikasi Email...', 'Verifying Email...')}
      </h1>
      <p className="mt-2 text-xs leading-relaxed text-ink-secondary">{message}</p>
      <div className="mt-6 flex items-center justify-center gap-3">
        <Link
          href={verifiedRole === 'buyer' || verifiedRole === 'exporter' ? '/marketplace' : '/dashboard'}
          className="rounded-lg bg-accent px-4 py-2 text-xs font-medium text-white hover:bg-accent-hover"
        >
          {verifiedRole === 'buyer' || verifiedRole === 'exporter'
            ? t('Mulai Belanja di Marketplace', 'Go to Coffee Marketplace')
            : t('Buka Dashboard Pesanan', 'Open Seller Dashboard')}
        </Link>
        <Link
          href="/login"
          className="rounded-lg border border-border bg-canvas px-4 py-2 text-xs font-medium text-ink hover:border-caramel"
        >
          {t('Halaman Masuk', 'Sign In Page')}
        </Link>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  const { t } = useLang();
  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="border-b border-[#1c1009] bg-roast text-[#ffffff]">
        <div className="mx-auto flex max-w-[1140px] items-center justify-between px-6 py-3.5">
          <Link href="/" className="flex items-center gap-2.5">
            <CoffeeBeanLogo className="h-8 w-8 shrink-0" />
            <span className="text-base font-semibold tracking-tight text-[#ffffff]">NusaExport</span>
          </Link>
          <div className="flex items-center gap-3">
            <LanguageToggle compact />
            <Link href="/" className="inline-flex items-center gap-1.5 text-xs text-[#f0c674] hover:text-white">
              <ArrowLeft className="h-3.5 w-3.5" /> {t('Beranda', 'Home')}
            </Link>
          </div>
        </div>
      </header>
      <div className="mx-auto my-auto w-full max-w-[440px] px-6 py-12 animate-fade-rise">
        <SpotlightTiltCard tilt={false} className="rounded-2xl border border-border bg-surface shadow-sm">
        <Suspense fallback={<div className="p-7 text-center text-sm text-ink-secondary">{t('Memuat...', 'Loading...')}</div>}>
          <VerifyEmailInner />
        </Suspense>
        </SpotlightTiltCard>
      </div>
    </div>
  );
}
