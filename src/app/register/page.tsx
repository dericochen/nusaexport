'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, ArrowRight, Layers } from 'lucide-react';
import type { Role } from '@/lib/types';

function RegisterFormInner() {
  const router = useRouter();
  const params = useSearchParams();
  const initialRole = params.get('role');
  const defaultRole: Role =
    initialRole === 'farmer' ||
    initialRole === 'supplier' ||
    initialRole === 'exporter' ||
    initialRole === 'buyer'
      ? initialRole
      : 'buyer';

  const [form, setForm] = useState({
    role: defaultRole,
    name: '',
    organization: '',
    region: '',
    email: '',
    password: '',
    bio: '',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Registrasi gagal');
      router.push('/dashboard');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registrasi gagal');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-2xl border border-border bg-surface p-7">
      <h1 className="text-xl font-semibold text-ink">Daftar akun NusaExport</h1>
      <p className="mt-1.5 text-xs text-ink-secondary">
        Pilih peran usaha Anda di rantai pasok kopi untuk mulai terhubung dan bertransaksi.
      </p>

      {error && (
        <div className="mt-4 rounded-lg border border-[#e7cbc6] bg-[#f7ebe9] px-3 py-2 text-xs text-[#8a2f22]">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
        <div>
          <label className="mb-1 block text-xs text-ink-secondary">Peran di rantai pasok</label>
          <select
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value as Exclude<Role, 'admin'> })}
            className="w-full rounded-lg border border-border bg-canvas px-3 py-2.5 text-sm focus:border-accent focus:outline-none"
          >
            <option value="buyer">Pembeli Global / Importir (Beli langsung & borongan)</option>
            <option value="farmer">Petani (Pemilik kebun & lot panen)</option>
            <option value="supplier">Supplier / Pengelola (Mill & koperasi)</option>
            <option value="exporter">Pengekspor (Perusahaan ekspor & trading)</option>
          </select>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs text-ink-secondary">Nama lengkap</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Contoh: Rahmat Hidayat"
              className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm focus:border-accent focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-ink-secondary">Nama kebun / usaha</label>
            <input
              required
              value={form.organization}
              onChange={(e) => setForm({ ...form, organization: e.target.value })}
              placeholder="Contoh: Kebun Gayo Lestari"
              className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm focus:border-accent focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-ink-secondary">Wilayah</label>
            <input
              required
              value={form.region}
              onChange={(e) => setForm({ ...form, region: e.target.value })}
              placeholder="Contoh: Aceh Tengah, Gayo"
              className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm focus:border-accent focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-ink-secondary">Email</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="nama@usaha.id"
              className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm focus:border-accent focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs text-ink-secondary">Password</label>
          <input
            type="password"
            required
            minLength={6}
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            placeholder="Minimal 6 karakter"
            className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm focus:border-accent focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs text-ink-secondary">Profil singkat usaha (opsional)</label>
          <textarea
            rows={2}
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
            placeholder="Kapasitas panen, metode proses, atau negara tujuan ekspor"
            className="w-full resize-none rounded-lg border border-border bg-canvas px-3 py-2 text-sm focus:border-accent focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={busy}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-50"
        >
          <span>{busy ? 'Mendaftarkan...' : 'Buat akun'}</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </form>

      <p className="mt-5 border-t border-border pt-4 text-center text-xs text-ink-secondary">
        Sudah memiliki akun?{' '}
        <Link href="/login" className="font-medium text-accent hover:underline">
          Masuk di sini
        </Link>
      </p>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas px-6 py-8">
      <div className="mx-auto flex w-full max-w-[1040px] items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-white">
            <Layers className="h-4 w-4" strokeWidth={1.75} />
          </div>
          <span className="text-base font-semibold tracking-tight text-ink">NusaExport</span>
        </Link>
        <Link href="/" className="inline-flex items-center gap-1.5 text-xs text-ink-secondary hover:text-ink">
          <ArrowLeft className="h-3.5 w-3.5" /> Kembali ke beranda
        </Link>
      </div>

      <div className="mx-auto my-auto w-full max-w-[520px] py-10">
        <Suspense fallback={<div className="text-center text-sm text-ink-secondary">Memuat formulir...</div>}>
          <RegisterFormInner />
        </Suspense>
      </div>
    </div>
  );
}
