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

const ReqStar = () => <span className="ml-0.5 font-bold text-[#b93222]" aria-hidden="true">*</span>;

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
    subtitleId: 'Belanja kopi asli Indonesia (sampel maupun grosir) dengan hitung ongkir & rute otomatis oleh NusaAI.',
    subtitleEn: 'Buy authentic Indonesian coffee (sample or wholesale) with automatic shipping routes & rates by NusaAI.',
    orgLabelId: 'Nama perusahaan / kafe / roastery',
    orgLabelEn: 'Company / cafe / roastery name',
    orgPlaceholderId: 'Contoh: Kedai Kopi Nusantara (kosongkan jika perorangan)',
    orgPlaceholderEn: 'e.g., Nordic Bean Roastery (leave blank if personal)',
    orgRequired: false,
    regionLabelId: 'Kota & negara domisili',
    regionLabelEn: 'City & country',
    regionPlaceholderId: 'Contoh: Bandung, Indonesia atau Hamburg, Germany',
    regionPlaceholderEn: 'e.g., Bandung, Indonesia or Hamburg, Germany',
    bioLabelId: 'Catatan kebutuhan pembelian',
    bioLabelEn: 'Buying preferences',
    bioPlaceholderId: 'Contoh: Mencari kopi Arabika rutin untuk kedai kopi',
    bioPlaceholderEn: 'e.g., Looking for regular Arabica supply for coffee shop',
  },
  farmer: {
    subtitleId: 'Jual kopi langsung ke pembeli dalam & luar negeri, kelola stok, voucher diskon, dan asisten chat NusaAI.',
    subtitleEn: 'Sell coffee directly to domestic & global buyers, manage stock, discount vouchers, and NusaAI store chat.',
    orgLabelId: 'Nama toko / usaha / koperasi',
    orgLabelEn: 'Store / business / cooperative name',
    orgPlaceholderId: 'Contoh: Koperasi Kopi Gayo Mandiri',
    orgPlaceholderEn: 'e.g., Gayo Highland Coffee Cooperative',
    orgRequired: true,
    regionLabelId: 'Kota & provinsi toko',
    regionLabelEn: 'Store city & province',
    regionPlaceholderId: 'Contoh: Takengon, Aceh',
    regionPlaceholderEn: 'e.g., Takengon, Aceh',
    bioLabelId: 'Deskripsi singkat toko & keunggulan kopi',
    bioLabelEn: 'Short store & coffee description',
    bioPlaceholderId: 'Contoh: Kopi Arabika petik merah panen baru, siap kirim sampel maupun grosir',
    bioPlaceholderEn: 'e.g., Fresh harvest red-cherry Arabica, ready for sample or wholesale',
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
    businessAddress: '',
    storeHours: 'Senin - Sabtu, 08:00 - 17:00 WIB',
    email: '',
    password: '',
    bio: '',
  });
  const [missingFields, setMissingFields] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const meta = ROLE_FIELDS[form.role];

  function validateRequiredFields(): string[] {
    const missing: string[] = [];
    if (!form.name.trim()) missing.push('name');
    if (meta.orgRequired && !form.organization.trim()) missing.push('organization');
    if (!form.region.trim()) missing.push('region');
    if (form.role === 'farmer' && form.businessAddress.trim().length < 8) missing.push('businessAddress');
    if (!form.phone.trim()) missing.push('phone');
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) missing.push('email');
    if (form.password.length < 6) missing.push('password');
    return missing;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const missing = validateRequiredFields();
    setMissingFields(missing);
    if (missing.length > 0) {
      setError(
        t(
          'Harap lengkapi semua kolom wajib bertanda bintang merah (*) dengan benar sebelum mendaftar.',
          'Please fill in all required fields marked with a red asterisk (*) before signing up.'
        )
      );
      return;
    }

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
      router.push(`/verify-pending?email=${encodeURIComponent(form.email.trim().toLowerCase())}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Registrasi gagal', 'Registration failed'));
    } finally {
      setBusy(false);
    }
  }

  const fieldCls = (key: string) =>
    `w-full rounded-lg border px-3 py-2 text-sm text-ink focus:outline-none ${
      missingFields.includes(key)
        ? 'border-[#b93222] bg-[#fdf5f4] focus:border-[#b93222]'
        : 'border-border bg-canvas focus:border-caramel'
    }`;

  return (
    <SpotlightTiltCard tilt={false} className="rounded-2xl border border-border bg-surface shadow-sm hover:border-caramel/60">
      <div className="p-7">
        <p className="font-mono text-xs text-caramel">{t('Pendaftaran akun baru', 'New account registration')}</p>
        <h1 className="mt-1 text-xl font-semibold text-ink">{t('Daftar ke NusaExport', 'Create your NusaExport account')}</h1>
        <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">{t(meta.subtitleId, meta.subtitleEn)}</p>
        <p className="mt-2 text-[11px] text-ink-muted">
          {t('Kolom bertanda', 'Fields marked with')} <ReqStar /> {t('wajib diisi.', 'are required.')}
        </p>

        {error && (
          <div className="mt-4 rounded-lg border border-[#e7cbc6] bg-[#f7ebe9] px-3 py-2 text-xs text-[#8a2f22]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-3.5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-ink-secondary">
                {t('Pilih peran akun', 'Account role')}
                <ReqStar />
              </label>
              <select
                value={form.role}
                onChange={(e) => {
                  setMissingFields([]);
                  setForm({ ...form, role: e.target.value as RegisterRole });
                }}
                className="w-full rounded-lg border border-border bg-canvas px-3 py-2.5 text-sm text-ink focus:border-caramel focus:outline-none"
              >
                <option value="buyer">{t('Pembeli Kopi (Buyer)', 'Coffee Buyer')}</option>
                <option value="farmer">{t('Penjual / Petani Kopi (Seller)', 'Coffee Seller / Farmer')}</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-ink-secondary">
                {t('Bahasa akun & terjemahan chat', 'Account & chat language')}
                <ReqStar />
              </label>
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
              <label className="mb-1 block text-xs text-ink-secondary">
                {t('Nama lengkap', 'Full name')}
                <ReqStar />
              </label>
              <input
                required
                value={form.name}
                onChange={(e) => {
                  setMissingFields((prev) => prev.filter((k) => k !== 'name'));
                  setForm({ ...form, name: e.target.value });
                }}
                placeholder={t('Contoh: Rahmat Hidayat', 'e.g., Alex Morgan')}
                className={fieldCls('name')}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-ink-secondary">
                {t(meta.orgLabelId, meta.orgLabelEn)}
                {meta.orgRequired && <ReqStar />}
              </label>
              <input
                required={meta.orgRequired}
                value={form.organization}
                onChange={(e) => {
                  setMissingFields((prev) => prev.filter((k) => k !== 'organization'));
                  setForm({ ...form, organization: e.target.value });
                }}
                placeholder={t(meta.orgPlaceholderId, meta.orgPlaceholderEn)}
                className={fieldCls('organization')}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-ink-secondary">
                {t(meta.regionLabelId, meta.regionLabelEn)}
                <ReqStar />
              </label>
              <input
                required
                value={form.region}
                onChange={(e) => {
                  setMissingFields((prev) => prev.filter((k) => k !== 'region'));
                  setForm({ ...form, region: e.target.value });
                }}
                placeholder={t(meta.regionPlaceholderId, meta.regionPlaceholderEn)}
                className={fieldCls('region')}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-ink-secondary">
                {t('No. Telepon / WhatsApp', 'Phone / WhatsApp')}
                <ReqStar />
              </label>
              <input
                required
                value={form.phone}
                onChange={(e) => {
                  setMissingFields((prev) => prev.filter((k) => k !== 'phone'));
                  setForm({ ...form, phone: e.target.value });
                }}
                placeholder="+62 812..."
                className={`${fieldCls('phone')} font-mono`}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-ink-secondary">
                Email
                <ReqStar />
              </label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => {
                  setMissingFields((prev) => prev.filter((k) => k !== 'email'));
                  setForm({ ...form, email: e.target.value });
                }}
                placeholder={t('nama@email.com', 'name@email.com')}
                className={fieldCls('email')}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-ink-secondary">
                {t('Username login', 'Login username')}
              </label>
              <input
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                placeholder={t('contoh: kopigayo.id', 'e.g., gayocoffee.id')}
                className="w-full rounded-lg border border-border bg-canvas px-3 py-2 font-mono text-sm text-ink focus:border-caramel focus:outline-none"
              />
            </div>
          </div>

          {form.role === 'farmer' && (
            <div className="space-y-3 rounded-xl border border-border bg-canvas/60 p-3.5">
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-secondary">
                  {t('Alamat Lengkap Toko / Gudang Kopi', 'Full Store / Warehouse Address')}
                  <ReqStar />
                </label>
                <textarea
                  rows={2}
                  required
                  value={form.businessAddress}
                  onChange={(e) => {
                    setMissingFields((prev) => prev.filter((k) => k !== 'businessAddress'));
                    setForm({ ...form, businessAddress: e.target.value });
                  }}
                  placeholder={t(
                    'Contoh: Jl. Lebe Kader No. 48, Kec. Lut Tawar, Kab. Aceh Tengah, Aceh 24511',
                    'e.g., Jl. Lebe Kader No. 48, Lut Tawar, Central Aceh, Aceh 24511'
                  )}
                  className={`${fieldCls('businessAddress')} resize-none`}
                />
                <p className="mt-1 text-[11px] text-ink-muted">
                  {t(
                    'Alamat lengkap ini akan tampil di halaman profil toko Anda agar pembeli lebih percaya.',
                    'This full store address will be shown on your storefront profile for buyer trust.'
                  )}
                </p>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-secondary">
                  {t('Jam Operasional Toko (untuk Asisten Chat NusaAI)', 'Store Operating Hours (for NusaAI Chat Assistant)')}
                </label>
                <input
                  value={form.storeHours}
                  onChange={(e) => setForm({ ...form, storeHours: e.target.value })}
                  placeholder={t('Contoh: Senin - Sabtu, 08:00 - 17:00 WIB', 'e.g., Monday - Saturday, 08:00 - 17:00 WIB')}
                  className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink focus:border-caramel focus:outline-none"
                />
              </div>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs text-ink-secondary">
              Password
              <ReqStar />
            </label>
            <PasswordInput
              required
              minLength={6}
              value={form.password}
              onChange={(val) => {
                setMissingFields((prev) => prev.filter((k) => k !== 'password'));
                setForm({ ...form, password: val });
              }}
              placeholder={t('Minimal 6 karakter', 'Minimum 6 characters')}
              className={`${fieldCls('password')} pr-10`}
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
              <span>{busy ? t('Mendaftarkan...', 'Creating account...') : t('Daftar & Kirim Email Verifikasi', 'Sign Up & Send Verification Email')}</span>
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

      <div className="mx-auto my-auto w-full max-w-[560px] px-4 py-8 animate-fade-rise sm:px-6 sm:py-10">
        <Suspense fallback={<div className="text-center text-sm text-ink-secondary">{t('Memuat formulir...', 'Loading form...')}</div>}>
          <RegisterFormInner />
        </Suspense>
      </div>
    </div>
  );
}
