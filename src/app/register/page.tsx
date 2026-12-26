'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, ArrowRight, Coffee } from 'lucide-react';
import CoffeeBeanLogo from '@/components/CoffeeBeanLogo';
import PasswordInput from '@/components/PasswordInput';
import { MagneticWrap, SpotlightTiltCard } from '@/components/MotionPrimitives';
import type { Role } from '@/lib/types';

type RegisterRole = Exclude<Role, 'admin'>;

const ROLE_FIELDS: Record<
  RegisterRole,
  {
    subtitle: string;
    orgLabel: string;
    orgPlaceholder: string;
    orgRequired: boolean;
    regionLabel: string;
    regionPlaceholder: string;
    bioLabel: string;
    bioPlaceholder: string;
  }
> = {
  buyer: {
    subtitle: 'Belanja kopi Indonesia langsung (eceran maupun borongan) dengan pengiriman & tarif diatur agen.',
    orgLabel: 'Nama perusahaan / roastery (opsional)',
    orgPlaceholder: 'Contoh: Nordic Bean Roastery GmbH (kosongkan jika perorangan)',
    orgRequired: false,
    regionLabel: 'Negara & kota tujuan',
    regionPlaceholder: 'Contoh: Hamburg, Germany atau Singapore',
    bioLabel: 'Deskripsi kebutuhan pembelian (opsional)',
    bioPlaceholder: 'Contoh: Mencari Arabika single origin rutin 500 kg/bulan',
  },
  farmer: {
    subtitle: 'Catat lot panen GPS/EUDR, rilis batch siap ekspor (MOQ & diskon grosir), dan jual langsung ke pembeli atau pengekspor.',
    orgLabel: 'Nama kebun / koperasi / mill',
    orgPlaceholder: 'Contoh: Koperasi Kopi Gayo Mandiri',
    orgRequired: true,
    regionLabel: 'Wilayah kebun / koperasi',
    regionPlaceholder: 'Contoh: Aceh Tengah, Gayo',
    bioLabel: 'Deskripsi kebun, proses, & kapasitas',
    bioPlaceholder: 'Contoh: Arabika petik merah ketinggian 1.450 mdpl, Washed & Wet-Hulled, kapasitas 15 ton/bulan',
  },
  supplier: {
    subtitle: 'Pilih beberapa petani mitra, olah batch green bean, dan jual di katalog global maupun ke pengekspor.',
    orgLabel: 'Nama usaha / mill / koperasi',
    orgPlaceholder: 'Contoh: Gayo Highland Mill',
    orgRequired: true,
    regionLabel: 'Wilayah operasional usaha',
    regionPlaceholder: 'Contoh: Aceh Tengah, Sumatra',
    bioLabel: 'Deskripsi usaha & kapasitas olah',
    bioPlaceholder: 'Contoh: Prosesor Washed & Honey kapasitas 20 ton/bulan, tersertifikasi Q-Grader',
  },
  exporter: {
    subtitle: 'Pilih beberapa supplier, jalankan agen pengadaan lintas mill, dan terbitkan Export Pack PDF.',
    orgLabel: 'Nama perusahaan ekspor / trading',
    orgPlaceholder: 'Contoh: PT Nusantara Kopi Ekspor',
    orgRequired: true,
    regionLabel: 'Kota / pelabuhan basis',
    regionPlaceholder: 'Contoh: Jakarta Pusat / Surabaya',
    bioLabel: 'Deskripsi usaha & negara tujuan ekspor',
    bioPlaceholder: 'Contoh: Eksportir kopi spesialti tujuan Uni Eropa, Jepang, dan Amerika Serikat',
  },
};

function RegisterFormInner() {
  const router = useRouter();
  const params = useSearchParams();
  const initialRole = params.get('role');
  const defaultRole: RegisterRole =
    initialRole === 'farmer' ||
    initialRole === 'supplier' ||
    initialRole === 'exporter' ||
    initialRole === 'buyer'
      ? initialRole
      : 'buyer';

  const [form, setForm] = useState({
    role: defaultRole,
    name: '',
    username: '',
    phone: '',
    organization: '',
    region: '',
    email: '',
    password: '',
    bio: '',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const meta = ROLE_FIELDS[form.role];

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
    <SpotlightTiltCard tilt={false} className="rounded-2xl border border-border bg-surface shadow-sm hover:border-caramel/60">
    <div className="p-7">
      <p className="font-mono text-xs text-caramel">Pendaftaran akun baru</p>
      <h1 className="mt-1 text-xl font-semibold text-ink">Daftar ke NusaExport</h1>
      <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">{meta.subtitle}</p>

      {error && (
        <div className="mt-4 rounded-lg border border-[#e7cbc6] bg-[#f7ebe9] px-3 py-2 text-xs text-[#8a2f22]">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
        <div>
          <label className="mb-1 block text-xs font-medium text-ink-secondary">Pilih peran akun</label>
          <select
            value={form.role === 'buyer' ? 'buyer' : 'farmer'}
            onChange={(e) => setForm({ ...form, role: e.target.value as RegisterRole })}
            className="w-full rounded-lg border border-border bg-canvas px-3 py-2.5 text-sm text-ink focus:border-caramel focus:outline-none"
          >
            <option value="buyer">Buyer — Pembeli Kopi (satuan maupun jumlah besar)</option>
            <option value="farmer">Seller — Penjual / Petani Kopi (jual langsung ke pembeli)</option>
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
              className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-ink focus:border-caramel focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-ink-secondary">{meta.orgLabel}</label>
            <input
              required={meta.orgRequired}
              value={form.organization}
              onChange={(e) => setForm({ ...form, organization: e.target.value })}
              placeholder={meta.orgPlaceholder}
              className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-ink focus:border-caramel focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-ink-secondary">{meta.regionLabel}</label>
            <input
              required
              value={form.region}
              onChange={(e) => setForm({ ...form, region: e.target.value })}
              placeholder={meta.regionPlaceholder}
              className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-ink focus:border-caramel focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-ink-secondary">Email</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="nama@perusahaan.com"
              className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-ink focus:border-caramel focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-ink-secondary">Username (opsional)</label>
            <input
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              placeholder="contoh: kopigayo.id"
              className="w-full rounded-lg border border-border bg-canvas px-3 py-2 font-mono text-sm text-ink focus:border-caramel focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-ink-secondary">No. Telepon / WhatsApp</label>
            <input
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+62 812..."
              className="w-full rounded-lg border border-border bg-canvas px-3 py-2 font-mono text-sm text-ink focus:border-caramel focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs text-ink-secondary">Password</label>
          <PasswordInput
            required
            minLength={6}
            value={form.password}
            onChange={(val) => setForm({ ...form, password: val })}
            placeholder="Minimal 6 karakter"
            className="w-full rounded-lg border border-border bg-canvas px-3 py-2 pr-10 text-sm text-ink focus:border-caramel focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs text-ink-secondary">{meta.bioLabel}</label>
          <textarea
            rows={2}
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
            placeholder={meta.bioPlaceholder}
            className="w-full resize-none rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-ink focus:border-caramel focus:outline-none"
          />
        </div>

        <MagneticWrap className="w-full" strength={0.14}>
          <button
            type="submit"
            disabled={busy}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-white transition-all hover:bg-accent-hover hover:shadow-md disabled:opacity-50"
          >
            <span>{busy ? 'Mendaftarkan...' : 'Buat akun'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </MagneticWrap>
      </form>

      <p className="mt-5 border-t border-border pt-4 text-center text-xs text-ink-secondary">
        Sudah memiliki akun?{' '}
        <Link href="/login" className="font-medium text-accent hover:underline">
          Masuk di sini
        </Link>
      </p>
    </div>
    </SpotlightTiltCard>
  );
}

export default function RegisterPage() {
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

      <div className="mx-auto my-auto w-full max-w-[540px] px-6 py-10 animate-fade-rise">
        <Suspense fallback={<div className="text-center text-sm text-ink-secondary">Memuat formulir...</div>}>
          <RegisterFormInner />
        </Suspense>
      </div>
    </div>
  );
}
