'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Coffee, Mail, Send } from 'lucide-react';
import CoffeeBeanLogo from '@/components/CoffeeBeanLogo';
import { MagneticWrap, SpotlightTiltCard } from '@/components/MotionPrimitives';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memproses permintaan reset password.');
      setMessage(
        data.message ||
          'Jika email terdaftar, tautan konfirmasi reset password telah dikirim ke kotak masuk Anda.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan.');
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
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs text-[#f0c674] hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Kembali ke Masuk
          </Link>
        </div>
      </header>

      <div className="mx-auto my-auto w-full max-w-[440px] px-6 py-12 animate-fade-rise">
        <SpotlightTiltCard tilt={false} className="rounded-2xl border border-border bg-surface shadow-sm hover:border-caramel/60">
        <div className="p-7">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft text-accent">
            <Mail className="h-5 w-5" />
          </div>
          <p className="mt-4 font-mono text-xs text-caramel">Pemulihan akun</p>
          <h1 className="mt-1 text-xl font-semibold text-ink">Lupa Password</h1>
          <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
            Masukkan email yang terdaftar. Kami akan mengirim tautan konfirmasi ke email Anda sebelum Anda dapat membuat password baru (berlaku 30 menit).
          </p>

          {error && (
            <div className="mt-4 rounded-lg border border-[#e7cbc6] bg-[#f7ebe9] px-3 py-2.5 text-xs text-[#8a2f22]">
              {error}
            </div>
          )}

          {message && (
            <div className="mt-4 rounded-lg border border-accent/25 bg-accent-soft px-3 py-2.5 text-xs text-accent">
              {message}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label className="mb-1 block text-xs text-ink-secondary">Email terdaftar</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@perusahaan.com"
                className="w-full rounded-lg border border-border bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-caramel focus:outline-none"
              />
            </div>

            <MagneticWrap className="w-full" strength={0.14}>
              <button
                type="submit"
                disabled={busy}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-white transition-all hover:bg-accent-hover hover:shadow-md disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
                <span>{busy ? 'Mengirim konfirmasi...' : 'Kirim Konfirmasi ke Email'}</span>
              </button>
            </MagneticWrap>
          </form>

          <p className="mt-5 border-t border-border pt-4 text-center text-xs text-ink-secondary">
            Sudah ingat password?{' '}
            <Link href="/login" className="font-medium text-accent hover:underline">
              Masuk di sini
            </Link>
          </p>
        </div>
        </SpotlightTiltCard>
      </div>
    </div>
  );
}
