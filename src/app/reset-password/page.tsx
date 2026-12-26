'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, ArrowRight, Coffee, KeyRound } from 'lucide-react';
import CoffeeBeanLogo from '@/components/CoffeeBeanLogo';
import { MagneticWrap, SpotlightTiltCard } from '@/components/MotionPrimitives';

function ResetPasswordInner() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get('token') || '';

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token) {
      setError('Tautan konfirmasi email tidak valid atau tidak memuat token.');
      return;
    }
    if (password !== confirm) {
      setError('Konfirmasi password tidak cocok.');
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
      if (!res.ok) throw new Error(data.error || 'Gagal memperbarui password.');
      setDone(data.message || 'Password berhasil diperbarui.');
      setTimeout(() => router.push('/login'), 1800);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="p-7">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft text-accent">
        <KeyRound className="h-5 w-5" />
      </div>
      <p className="mt-4 font-mono text-xs text-caramel">Konfirmasi email terverifikasi</p>
      <h1 className="mt-1 text-xl font-semibold text-ink">Buat Password Baru</h1>
      <p className="mt-1.5 text-xs text-ink-secondary">
        Masukkan password baru untuk akun NusaExport Anda (minimal 6 karakter).
      </p>

      {!token && (
        <div className="mt-4 rounded-lg border border-[#e6d5b8] bg-[#f5efe4] px-3 py-2.5 text-xs text-[#7a5216]">
          Token konfirmasi tidak ditemukan di URL. Buka tautan langsung dari email reset password Anda.
        </div>
      )}

      {error && (
        <div className="mt-4 rounded-lg border border-[#e7cbc6] bg-[#f7ebe9] px-3 py-2.5 text-xs text-[#8a2f22]">
          {error}
        </div>
      )}

      {done && (
        <div className="mt-4 rounded-lg border border-accent/25 bg-accent-soft px-3 py-2.5 text-xs text-accent">
          {done} Mengalihkan ke halaman masuk...
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div>
          <label className="mb-1 block text-xs text-ink-secondary">Password baru</label>
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimal 6 karakter"
            className="w-full rounded-lg border border-border bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-caramel focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-ink-secondary">Ulangi password baru</label>
          <input
            type="password"
            required
            minLength={6}
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="Ketik ulang password baru"
            className="w-full rounded-lg border border-border bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-caramel focus:outline-none"
          />
        </div>
        <MagneticWrap className="w-full" strength={0.14}>
          <button
            type="submit"
            disabled={busy || !token || Boolean(done)}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-white transition-all hover:bg-accent-hover hover:shadow-md disabled:opacity-50"
          >
            <span>{busy ? 'Menyimpan...' : 'Simpan Password Baru'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </MagneticWrap>
      </form>
    </div>
  );
}

export default function ResetPasswordPage() {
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
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs text-[#f0c674] hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Masuk
          </Link>
        </div>
      </header>
      <div className="mx-auto my-auto w-full max-w-[440px] px-6 py-12 animate-fade-rise">
        <SpotlightTiltCard tilt={false} className="rounded-2xl border border-border bg-surface shadow-sm hover:border-caramel/60">
        <Suspense fallback={<div className="p-7 text-center text-sm text-ink-secondary">Memuat...</div>}>
          <ResetPasswordInner />
        </Suspense>
        </SpotlightTiltCard>
      </div>
    </div>
  );
}
