'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Compass,
  MapPin,
  Minus,
  Search,
  Sparkles,
  Star,
  Truck,
  X,
} from 'lucide-react';
import { useLang } from './LanguageProvider';
import { ScrollReveal } from './ScrollEffects';

const TOTAL_TICKS = 144;

export default function LiveFeatureSandbox() {
  const [tick, setTick] = useState(0);
  const { t } = useLang();

  useEffect(() => {
    const id = setInterval(() => {
      setTick((prev) => (prev + 1) % TOTAL_TICKS);
    }, 100);
    return () => clearInterval(id);
  }, []);

  const demoQuery = t('cari kopi arabica di aceh 15 kg', 'find arabica coffee in aceh 15 kg');

  const comparisonRows = [
    {
      feature: t('Cari kopi pakai AI', 'AI coffee search'),
      market: t('Cuma kata kunci', 'Keyword only'),
      exportWeb: t('Nggak ada', 'None'),
      nusa: t('Ketik santai, hasil jujur', 'Natural text, honest matches'),
    },
    {
      feature: t('Ongkir & pajak', 'Shipping & tax'),
      market: t('Lokal doang', 'Domestic only'),
      exportWeb: t('Tanya manual dulu', 'Ask via email first'),
      nusa: t('Langsung muncul di awal', 'Calculated upfront'),
    },
    {
      feature: t('Opsi pengiriman', 'Delivery options'),
      market: t('Satu negara', 'One country'),
      exportWeb: t('Satu rute aja', 'Single fixed route'),
      nusa: t('Pilih pelabuhan, bandara & kurir darat', 'Compare ports, airports & couriers'),
    },
    {
      feature: t('Alamat lengkap', 'Full address'),
      market: t('Lokal aja', 'Local only'),
      exportWeb: t('Ketik bebas rawan salah', 'Error-prone free text'),
      nusa: t('Dropdown resmi, anti salah negara', 'Real dropdowns, country-checked'),
    },
    {
      feature: t('Asal kebun', 'Farm origin'),
      market: t('Lewat perantara', 'Through brokers'),
      exportWeb: t('Sering ditutup', 'Often hidden'),
      nusa: t('Langsung dari petani', 'Direct from farmers'),
    },
  ];

  const addressFields = [
    { label: t('Negara', 'Country'), value: 'Indonesia' },
    { label: t('Provinsi', 'Province'), value: t('Jawa Barat', 'West Java') },
    { label: t('Kota / Kab.', 'City'), value: t('Kota Bandung', 'Bandung City') },
    { label: t('Kecamatan', 'District'), value: 'Coblong' },
    { label: t('Kelurahan', 'Village'), value: 'Dago' },
    { label: t('Kode Pos', 'Postal Code'), value: '40135' },
    { label: t('Alamat Lengkap', 'Street Address'), value: 'Jl. Ir. H. Juanda No. 112, RT 02/RW 05', full: true },
  ];

  const courierCards = [
    {
      id: 'jne',
      name: t('JNE Trucking (JTR Hemat)', 'JNE Trucking (Economy)'),
      eta: t('ETA 4–6 hari', 'ETA 4–6 days'),
      price: 'Rp 82.000',
      note: t('Rekomendasi terbaik untuk 15 kg lintas pulau', 'Best value for 15 kg inter-island cargo'),
      recommended: true,
    },
    {
      id: 'jnt',
      name: t('J&T Cargo (Hemat Darat)', 'J&T Cargo (Economy Land)'),
      eta: t('ETA 4–6 hari', 'ETA 4–6 days'),
      price: 'Rp 78.500',
      note: t('Tarif kompetitif dengan pelacakan paket', 'Competitive rate with live tracking'),
      recommended: false,
    },
    {
      id: 'ninja',
      name: 'Ninja Xpress (Cargo)',
      eta: t('ETA 5–7 hari', 'ETA 5–7 days'),
      price: 'Rp 89.000',
      note: t('Jaringan kurir darat & antar kota luas', 'Wide intercity land courier network'),
      recommended: false,
    },
    {
      id: 'pos',
      name: t('Pos Indonesia (Kargo Ekonomi)', 'Pos Indonesia (Economy Cargo)'),
      eta: t('ETA 6–8 hari', 'ETA 6–8 days'),
      price: 'Rp 74.000',
      note: t('Opsi BUMN paling ekonomis', 'Most economical national post option'),
      recommended: false,
    },
  ];

  const activeScene: 0 | 1 | 2 = tick < 42 ? 0 : tick < 86 ? 1 : 2;
  const typedLen = Math.min(demoQuery.length, Math.max(0, Math.floor((tick + 2) * 1.4)));
  const typedText = demoQuery.slice(0, typedLen);
  const aiStep = tick < 20 ? 0 : tick < 27 ? 1 : tick < 33 ? 2 : 3;
  const showAiResult = tick >= 30;

  const addrTick = Math.max(0, tick - 42);
  const visibleAddrCount =
    activeScene > 1 ? addressFields.length : Math.min(addressFields.length, Math.floor(addrTick / 5) + 1);

  const routeTick = Math.max(0, tick - 86);
  const routeProgressPct = Math.min(100, Math.round((routeTick / 18) * 100));
  const animatedKm = Math.round((routeProgressPct / 100) * 2140);
  const visibleCouriers = Math.min(courierCards.length, Math.floor(Math.max(0, routeTick - 8) / 5) + 1);

  const sceneLabels = [
    { id: 0 as const, label: t('1. Cari Kopi AI', '1. AI Search') },
    { id: 1 as const, label: t('2. Alamat Lengkap', '2. Full Address') },
    { id: 2 as const, label: t('3. Ongkir & Rute', '3. Quote & Route') },
  ];

  return (
    <>
      {/* 1. Short & Friendly Comparison Band */}
      <section
        id="keunggulan"
        className="motif-ulos-batak scroll-mt-20 border-t-2 border-[#1c1009] py-14 sm:py-20"
      >
        <div className="mx-auto max-w-[1320px] px-4 sm:px-5">
          <ScrollReveal className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-3xl">
              <span className="mom-pill inline-flex items-center gap-1.5 rounded-full bg-[#23140c] px-3.5 py-1 text-[11px] font-extrabold uppercase text-[#f0c674] sm:text-xs">
                <Sparkles className="h-3.5 w-3.5" />
                {t('Pembeda Utama', 'Why We Stand Out')}
              </span>
              <h2 className="font-display mt-3 text-2xl uppercase sm:text-4xl">
                {t(
                  'Kenapa NusaExport Beda Dari Yang Lain?',
                  'How NusaExport Compares'
                )}
              </h2>
            </div>
            <a
              href="#uji-coba"
              className="mom-card-sm inline-flex items-center gap-2 rounded-xl bg-[#d99a4e] px-4 py-2 text-xs font-extrabold uppercase text-[#1c1009] transition-colors hover:bg-[#f0c674]"
            >
              {t('Lihat Animasi', 'Watch Auto Demo')} <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </ScrollReveal>

          <ScrollReveal delayMs={80} className="mom-card mt-8 overflow-hidden rounded-2xl bg-[#fffdf8] sm:mt-10">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[580px] text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b-2 border-[#1c1009] bg-[#23140c] text-[#fffdf8]">
                    <th className="px-4 py-3.5 font-display text-[11px] uppercase tracking-wider sm:px-5 sm:py-4 sm:text-xs">
                      {t('Fitur', 'Feature')}
                    </th>
                    <th className="px-4 py-3.5 font-display text-[11px] uppercase tracking-wider text-[#d5bfa3] sm:px-5 sm:py-4 sm:text-xs">
                      {t('Marketplace Biasa', 'Regular Marketplace')}
                    </th>
                    <th className="px-4 py-3.5 font-display text-[11px] uppercase tracking-wider text-[#d5bfa3] sm:px-5 sm:py-4 sm:text-xs">
                      {t('Web Ekspor Biasa', 'Typical Export Site')}
                    </th>
                    <th className="bg-[#d99a4e] px-4 py-3.5 font-display text-[11px] uppercase tracking-wider text-[#1c1009] sm:px-5 sm:py-4 sm:text-xs">
                      NusaExport
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e2d4bf]">
                  {comparisonRows.map((row) => (
                    <tr key={row.feature} className="transition-colors hover:bg-[#f8f2e8]">
                      <td className="px-4 py-3 font-bold text-[#1c1009] sm:px-5 sm:py-3.5">{row.feature}</td>
                      <td className="px-4 py-3 text-ink-secondary sm:px-5 sm:py-3.5">
                        <span className="inline-flex items-start gap-1.5">
                          <Minus className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#9b2c20]" />
                          {row.market}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-ink-secondary sm:px-5 sm:py-3.5">
                        <span className="inline-flex items-start gap-1.5">
                          <X className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#9b2c20]" />
                          {row.exportWeb}
                        </span>
                      </td>
                      <td className="bg-[#fdf6e7] px-4 py-3 font-semibold text-[#1c1009] sm:px-5 sm:py-3.5">
                        <span className="inline-flex items-start gap-1.5">
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#2e6f40]" />
                          {row.nusa}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* 2. Automatic Looping Animated Walkthrough */}
      <section
        id="uji-coba"
        className="ulos-surface scroll-mt-20 border-t-2 border-[#1c1009] py-14 text-[#fffdf8] sm:py-20"
      >
        <div className="mx-auto max-w-[1320px] px-4 sm:px-5">
          <ScrollReveal className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-3xl">
              <span className="mom-pill inline-flex items-center gap-1.5 rounded-full bg-[#f0c674] px-3.5 py-1 text-[11px] font-extrabold uppercase text-[#1c1009] sm:text-xs">
                <Compass className="h-3.5 w-3.5" />
                {t('Animasi Alur Otomatis', 'Automatic Walkthrough')}
              </span>
              <h2 className="font-display mt-3 text-2xl uppercase text-[#fffdf8] sm:text-4xl">
                {t('Begini Cara Kerjanya Dalam 15 Detik', 'See How It Works In 15 Seconds')}
              </h2>
              <p className="mt-2 text-sm font-medium text-[#e9d9c3]">
                {t(
                  'Cukup tonton alur otomatis di bawah — mulai dari mencari kopi Arabika Aceh 15 kg sampai ongkir kurir ke Bandung terhitung rapi.',
                  'Just watch the automatic flow — from finding 15 kg Aceh Arabica coffee to comparing real courier rates to Bandung.'
                )}
              </p>
            </div>

            <div className="inline-flex max-w-full flex-wrap gap-1.5 rounded-xl border-2 border-[#1c1009] bg-[#1c1009] p-1">
              {sceneLabels.map((s) => {
                const isActive = activeScene === s.id;
                const isDone = activeScene > s.id;
                return (
                  <span
                    key={s.id}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[10px] font-extrabold uppercase transition-all duration-300 sm:px-3 sm:text-[11px] ${
                      isActive
                        ? 'bg-[#d99a4e] text-[#1c1009]'
                        : isDone
                        ? 'bg-[#2e6f40]/30 text-[#d8f3dc]'
                        : 'text-[#cbb69b]'
                    }`}
                  >
                    {isDone && <CheckCircle2 className="h-3.5 w-3.5 text-[#74c69d]" />}
                    {s.label}
                  </span>
                );
              })}
            </div>
          </ScrollReveal>

          <ScrollReveal delayMs={80} className="mom-card mt-7 overflow-hidden rounded-2xl bg-[#fffdf8] text-[#1c1009] sm:mt-8">
            <div className="relative flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#1c1009] bg-[#23140c] px-4 py-2.5 text-xs text-[#f3e6d3] sm:px-5 sm:py-3">
              <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#9b2c20]" />
                <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#d99a4e]" />
                <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#2e6f40]" />
                <span className="ml-1 truncate font-mono text-[10px] text-[#f0c674] sm:ml-2 sm:text-[11px]">
                  nusaexport.vercel.app · {t('Pratinjau Otomatis', 'Auto Preview')}
                </span>
              </div>
              <span className="shrink-0 rounded bg-[#3a2214] px-2 py-0.5 font-mono text-[10px] text-[#f0c674]">
                {t('Memutar otomatis', 'Auto-playing')}
              </span>
              <div
                aria-hidden="true"
                className="absolute bottom-0 left-0 h-1 bg-[#f0c674] transition-[width] duration-100 ease-linear"
                style={{ width: `${Math.round(((tick + 1) / TOTAL_TICKS) * 100)}%` }}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 p-4 sm:gap-6 sm:p-7 lg:grid-cols-12">
              {/* Step 1: Auto-typing AI Coffee Search */}
              <div
                className={`rounded-2xl border-2 p-4 transition-all duration-300 sm:p-5 lg:col-span-6 ${
                  activeScene === 0
                    ? 'border-[#d99a4e] bg-[#fdf6e7] shadow-md'
                    : 'border-[#e2d4bf] bg-[#f8f2e8]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase text-[#5c3318] sm:text-xs">
                    <Search className="h-4 w-4 text-[#9b2c20]" />
                    {t('Tahap 1 · Pencarian AI Otomatis', 'Step 1 · Auto AI Search')}
                  </span>
                  <span className="rounded bg-[#23140c] px-2 py-0.5 font-mono text-[10px] text-[#f0c674]">
                    {activeScene > 0 || showAiResult ? t('Selesai', 'Done') : t('Mengetik...', 'Typing...')}
                  </span>
                </div>

                <div className="mt-3 flex items-center gap-2 rounded-xl border-2 border-[#1c1009] bg-[#fffdf8] px-3 py-2 sm:px-3.5 sm:py-2.5">
                  <Search className="h-4 w-4 shrink-0 text-[#7a5d47]" />
                  <p className="min-h-[20px] min-w-0 flex-1 break-words font-mono text-[11px] font-bold text-[#1c1009] sm:text-sm">
                    {activeScene === 0 ? typedText : demoQuery}
                    {activeScene === 0 && (
                      <span className="ml-0.5 inline-block h-4 w-0.5 animate-pulse bg-[#9b2c20] align-middle" />
                    )}
                  </p>
                  <span className="shrink-0 rounded-lg bg-[#d99a4e] px-2 py-1 text-[10px] font-extrabold uppercase text-[#1c1009]">
                    {t('Cari AI', 'AI Search')}
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                  {[
                    t('Khusus kopi ✓', 'Coffee only ✓'),
                    t('Arabika · Aceh · 15 kg', 'Arabica · Aceh · 15 kg'),
                    t('Cek stok asli', 'Check real stock'),
                  ].map((label, idx) => {
                    const done = activeScene > 0 || aiStep > idx;
                    const pulsing = activeScene === 0 && aiStep === idx;
                    return (
                      <div
                        key={label}
                        className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition-all duration-300 ${
                          done
                            ? 'border-[#2e6f40]/40 bg-[#edf6ef] text-[#1f512d]'
                            : pulsing
                            ? 'border-[#d99a4e] bg-[#fffdf8] text-[#3f210e]'
                            : 'border-[#e2d4bf] bg-[#fffdf8]/70 text-[#8a705b]'
                        }`}
                      >
                        {done ? (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#2e6f40]" />
                        ) : (
                          <span
                            className={`h-2 w-2 shrink-0 rounded-full ${
                              pulsing ? 'animate-ping bg-[#d99a4e]' : 'bg-[#cbb69b]'
                            }`}
                          />
                        )}
                        <span className="truncate">{label}</span>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-3 rounded-xl border border-[#d99a4e] bg-[#fffdf8] p-3 text-xs sm:p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="flex items-center gap-1.5 font-extrabold text-[#1c1009]">
                      <AlertTriangle className="h-4 w-4 shrink-0 text-[#9b2c20]" />
                      <span>{t('Arabika Aceh Tengah, Gayo — Koperasi Gayo', 'Aceh Tengah Gayo Arabica — Gayo Co-op')}</span>
                    </p>
                    <span className="inline-flex items-center gap-1 rounded bg-[#f2e4d0] px-2 py-0.5 font-mono text-[10px] font-bold text-[#5c3318]">
                      <Star className="h-3 w-3 fill-[#d99a4e] text-[#d99a4e]" /> 4,8
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] font-medium text-[#7a5d47]">
                    {t(
                      'Jujur tanpa memaksa: minimal grosir penjual 25 kg, jadi untuk 15 kg sistem menyarankan pesan Sampel atau genapkan ke 25 kg.',
                      'Honest result: minimum bulk order is 25 kg, so for 15 kg we suggest a Sample pack or upgrading to 25 kg.'
                    )}
                  </p>
                </div>
              </div>

              {/* Step 2: Auto-filled Full Address */}
              <div
                className={`rounded-2xl border-2 p-4 transition-all duration-300 sm:p-5 lg:col-span-6 ${
                  activeScene === 1
                    ? 'border-[#d99a4e] bg-[#fdf6e7] shadow-md'
                    : 'border-[#e2d4bf] bg-[#f8f2e8]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase text-[#5c3318] sm:text-xs">
                    <MapPin className="h-4 w-4 text-[#9b2c20]" />
                    {t('Tahap 2 · Alamat Lengkap', 'Step 2 · Full Address')}
                  </span>
                  <span className="rounded bg-[#23140c] px-2 py-0.5 font-mono text-[10px] text-[#f0c674]">
                    {t('Terisi otomatis', 'Auto-filled')}
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {addressFields.map((f, idx) => {
                    const filled = activeScene === 0 ? idx < 2 : idx < visibleAddrCount;
                    return (
                      <div
                        key={f.label}
                        className={`rounded-lg border px-3 py-2 transition-all duration-300 ${
                          f.full ? 'sm:col-span-2' : ''
                        } ${
                          filled
                            ? 'border-[#2e6f40]/35 bg-[#fffdf8]'
                            : 'border-[#e2d4bf] bg-[#fffdf8]/60'
                        }`}
                      >
                        <p className="text-[10px] font-bold uppercase tracking-wide text-[#7a5d47]">
                          {f.label}
                        </p>
                        <p
                          className={`mt-0.5 break-words font-mono text-xs font-bold ${
                            filled ? 'text-[#1c1009]' : 'text-[#cbb69b]'
                          }`}
                        >
                          {filled ? f.value : t('Memilih otomatis...', 'Selecting...')}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Step 3: Route & Courier Comparison */}
              <div
                className={`rounded-2xl border-2 p-4 transition-all duration-300 sm:p-5 lg:col-span-12 ${
                  activeScene === 2
                    ? 'border-[#2e6f40] bg-[#edf6ef] shadow-md'
                    : 'border-[#e2d4bf] bg-[#f8f2e8]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase text-[#1f512d] sm:text-xs">
                    <Truck className="h-4 w-4 text-[#2e6f40]" />
                    {t('Tahap 3 · Estimasi Rute & Kurir Darat', 'Step 3 · Route & Courier Rates')}
                  </span>
                  <span className="font-mono text-xs font-extrabold text-[#1c1009] tabular-nums">
                    Aceh Tengah → Bandung · ±{activeScene === 2 ? animatedKm.toLocaleString('id-ID') : '2.140'} km
                  </span>
                </div>

                <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
                  <span className="self-start rounded-md bg-[#23140c] px-2.5 py-1 text-[10px] font-extrabold uppercase text-[#f0c674]">
                    Aceh Tengah
                  </span>
                  <div className="relative h-2.5 w-full flex-1 overflow-hidden rounded-full bg-[#dfd0bc]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#5c3318] via-[#d99a4e] to-[#2e6f40] transition-[width] duration-150 ease-linear"
                      style={{ width: `${activeScene === 2 ? routeProgressPct : 100}%` }}
                    />
                  </div>
                  <span className="self-end rounded-md bg-[#2e6f40] px-2.5 py-1 text-[10px] font-extrabold uppercase text-[#fffdf8] sm:self-auto">
                    Coblong, Dago (40135)
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                  {courierCards.map((c, idx) => {
                    const highlighted = activeScene !== 2 || idx < visibleCouriers;
                    return (
                      <div
                        key={c.id}
                        className={`rounded-xl border-2 p-3 transition-all duration-300 ${
                          highlighted
                            ? c.recommended
                              ? 'border-[#2e6f40] bg-[#fffdf8] shadow-sm'
                              : 'border-[#c8b295] bg-[#fffdf8]'
                            : 'border-[#e2d4bf] bg-[#fffdf8]/50'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-1">
                          <p className="text-xs font-extrabold text-[#1c1009]">{c.name}</p>
                          {c.recommended && (
                            <span className="shrink-0 rounded bg-[#d99a4e] px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-[#1c1009]">
                              {t('Saran', 'Pick')}
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-[10px] font-semibold text-[#7a5d47]">{c.eta}</p>
                        <p className="mt-1.5 font-mono text-sm font-extrabold text-[#1c1009] tabular-nums">
                          {c.price}
                        </p>
                        <p className="mt-0.5 text-[10px] text-ink-secondary">{c.note}</p>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-4 flex flex-col items-start justify-between gap-3 border-t border-[#c9dbc9] pt-3 text-xs sm:flex-row sm:items-center">
                  <p className="font-medium text-[#3f210e]">
                    {t(
                      'Ilustrasi alur otomatis untuk pesanan 15 kg. Mau cek ongkir live sesuai alamat Anda?',
                      'Automatic demo flow for 15 kg. Want live shipping quotes for your real address?'
                    )}
                  </p>
                  <Link
                    href="/marketplace"
                    className="mom-card-sm inline-flex w-full shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#d99a4e] px-5 py-2.5 text-xs font-extrabold uppercase text-[#1c1009] transition-colors hover:bg-[#f0c674] sm:w-auto"
                  >
                    {t('Coba Langsung di Katalog', 'Try Live in Catalog')} <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>
    </>
  );
}
