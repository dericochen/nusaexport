'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, Coffee } from 'lucide-react';
import CoffeeBeanLogo from '@/components/CoffeeBeanLogo';
import { MagneticWrap, SpotlightTiltCard } from '@/components/MotionPrimitives';

export default function LoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
      if (!res.ok) throw new Error(data.error || 'Username/email atau password tidak sesuai');
      router.push('/dashboard');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login gagal');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="border-b border-[#1c1009] bg-roast text-[#ffffff]">
        <div className="mx-auto flex max-w-[1140px] items-center justify-between px-6 py-3.5">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="mom-pill flex h-8 w-8 items-center justify-center rounded-lg bg-[#f0c674] p-0.5">
              <CoffeeBeanLogo className="h-6 w-6" />
            </div>
            <span className="text-base font-semibold tracking-tight text-[#ffffff]">NusaExport</span>
          </Link>
          <div className="flex items-center gap-4">
            <Link href="/marketplace" className="text-xs text-crema hover:text-white">
              Katalog Marketplace
            </Link>
            <Link href="/" className="inline-flex items-center gap-1.5 text-xs text-[#f0c674] hover:text-white">
              <ArrowLeft className="h-3.5 w-3.5" /> Beranda
            </Link>
          </div>
        </div>
      </header>

      <div className="mx-auto my-auto w-full max-w-[430px] px-6 py-12 animate-fade-rise">
        <SpotlightTiltCard tilt={false} className="rounded-2xl border border-border bg-surface shadow-sm hover:border-caramel/60">
        <div className="p-7">
          <p className="font-mono text-xs text-caramel">Akses ruang kerja</p>
          <h1 className="mt-1 text-xl font-semibold text-ink">Masuk ke NusaExport</h1>
          <p className="mt-1.5 text-xs text-ink-secondary">
            Gunakan akun Pembeli Global, Petani / Koperasi, Pengekspor, atau Admin.
          </p>

          {error && (
            <div className="mt-4 rounded-lg border border-[#e7cbc6] bg-[#f7ebe9] px-3 py-2 text-xs text-[#8a2f22]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label className="mb-1 block text-xs text-ink-secondary">Username atau Email</label>
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="username atau nama@perusahaan.com"
                className="w-full rounded-lg border border-border bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-caramel focus:outline-none"
              />
            </div>
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs text-ink-secondary">Password</label>
                <Link href="/forgot-password" className="text-xs font-medium text-accent hover:underline">
                  Lupa password?
                </Link>
              </div>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan password"
                className="w-full rounded-lg border border-border bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-caramel focus:outline-none"
              />
            </div>
            <MagneticWrap className="w-full" strength={0.14}>
              <button
                type="submit"
                disabled={busy}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-white transition-all hover:bg-accent-hover hover:shadow-md disabled:opacity-50"
              >
                <span>{busy ? 'Memeriksa...' : 'Masuk'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </MagneticWrap>
          </form>

          <p className="mt-5 border-t border-border pt-4 text-center text-xs text-ink-secondary">
            Belum punya akun?{' '}
            <Link href="/register" className="font-medium text-accent hover:underline">
              Daftar sekarang
            </Link>
          </p>
        </div>
        </SpotlightTiltCard>
      </div>
    </div>
  );
}
