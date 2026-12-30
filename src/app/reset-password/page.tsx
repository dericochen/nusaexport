'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, ArrowRight, KeyRound } from 'lucide-react';
import CoffeeBeanLogo from '@/components/CoffeeBeanLogo';
import { LanguageToggle, useLang } from '@/components/LanguageProvider';
import PasswordInput from '@/components/PasswordInput';
import { MagneticWrap, SpotlightTiltCard } from '@/components/MotionPrimitives';

function ResetPasswordInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { t } = useLang();
  const token = params.get('token') || '';

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token) {
      setError(t('Tautan konfirmasi email tidak valid atau tidak memuat token.', 'Invalid confirmation link or missing token.'));
      return;
    }
    if (password !== confirm) {
      setError(t('Konfirmasi password tidak cocok.', 'Password confirmation does not match.'));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword: password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t('Gagal memperbarui password.', 'Failed to update password.'));
      setDone(data.message || t('Password berhasil diperbarui.', 'Password updated successfully.'));
      setTimeout(() => router.push('/login'), 1800);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Terjadi kesalahan.', 'An error occurred.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="p-7">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft text-accent">
        <KeyRound className="h-5 w-5" />
      </div>
      <p className="mt-4 font-mono text-xs text-caramel">{t('Konfirmasi email terverifikasi', 'Email confirmation verified')}</p>
      <h1 className="mt-1 text-xl font-semibold text-ink">{t('Buat Password Baru', 'Create New Password')}</h1>
      <p className="mt-1.5 text-xs text-ink-secondary">
        {t('Masukkan password baru untuk akun NusaExport Anda (minimal 6 karakter).', 'Enter a new password for your NusaExport account (minimum 6 characters).')}
      </p>

      {!token && (
        <div className="mt-4 rounded-lg border border-[#e6d5b8] bg-[#f5efe4] px-3 py-2.5 text-xs text-[#7a5216]">
          {t(
            'Token konfirmasi tidak ditemukan di URL. Buka tautan langsung dari email reset password Anda.',
            'Confirmation token missing from URL. Open the link directly from your password reset email.'
          )}
        </div>
      )}

      {error && (
        <div className="mt-4 rounded-lg border border-[#e7cbc6] bg-[#f7ebe9] px-3 py-2.5 text-xs text-[#8a2f22]">
          {error}
        </div>
      )}

      {done && (
        <div className="mt-4 rounded-lg border border-accent/25 bg-accent-soft px-3 py-2.5 text-xs text-accent">
          {done} {t('Mengalihkan ke halaman masuk...', 'Redirecting to sign in...')}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div>
          <label className="mb-1 block text-xs text-ink-secondary">{t('Password baru', 'New password')}</label>
          <PasswordInput
            required
            minLength={6}
            value={password}
            onChange={setPassword}
            placeholder={t('Minimal 6 karakter', 'Minimum 6 characters')}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-ink-secondary">{t('Ulangi password baru', 'Confirm new password')}</label>
          <PasswordInput
            required
            minLength={6}
            value={confirm}
            onChange={setConfirm}
            placeholder={t('Ketik ulang password baru', 'Re-enter new password')}
          />
        </div>
        <MagneticWrap className="w-full" strength={0.14}>
          <button
            type="submit"
            disabled={busy || !token || Boolean(done)}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-white transition-all hover:bg-accent-hover hover:shadow-md disabled:opacity-50"
          >
            <span>{busy ? t('Menyimpan...', 'Saving...') : t('Simpan Password Baru', 'Save New Password')}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </MagneticWrap>
      </form>
    </div>
  );
}

export default function ResetPasswordPage() {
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
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 text-xs text-[#f0c674] hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> {t('Masuk', 'Sign In')}
            </Link>
          </div>
        </div>
      </header>
      <div className="mx-auto my-auto w-full max-w-[440px] px-6 py-12 animate-fade-rise">
        <SpotlightTiltCard tilt={false} className="rounded-2xl border border-border bg-surface shadow-sm hover:border-caramel/60">
        <Suspense fallback={<div className="p-7 text-center text-sm text-ink-secondary">{t('Memuat...', 'Loading...')}</div>}>
          <ResetPasswordInner />
        </Suspense>
        </SpotlightTiltCard>
      </div>
    </div>
  );
}
