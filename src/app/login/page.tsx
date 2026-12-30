'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import CoffeeBeanLogo from '@/components/CoffeeBeanLogo';
import { LanguageToggle, useLang } from '@/components/LanguageProvider';
import PasswordInput from '@/components/PasswordInput';
import { MagneticWrap, SpotlightTiltCard } from '@/components/MotionPrimitives';

export default function LoginPage() {
  const router = useRouter();
  const { t } = useLang();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    let cancelled = false;
    const qs = new URLSearchParams(window.location.search);
    if (qs.get('suspended') === '1') {
      queueMicrotask(() => {
        if (!cancelled) {
          setError(
            t(
              'Sesi berakhir: Akun Anda sedang dinonaktifkan oleh Admin NusaExport.',
              'Session ended: Your account has been suspended by a NusaExport Admin.'
            )
          );
        }
      });
    }
    return () => {
      cancelled = true;
    };
  }, [t]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password }),
      });
      const data = await res.json();
      if (res.status === 403 && data.code === 'EMAIL_NOT_VERIFIED') {
        router.push(`/verify-pending?email=${encodeURIComponent(data.email || identifier)}`);
        return;
      }
      if (!res.ok) throw new Error(data.error || t('Username/email atau password tidak sesuai', 'Invalid username/email or password'));
      const role = data.user?.role;
      // Buyers land directly on the coffee marketplace; Sellers & Admin land directly on their dashboard (incoming orders / panel)
      if (role === 'buyer' || role === 'exporter') {
        router.push('/marketplace');
      } else {
        router.push('/dashboard');
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Login gagal', 'Sign in failed'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-canvas">
      <header className="border-b border-[#1c1009] bg-roast text-[#ffffff]">
        <div className="mx-auto flex max-w-[1140px] items-center justify-between px-6 py-3.5">
          <Link href="/" className="flex items-center gap-2.5">
            <CoffeeBeanLogo className="h-8 w-8 shrink-0" />
            <span className="text-base font-semibold tracking-tight text-[#ffffff]">NusaExport</span>
          </Link>
          <div className="flex items-center gap-2 sm:gap-4">
            <LanguageToggle compact />
            <Link href="/marketplace" className="hidden text-xs text-crema hover:text-white sm:inline">
              {t('Katalog Marketplace', 'Marketplace')}
            </Link>
            <Link href="/" className="inline-flex items-center gap-1 text-xs text-[#f0c674] hover:text-white">
              <ArrowLeft className="h-3.5 w-3.5" /> {t('Beranda', 'Home')}
            </Link>
          </div>
        </div>
      </header>

      <div className="mx-auto my-auto w-full max-w-[430px] px-6 py-12 animate-fade-rise">
        <SpotlightTiltCard tilt={false} className="rounded-2xl border border-border bg-surface shadow-sm hover:border-caramel/60">
        <div className="p-7">
          <p className="font-mono text-xs text-caramel">{t('Akses ruang kerja', 'Workspace access')}</p>
          <h1 className="mt-1 text-xl font-semibold text-ink">{t('Masuk ke NusaExport', 'Sign in to NusaExport')}</h1>
          <p className="mt-1.5 text-xs text-ink-secondary">
            {t('Gunakan akun Buyer (Pembeli), Seller (Penjual / Petani), atau Admin.', 'Use your Buyer, Seller, or Admin account.')}
          </p>

          {error && (
            <div className="mt-4 rounded-lg border border-[#e7cbc6] bg-[#f7ebe9] px-3 py-2 text-xs text-[#8a2f22]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label className="mb-1 block text-xs text-ink-secondary">{t('Username atau Email', 'Username or Email')}</label>
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder={t('username atau nama@perusahaan.com', 'username or name@company.com')}
                className="w-full rounded-lg border border-border bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-caramel focus:outline-none"
              />
            </div>
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs text-ink-secondary">Password</label>
                <Link href="/forgot-password" className="text-xs font-medium text-accent hover:underline">
                  {t('Lupa password?', 'Forgot password?')}
                </Link>
              </div>
              <PasswordInput
                required
                value={password}
                onChange={setPassword}
                placeholder={t('Masukkan password', 'Enter password')}
              />
            </div>
            <MagneticWrap className="w-full" strength={0.14}>
              <button
                type="submit"
                disabled={busy}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-white transition-all hover:bg-accent-hover hover:shadow-md disabled:opacity-50"
              >
                <span>{busy ? t('Memeriksa...', 'Signing in...') : t('Masuk', 'Sign In')}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </MagneticWrap>
          </form>

          <p className="mt-5 border-t border-border pt-4 text-center text-xs text-ink-secondary">
            {t('Belum punya akun?', "Don't have an account?")}{' '}
            <Link href="/register" className="font-medium text-accent hover:underline">
              {t('Daftar sekarang', 'Sign up now')}
            </Link>
          </p>
        </div>
        </SpotlightTiltCard>
      </div>
    </div>
  );
}
