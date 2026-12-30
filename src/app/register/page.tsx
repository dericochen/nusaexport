'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import CoffeeBeanLogo from '@/components/CoffeeBeanLogo';
import { LanguageToggle, useLang } from '@/components/LanguageProvider';
import PasswordInput from '@/components/PasswordInput';
import { MagneticWrap, SpotlightTiltCard } from '@/components/MotionPrimitives';

type RegisterRole = 'buyer' | 'farmer';

const ROLE_FIELDS: Record<
  RegisterRole,
  {
    subtitleId: string;
    subtitleEn: string;
    orgLabelId: string;
    orgLabelEn: string;
    orgPlaceholderId: string;
    orgPlaceholderEn: string;
    orgRequired: boolean;
    regionLabelId: string;
    regionLabelEn: string;
    regionPlaceholderId: string;
    regionPlaceholderEn: string;
    bioLabelId: string;
    bioLabelEn: string;
    bioPlaceholderId: string;
    bioPlaceholderEn: string;
  }
> = {
  buyer: {
    subtitleId: 'Belanja kopi asli Indonesia (satuan maupun jumlah besar) dengan ongkir & rute otomatis.',
    subtitleEn: 'Buy authentic Indonesian coffee (sample or wholesale) with automatic shipping routes & rates.',
    orgLabelId: 'Nama perusahaan / roastery (opsional)',
    orgLabelEn: 'Company / roastery name (optional)',
    orgPlaceholderId: 'Contoh: Nordic Bean Roastery GmbH (kosongkan jika perorangan)',
    orgPlaceholderEn: 'e.g., Nordic Bean Roastery GmbH (leave blank if individual)',
    orgRequired: false,
    regionLabelId: 'Negara & kota tujuan',
    regionLabelEn: 'Destination country & city',
    regionPlaceholderId: 'Contoh: Hamburg, Germany atau Bandung, Indonesia',
    regionPlaceholderEn: 'e.g., Hamburg, Germany or Bandung, Indonesia',
    bioLabelId: 'Deskripsi kebutuhan pembelian (opsional)',
    bioLabelEn: 'Buying requirements (optional)',
    bioPlaceholderId: 'Contoh: Mencari Arabika single origin rutin 500 kg/bulan',
    bioPlaceholderEn: 'e.g., Looking for single-origin Arabica 500 kg/month',
  },
  farmer: {
    subtitleId: 'Jual kopi langsung ke pembeli tanpa perantara, kelola stok, voucher nego, & kontrak harga tetap.',
    subtitleEn: 'Sell coffee directly to buyers without middlemen, manage stock, promo vouchers & fixed contracts.',
    orgLabelId: 'Nama usaha / kebun / koperasi',
    orgLabelEn: 'Business / farm / cooperative name',
    orgPlaceholderId: 'Contoh: Koperasi Kopi Gayo Mandiri',
    orgPlaceholderEn: 'e.g., Gayo Highland Coffee Cooperative',
    orgRequired: true,
    regionLabelId: 'Wilayah kebun / usaha',
    regionLabelEn: 'Farm / business region',
    regionPlaceholderId: 'Contoh: Aceh Tengah, Aceh',
    regionPlaceholderEn: 'e.g., Central Aceh, Indonesia',
    bioLabelId: 'Deskripsi kebun, proses, & kapasitas',
    bioLabelEn: 'Farm, process & capacity description',
    bioPlaceholderId: 'Contoh: Arabika petik merah ketinggian 1.450 mdpl, Washed & Wet-Hulled',
    bioPlaceholderEn: 'e.g., Red-cherry Arabica at 1,450 masl, Washed & Wet-Hulled',
  },
};

function RegisterFormInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { lang, setLang, t } = useLang();
  const initialRole = params.get('role');
  const defaultRole: RegisterRole =
    initialRole === 'farmer' || initialRole === 'supplier' || initialRole === 'seller'
      ? 'farmer'
      : 'buyer';

  const [form, setForm] = useState({
    role: defaultRole,
    preferredLang: lang as 'id' | 'en',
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
      if (!res.ok) throw new Error(data.error || t('Registrasi gagal', 'Registration failed'));
      setLang(form.preferredLang);
      router.push('/dashboard');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Registrasi gagal', 'Registration failed'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <SpotlightTiltCard tilt={false} className="rounded-2xl border border-border bg-surface shadow-sm hover:border-caramel/60">
    <div className="p-7">
      <p className="font-mono text-xs text-caramel">{t('Pendaftaran akun baru', 'New account registration')}</p>
      <h1 className="mt-1 text-xl font-semibold text-ink">{t('Daftar ke NusaExport', 'Create your NusaExport account')}</h1>
      <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">{t(meta.subtitleId, meta.subtitleEn)}</p>

      {error && (
        <div className="mt-4 rounded-lg border border-[#e7cbc6] bg-[#f7ebe9] px-3 py-2 text-xs text-[#8a2f22]">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-ink-secondary">{t('Pilih peran akun', 'Account role')}</label>
            <select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value as RegisterRole })}
              className="w-full rounded-lg border border-border bg-canvas px-3 py-2.5 text-sm text-ink focus:border-caramel focus:outline-none"
            >
              <option value="buyer">{t('Buyer — Pembeli Kopi', 'Buyer — Coffee Buyer')}</option>
              <option value="farmer">{t('Seller — Penjual / Petani Kopi', 'Seller — Farmer / Coffee Seller')}</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-ink-secondary">{t('Bahasa akun & terjemahan chat', 'Account & chat translation language')}</label>
            <select
              value={form.preferredLang}
              onChange={(e) => setForm({ ...form, preferredLang: e.target.value as 'id' | 'en' })}
              className="w-full rounded-lg border border-border bg-canvas px-3 py-2.5 text-sm text-ink focus:border-caramel focus:outline-none"
            >
              <option value="id">Bahasa Indonesia (ID)</option>
              <option value="en">English (EN)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs text-ink-secondary">{t('Nama lengkap', 'Full name')}</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder={t('Contoh: Rahmat Hidayat', 'e.g., Alex Morgan')}
              className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-ink focus:border-caramel focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-ink-secondary">{t(meta.orgLabelId, meta.orgLabelEn)}</label>
            <input
              required={meta.orgRequired}
              value={form.organization}
              onChange={(e) => setForm({ ...form, organization: e.target.value })}
              placeholder={t(meta.orgPlaceholderId, meta.orgPlaceholderEn)}
              className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-ink focus:border-caramel focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-ink-secondary">{t(meta.regionLabelId, meta.regionLabelEn)}</label>
            <input
              required
              value={form.region}
              onChange={(e) => setForm({ ...form, region: e.target.value })}
              placeholder={t(meta.regionPlaceholderId, meta.regionPlaceholderEn)}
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
              placeholder={t('nama@perusahaan.com', 'name@company.com')}
              className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-ink focus:border-caramel focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-ink-secondary">{t('Username (opsional)', 'Username (optional)')}</label>
            <input
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              placeholder={t('contoh: kopigayo.id', 'e.g., gayocoffee.id')}
              className="w-full rounded-lg border border-border bg-canvas px-3 py-2 font-mono text-sm text-ink focus:border-caramel focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-ink-secondary">{t('No. Telepon / WhatsApp', 'Phone / WhatsApp')}</label>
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
            placeholder={t('Minimal 6 karakter', 'Minimum 6 characters')}
            className="w-full rounded-lg border border-border bg-canvas px-3 py-2 pr-10 text-sm text-ink focus:border-caramel focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs text-ink-secondary">{t(meta.bioLabelId, meta.bioLabelEn)}</label>
          <textarea
            rows={2}
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
            placeholder={t(meta.bioPlaceholderId, meta.bioPlaceholderEn)}
            className="w-full resize-none rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-ink focus:border-caramel focus:outline-none"
          />
        </div>

        <MagneticWrap className="w-full" strength={0.14}>
          <button
            type="submit"
            disabled={busy}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-white transition-all hover:bg-accent-hover hover:shadow-md disabled:opacity-50"
          >
            <span>{busy ? t('Mendaftarkan...', 'Creating account...') : t('Buat akun', 'Create Account')}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </MagneticWrap>
      </form>

      <p className="mt-5 border-t border-border pt-4 text-center text-xs text-ink-secondary">
        {t('Sudah memiliki akun?', 'Already have an account?')}{' '}
        <Link href="/login" className="font-medium text-accent hover:underline">
          {t('Masuk di sini', 'Sign in here')}
        </Link>
      </p>
    </div>
    </SpotlightTiltCard>
  );
}

export default function RegisterPage() {
  const { t } = useLang();
  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-canvas">
      <header className="border-b border-[#1c1009] bg-roast text-[#ffffff]">
        <div className="mx-auto flex max-w-[1140px] items-center justify-between gap-2 px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2">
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

      <div className="mx-auto my-auto w-full max-w-[540px] px-4 py-8 animate-fade-rise sm:px-6 sm:py-10">
        <Suspense fallback={<div className="text-center text-sm text-ink-secondary">{t('Memuat formulir...', 'Loading form...')}</div>}>
          <RegisterFormInner />
        </Suspense>
      </div>
    </div>
  );
}
