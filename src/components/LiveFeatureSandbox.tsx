'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Compass,
  Lock,
  MapPin,
  Minus,
  Search,
  Sparkles,
  Truck,
  X,
} from 'lucide-react';

const COMPARISON_ROWS = [
  {
    feature: 'Cari kopi dengan bahasa santai (AI)',
    market: 'Hanya cocokkan kata kunci',
    exportWeb: 'Tidak ada',
    nusa: 'Paham varietas, daerah & kg; tidak memaksakan produk salah',
  },
  {
    feature: 'Hitung ongkir & pajak sebelum beli',
    market: 'Hanya kurir dalam negeri',
    exportWeb: 'Harus tanya lewat email / PDF manual',
    nusa: 'Langsung hitung jarak km, bea masuk & PPN/VAT sebelum checkout',
  },
  {
    feature: 'Pilihan pelabuhan, bandara & kurir darat',
    market: 'Terbatas satu negara',
    exportWeb: 'Satu rute tetap',
    nusa: 'Bandingkan banyak pelabuhan/bandara dunia & JNE/J&T/Ninja/Pos',
  },
  {
    feature: 'Validasi alamat global nyata',
    market: 'Hanya alamat lokal',
    exportWeb: 'Ketik manual rawan salah',
    nusa: 'Pilih Provinsi → Kota → Kecamatan + tolak kota salah negara',
  },
  {
    feature: 'Transparansi asal kebun petani',
    market: 'Sering lewat perantara',
    exportWeb: 'Jarang tampil terbuka',
    nusa: 'Langsung dari kebun beserta titik lokasi panen (EUDR)',
  },
];

const DEMO_QUERY = 'cari kopi arabica di aceh 15 kg';

const ADDRESS_FIELDS = [
  { label: 'Negara', value: 'Indonesia' },
  { label: 'Provinsi', value: 'Jawa Barat' },
  { label: 'Kota / Kab.', value: 'Kota Bandung' },
  { label: 'Kecamatan', value: 'Coblong' },
  { label: 'Kelurahan', value: 'Dago' },
  { label: 'Kode Pos', value: '40135' },
  { label: 'Alamat Lengkap', value: 'Jl. Xxxxxxxxx No. XX, RT XX/RW XX', censored: true },
];

const COURIER_CARDS = [
  {
    id: 'jne',
    name: 'JNE Trucking (JTR Hemat)',
    eta: 'ETA 4–6 hari',
    price: 'Rp 82.000',
    note: 'Rekomendasi terbaik untuk 15 kg lintas pulau',
    recommended: true,
  },
  {
    id: 'jnt',
    name: 'J&T Cargo (Hemat Darat)',
    eta: 'ETA 4–6 hari',
    price: 'Rp 78.500',
    note: 'Tarif kompetitif dengan pelacakan paket',
    recommended: false,
  },
  {
    id: 'ninja',
    name: 'Ninja Xpress (Cargo)',
    eta: 'ETA 5–7 hari',
    price: 'Rp 89.000',
    note: 'Jaringan kurir darat & antar kota luas',
    recommended: false,
  },
  {
    id: 'pos',
    name: 'Pos Indonesia (Kargo Ekonomi)',
    eta: 'ETA 6–8 hari',
    price: 'Rp 74.000',
    note: 'Opsi BUMN paling ekonomis',
    recommended: false,
  },
];

// Single repeating timeline (in ticks of 100ms, total ~14.4s per loop)
// Phase 0 (0..38): auto-type query + AI pipeline checks
// Phase 1 (39..84): auto-fill address fields (with censored street)
// Phase 2 (85..143): route distance animation + courier cards + summary
const TOTAL_TICKS = 144;

export default function LiveFeatureSandbox() {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setTick((prev) => (prev + 1) % TOTAL_TICKS);
    }, 100);
    return () => clearInterval(id);
  }, []);

  const activeScene: 0 | 1 | 2 = tick < 42 ? 0 : tick < 86 ? 1 : 2;

  // Scene 0: auto-typing progress
  const typedLen = Math.min(DEMO_QUERY.length, Math.max(0, Math.floor((tick + 2) * 1.4)));
  const typedText = DEMO_QUERY.slice(0, typedLen);
  const aiStep = tick < 20 ? 0 : tick < 27 ? 1 : tick < 33 ? 2 : 3;
  const showAiResult = tick >= 30;

  // Scene 1: staggered address reveal
  const addrTick = Math.max(0, tick - 42);
  const visibleAddrCount =
    activeScene > 1 ? ADDRESS_FIELDS.length : Math.min(ADDRESS_FIELDS.length, Math.floor(addrTick / 5) + 1);

  // Scene 2: route progress & courier cards
  const routeTick = Math.max(0, tick - 86);
  const routeProgressPct = Math.min(100, Math.round((routeTick / 18) * 100));
  const animatedKm = Math.round((routeProgressPct / 100) * 2140);
  const visibleCouriers = Math.min(COURIER_CARDS.length, Math.floor(Math.max(0, routeTick - 8) / 5) + 1);

  const sceneLabels = [
    { id: 0 as const, label: '1. Cari Kopi AI' },
    { id: 1 as const, label: '2. Alamat Disensor' },
    { id: 2 as const, label: '3. Hitung Ongkir & Rute' },
  ];

  return (
    <>
      {/* 1. Comparison Band: What Makes NusaExport Different */}
      <section
        id="keunggulan"
        className="motif-ulos-batak scroll-mt-20 border-t-2 border-[#1c1009] py-20"
      >
        <div className="mx-auto max-w-[1320px] px-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-3xl">
              <span className="mom-pill inline-flex items-center gap-1.5 rounded-full bg-[#23140c] px-3.5 py-1 text-xs font-extrabold uppercase text-[#f0c674]">
                <Sparkles className="h-3.5 w-3.5" />
                Pembeda Utama
              </span>
              <h2 className="font-display mt-3 text-3xl uppercase sm:text-4xl">
                Kenapa NusaExport Beda Dari Marketplace &amp; Web Ekspor Biasa?
              </h2>
            </div>
            <a
              href="#uji-coba"
              className="mom-card-sm inline-flex items-center gap-2 rounded-xl bg-[#d99a4e] px-4 py-2.5 text-xs font-extrabold uppercase text-[#1c1009] transition-colors hover:bg-[#f0c674]"
            >
              Lihat Simulasi Otomatis <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </div>

          <div className="mom-card mt-10 overflow-hidden rounded-2xl bg-[#fffdf8]">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b-2 border-[#1c1009] bg-[#23140c] text-[#fffdf8]">
                    <th className="px-5 py-4 font-display text-xs uppercase tracking-wider">Fitur</th>
                    <th className="px-5 py-4 font-display text-xs uppercase tracking-wider text-[#d5bfa3]">
                      Marketplace Biasa
                    </th>
                    <th className="px-5 py-4 font-display text-xs uppercase tracking-wider text-[#d5bfa3]">
                      Web Ekspor Biasa
                    </th>
                    <th className="bg-[#d99a4e] px-5 py-4 font-display text-xs uppercase tracking-wider text-[#1c1009]">
                      NusaExport
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e2d4bf]">
                  {COMPARISON_ROWS.map((row) => (
                    <tr key={row.feature} className="transition-colors hover:bg-[#f8f2e8]">
                      <td className="px-5 py-3.5 font-bold text-[#1c1009]">{row.feature}</td>
                      <td className="px-5 py-3.5 text-ink-secondary">
                        <span className="inline-flex items-start gap-1.5">
                          <Minus className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#9b2c20]" />
                          {row.market}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-ink-secondary">
                        <span className="inline-flex items-start gap-1.5">
                          <X className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#9b2c20]" />
                          {row.exportWeb}
                        </span>
                      </td>
                      <td className="bg-[#fdf6e7] px-5 py-3.5 font-semibold text-[#1c1009]">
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
          </div>
        </div>
      </section>

      {/* 2. Automatic Looping Animated Walkthrough (no typing required) */}
      <section
        id="uji-coba"
        className="ulos-surface scroll-mt-20 border-t-2 border-[#1c1009] py-20 text-[#fffdf8]"
      >
        <div className="mx-auto max-w-[1320px] px-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-3xl">
              <span className="mom-pill inline-flex items-center gap-1.5 rounded-full bg-[#f0c674] px-3.5 py-1 text-xs font-extrabold uppercase text-[#1c1009]">
                <Compass className="h-3.5 w-3.5" />
                Animasi Alur Otomatis
              </span>
              <h2 className="font-display mt-3 text-3xl uppercase text-[#fffdf8] sm:text-4xl">
                Begini Cara Kerja NusaExport Dalam 15 Detik
              </h2>
              <p className="mt-2 text-sm font-medium text-[#e9d9c3]">
                Cukup tonton alur otomatis di bawah — mulai dari mencari kopi Arabika di Aceh 15 kg sampai ongkir kurir ke Bandung terhitung rapi.
              </p>
            </div>

            <div className="inline-flex flex-wrap gap-1.5 rounded-xl border-2 border-[#1c1009] bg-[#1c1009] p-1">
              {sceneLabels.map((s) => {
                const isActive = activeScene === s.id;
                const isDone = activeScene > s.id;
                return (
                  <span
                    key={s.id}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-extrabold uppercase transition-all duration-300 ${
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
          </div>

          {/* Animated Showcase Console */}
          <div className="mom-card mt-8 overflow-hidden rounded-2xl bg-[#fffdf8] text-[#1c1009]">
            {/* Top Fake Browser Chrome Bar + Loop Progress Bar */}
            <div className="relative flex items-center justify-between gap-3 border-b-2 border-[#1c1009] bg-[#23140c] px-5 py-3 text-xs text-[#f3e6d3]">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#9b2c20]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#d99a4e]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#2e6f40]" />
                <span className="ml-2 font-mono text-[11px] text-[#f0c674]">
                  nusaexport.vercel.app · Pratinjau Otomatis
                </span>
              </div>
              <span className="rounded bg-[#3a2214] px-2 py-0.5 font-mono text-[10px] text-[#f0c674]">
                Memutar otomatis
              </span>
              <div
                aria-hidden="true"
                className="absolute bottom-0 left-0 h-1 bg-[#f0c674] transition-[width] duration-100 ease-linear"
                style={{ width: `${Math.round(((tick + 1) / TOTAL_TICKS) * 100)}%` }}
              />
            </div>

            <div className="grid grid-cols-1 gap-6 p-5 sm:p-7 lg:grid-cols-12">
              {/* Step 1 Panel: Auto-typing AI Coffee Search */}
              <div
                className={`rounded-2xl border-2 p-5 transition-all duration-300 lg:col-span-6 ${
                  activeScene === 0
                    ? 'border-[#d99a4e] bg-[#fdf6e7] shadow-md'
                    : 'border-[#e2d4bf] bg-[#f8f2e8]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase text-[#5c3318]">
                    <Search className="h-4 w-4 text-[#9b2c20]" />
                    Tahap 1 · Pencarian AI Otomatis
                  </span>
                  <span className="rounded bg-[#23140c] px-2 py-0.5 font-mono text-[10px] text-[#f0c674]">
                    {activeScene > 0 || showAiResult ? 'Selesai' : 'Mengetik...'}
                  </span>
                </div>

                {/* Auto-typed Search Input Visual */}
                <div className="mt-3 flex items-center gap-2 rounded-xl border-2 border-[#1c1009] bg-[#fffdf8] px-3.5 py-2.5">
                  <Search className="h-4 w-4 shrink-0 text-[#7a5d47]" />
                  <p className="min-h-[20px] flex-1 font-mono text-xs font-bold text-[#1c1009] sm:text-sm">
                    {activeScene === 0 ? typedText : DEMO_QUERY}
                    {activeScene === 0 && (
                      <span className="ml-0.5 inline-block h-4 w-0.5 animate-pulse bg-[#9b2c20] align-middle" />
                    )}
                  </p>
                  <span className="shrink-0 rounded-lg bg-[#d99a4e] px-2.5 py-1 text-[10px] font-extrabold uppercase text-[#1c1009]">
                    Cari AI
                  </span>
                </div>

                {/* Pipeline Badges */}
                <div className="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                  {[
                    'Khusus kopi ✓',
                    'Arabika · Aceh · 15 kg',
                    'Cek stok asli',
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

                {/* Result Card */}
                <div className="mt-3 rounded-xl border border-[#d99a4e] bg-[#fffdf8] p-3.5 text-xs transition-all duration-300">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="flex items-center gap-1.5 font-extrabold text-[#1c1009]">
                      <AlertTriangle className="h-4 w-4 text-[#9b2c20]" />
                      Arabika Aceh Tengah, Gayo — Gayo Highland Mill
                    </p>
                    <span className="rounded bg-[#f2e4d0] px-2 py-0.5 font-mono text-[10px] font-bold text-[#5c3318]">
                      SCA 86.4
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] font-medium text-[#7a5d47]">
                    Jujur tanpa memaksa: minimal grosir penjual <strong className="text-[#1c1009]">25 kg</strong>, jadi untuk <strong className="text-[#1c1009]">15 kg</strong> sistem menyarankan <strong className="text-[#2e6f40]">pesan Sampel atau genapkan ke 25 kg</strong>.
                  </p>
                </div>
              </div>

              {/* Step 2 Panel: Auto-filled Full Address with Censored Street */}
              <div
                className={`rounded-2xl border-2 p-5 transition-all duration-300 lg:col-span-6 ${
                  activeScene === 1
                    ? 'border-[#d99a4e] bg-[#fdf6e7] shadow-md'
                    : 'border-[#e2d4bf] bg-[#f8f2e8]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase text-[#5c3318]">
                    <MapPin className="h-4 w-4 text-[#9b2c20]" />
                    Tahap 2 · Alamat Lengkap (Tersensor)
                  </span>
                  <span className="inline-flex items-center gap-1 rounded bg-[#23140c] px-2 py-0.5 font-mono text-[10px] text-[#f0c674]">
                    <Lock className="h-3 w-3" /> Privasi Aman
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2">
                  {ADDRESS_FIELDS.map((f, idx) => {
                    const filled = activeScene === 0 ? idx < 2 : idx < visibleAddrCount;
                    return (
                      <div
                        key={f.label}
                        className={`rounded-lg border px-3 py-2 transition-all duration-300 ${
                          f.censored ? 'col-span-2' : ''
                        } ${
                          filled
                            ? f.censored
                              ? 'border-[#9b2c20]/40 bg-[#f9ebe9]'
                              : 'border-[#2e6f40]/35 bg-[#fffdf8]'
                            : 'border-[#e2d4bf] bg-[#fffdf8]/60'
                        }`}
                      >
                        <p className="text-[10px] font-bold uppercase tracking-wide text-[#7a5d47]">
                          {f.label}
                        </p>
                        <p
                          className={`mt-0.5 font-mono text-xs font-bold ${
                            filled
                              ? f.censored
                                ? 'text-[#9b2c20]'
                                : 'text-[#1c1009]'
                              : 'text-[#cbb69b]'
                          }`}
                        >
                          {filled ? f.value : 'Memilih otomatis...'}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Step 3 Panel: Animated Route & Courier Comparison */}
              <div
                className={`rounded-2xl border-2 p-5 transition-all duration-300 lg:col-span-12 ${
                  activeScene === 2
                    ? 'border-[#2e6f40] bg-[#edf6ef] shadow-md'
                    : 'border-[#e2d4bf] bg-[#f8f2e8]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase text-[#1f512d]">
                    <Truck className="h-4 w-4 text-[#2e6f40]" />
                    Tahap 3 · Estimasi Rute &amp; Pilihan Kurir Darat Indonesia
                  </span>
                  <span className="font-mono text-xs font-extrabold text-[#1c1009] tabular-nums">
                    Aceh Tengah → Bandung · ±{activeScene === 2 ? animatedKm.toLocaleString('id-ID') : '2.140'} km
                  </span>
                </div>

                {/* Animated Progress Route Line */}
                <div className="mt-4 flex items-center gap-3">
                  <span className="shrink-0 rounded-md bg-[#23140c] px-2.5 py-1 text-[10px] font-extrabold uppercase text-[#f0c674]">
                    Aceh Tengah
                  </span>
                  <div className="relative h-2.5 flex-1 overflow-hidden rounded-full bg-[#dfd0bc]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#5c3318] via-[#d99a4e] to-[#2e6f40] transition-[width] duration-150 ease-linear"
                      style={{ width: `${activeScene === 2 ? routeProgressPct : 100}%` }}
                    />
                  </div>
                  <span className="shrink-0 rounded-md bg-[#2e6f40] px-2.5 py-1 text-[10px] font-extrabold uppercase text-[#fffdf8]">
                    Coblong, Dago (40135)
                  </span>
                </div>

                {/* Courier Cards */}
                <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                  {COURIER_CARDS.map((c, idx) => {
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
                              Saran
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

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#c9dbc9] pt-3 text-xs">
                  <p className="font-medium text-[#3f210e]">
                    Ilustrasi alur otomatis dengan estimasi 15 kg &amp; alamat tersensor. Untuk hitung ongkir live sesuai alamat asli Anda:
                  </p>
                  <Link
                    href="/marketplace"
                    className="mom-card-sm inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#d99a4e] px-5 py-2.5 text-xs font-extrabold uppercase text-[#1c1009] transition-colors hover:bg-[#f0c674]"
                  >
                    Coba Langsung di Katalog <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
