'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Compass,
  Minus,
  Package,
  Search,
  ShieldAlert,
  Sparkles,
  Truck,
  X,
} from 'lucide-react';
import type { LogisticsQuote, PortRouteOption } from '@/lib/types';
import { formatIdr, formatUsd } from './ui';

interface AiSearchResponse {
  engine: string;
  message: string;
  exactMatchIds: string[];
  alternatives: Array<{
    batchId: string;
    code: string;
    title: string;
    processorName: string;
    mismatches: string[];
  }>;
}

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

const AI_PRESETS = [
  { label: 'Tidak ada yang cocok', query: 'kopi arabica 15kg lampung' },
  { label: 'Cocok persis', query: 'robusta lampung 60kg' },
  { label: 'Uji tolak di luar kopi', query: 'buatkan kode python sorting' },
];

const ROUTE_PRESETS = [
  {
    id: 'id-bdg',
    label: 'Bandung, Indonesia',
    tag: 'Kurir Darat',
    country: 'Indonesia',
    batchId: 'pb-03',
    shippingAddress: {
      streetAddress: 'Jl. Braga No. 10',
      city: 'Bandung',
      province: 'JAWA BARAT',
      postalCode: '40111',
      country: 'Indonesia',
    },
  },
  {
    id: 'de-ber',
    label: 'Berlin, Jerman',
    tag: 'Pelabuhan & Bandara',
    country: 'Germany',
    batchId: 'pb-01',
    shippingAddress: {
      streetAddress: 'Torstrasse 42',
      city: 'Berlin',
      province: 'Berlin',
      postalCode: '10115',
      country: 'Germany',
    },
  },
  {
    id: 'jp-tyo',
    label: 'Tokyo, Jepang',
    tag: 'Ekspor Asia',
    country: 'Japan',
    batchId: 'pb-02',
    shippingAddress: {
      streetAddress: 'Shibuya 1-2-3',
      city: 'Tokyo',
      province: 'Tokyo',
      postalCode: '150-0002',
      country: 'Japan',
    },
  },
  {
    id: 'sg-sin',
    label: 'Singapura',
    tag: 'Ekspor ASEAN',
    country: 'Singapore',
    batchId: 'pb-01',
    shippingAddress: {
      streetAddress: '10 Marina Blvd',
      city: 'Singapore',
      province: 'Central',
      postalCode: '018983',
      country: 'Singapore',
    },
  },
];

const AI_STEPS = [
  'Cek konteks khusus kopi',
  'Pahami varietas, asal & berat',
  'Cocokkan stok asli penjual',
];

const QUOTE_STEPS = [
  'Cari titik koordinat alamat',
  'Hitung jarak nyata (km)',
  'Ambil kurs USD/IDR terbaru',
  'Bandingkan rute & biaya',
];

export default function LiveFeatureSandbox() {
  const [mode, setMode] = useState<'ai-search' | 'shipping'>('ai-search');

  // AI Search state
  const [searchQuery, setSearchQuery] = useState(AI_PRESETS[0].query);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchStage, setSearchStage] = useState(-1);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searchResult, setSearchResult] = useState<AiSearchResponse | null>(null);

  // Live shipping quote state
  const [routePresetId, setRoutePresetId] = useState(ROUTE_PRESETS[0].id);
  const [qtyKg, setQtyKg] = useState<number>(60);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteStage, setQuoteStage] = useState(-1);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [quote, setQuote] = useState<LogisticsQuote | null>(null);
  const [selectedPortId, setSelectedPortId] = useState<string | null>(null);

  // Animate step progress while API runs
  useEffect(() => {
    if (!searchLoading) return;
    setSearchStage(0);
    const t1 = setTimeout(() => setSearchStage(1), 350);
    const t2 = setTimeout(() => setSearchStage(2), 750);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [searchLoading]);

  useEffect(() => {
    if (!quoteLoading) return;
    setQuoteStage(0);
    const t1 = setTimeout(() => setQuoteStage(1), 400);
    const t2 = setTimeout(() => setQuoteStage(2), 850);
    const t3 = setTimeout(() => setQuoteStage(3), 1300);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [quoteLoading]);

  async function runAiSearch(customQuery?: string) {
    const q = (customQuery ?? searchQuery).trim();
    setSearchQuery(q);
    if (q.length < 3) {
      setSearchError('Masukkan minimal 3 karakter.');
      return;
    }
    setSearchLoading(true);
    setSearchError(null);
    setSearchResult(null);
    try {
      const res = await fetch('/api/marketplace/ai-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSearchError(data.error || 'Pencarian ditolak.');
      } else {
        setSearchResult(data as AiSearchResponse);
      }
      setSearchStage(AI_STEPS.length);
    } catch {
      setSearchError('Gagal menghubungi server. Silakan coba lagi.');
    } finally {
      setSearchLoading(false);
    }
  }

  async function runQuoteDemo(overridePresetId?: string, overrideQty?: number) {
    const preset = ROUTE_PRESETS.find((r) => r.id === (overridePresetId ?? routePresetId)) || ROUTE_PRESETS[0];
    const weight = overrideQty ?? qtyKg;
    const isSample = weight === 1;
    setQuoteLoading(true);
    setQuoteError(null);
    setQuote(null);
    try {
      const res = await fetch('/api/marketplace/quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: [{ batchId: preset.batchId, qtyKg: weight, orderType: isSample ? 'SAMPLE' : 'BULK' }],
          destinationCountry: preset.country,
          incoterms: 'CIF',
          priority: 'BALANCED',
          shippingAddress: preset.shippingAddress,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setQuoteError(data.error || 'Gagal menghitung ongkir.');
      } else if (data.quote) {
        const q = data.quote as LogisticsQuote;
        setQuote(q);
        setSelectedPortId(q.selectedPortId || q.portOptions?.[0]?.id || null);
      }
      setQuoteStage(QUOTE_STEPS.length);
    } catch {
      setQuoteError('Gagal menghitung rute. Silakan coba lagi.');
    } finally {
      setQuoteLoading(false);
    }
  }

  const activePreset = ROUTE_PRESETS.find((r) => r.id === routePresetId) || ROUTE_PRESETS[0];
  const isDomesticQuote = activePreset.country === 'Indonesia';
  const activePort: PortRouteOption | undefined =
    quote?.portOptions?.find((p) => p.id === selectedPortId) || quote?.portOptions?.[0];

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
              Coba Langsung di Bawah <ArrowRight className="h-3.5 w-3.5" />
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

      {/* 2. Interactive Live Trial Sandbox (Real Backend APIs) */}
      <section
        id="uji-coba"
        className="ulos-surface scroll-mt-20 border-t-2 border-[#1c1009] py-20 text-[#fffdf8]"
      >
        <div className="mx-auto max-w-[1320px] px-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-3xl">
              <span className="mom-pill inline-flex items-center gap-1.5 rounded-full bg-[#f0c674] px-3.5 py-1 text-xs font-extrabold uppercase text-[#1c1009]">
                <Compass className="h-3.5 w-3.5" />
                Uji Coba Live · Tanpa Daftar
              </span>
              <h2 className="font-display mt-3 text-3xl uppercase text-[#fffdf8] sm:text-4xl">
                Rasakan Langsung Fitur Pintar NusaExport
              </h2>
              <p className="mt-2 text-sm font-medium text-[#e9d9c3]">
                Bukan animasi simulasi kosong — setiap tombol di bawah memanggil AI &amp; data ongkir nyata dari server kami.
              </p>
            </div>

            <div className="inline-flex rounded-xl border-2 border-[#1c1009] bg-[#1c1009] p-1">
              <button
                type="button"
                onClick={() => setMode('ai-search')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-extrabold uppercase transition-all ${
                  mode === 'ai-search'
                    ? 'bg-[#d99a4e] text-[#1c1009]'
                    : 'text-[#e9d9c3] hover:text-[#f0c674]'
                }`}
              >
                <Search className="h-3.5 w-3.5" />
                Cari Kopi AI
              </button>
              <button
                type="button"
                onClick={() => setMode('shipping')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-extrabold uppercase transition-all ${
                  mode === 'shipping'
                    ? 'bg-[#d99a4e] text-[#1c1009]'
                    : 'text-[#e9d9c3] hover:text-[#f0c674]'
                }`}
              >
                <Truck className="h-3.5 w-3.5" />
                Cek Ongkir &amp; Rute
              </button>
            </div>
          </div>

          <div className="mom-card mt-8 rounded-2xl bg-[#fffdf8] p-5 text-[#1c1009] sm:p-7">
            {mode === 'ai-search' ? (
              <div className="animate-fade-rise space-y-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-[#5c3318]">Coba contoh cepat:</span>
                  {AI_PRESETS.map((p) => (
                    <button
                      key={p.query}
                      type="button"
                      disabled={searchLoading}
                      onClick={() => runAiSearch(p.query)}
                      className="rounded-full border border-[#c8b295] bg-[#f8f2e8] px-3 py-1 text-xs font-semibold text-[#3f210e] transition-all hover:border-[#9b2c20] hover:bg-[#f2e4d0] disabled:opacity-50"
                    >
                      {p.label}: <span className="font-mono text-[11px]">&ldquo;{p.query}&rdquo;</span>
                    </button>
                  ))}
                </div>

                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7a5d47]" />
                    <input
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') runAiSearch();
                      }}
                      placeholder='Contoh: "kopi arabica 15kg lampung" atau "robusta lampung 60kg"'
                      className="w-full rounded-xl border-2 border-[#c8b295] bg-[#f8f2e8] py-3 pl-10 pr-4 text-sm font-medium text-[#1c1009] focus:border-[#5c3318] focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={searchLoading}
                    onClick={() => runAiSearch()}
                    className="mom-card-sm inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#d99a4e] px-6 py-3 text-xs font-extrabold uppercase text-[#1c1009] transition-colors hover:bg-[#f0c674] disabled:opacity-60"
                  >
                    <Sparkles className="h-4 w-4" />
                    {searchLoading ? 'Memproses AI...' : 'Jalankan Uji Coba'}
                  </button>
                </div>

                {/* Animated Live Step Rail */}
                {(searchLoading || searchStage >= 0) && (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {AI_STEPS.map((label, idx) => {
                      const done = searchStage > idx || (!searchLoading && searchStage >= AI_STEPS.length);
                      const active = searchLoading && searchStage === idx;
                      return (
                        <div
                          key={label}
                          className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-all duration-300 ${
                            done
                              ? 'border-[#2e6f40]/40 bg-[#edf6ef] text-[#1f512d]'
                              : active
                              ? 'border-[#d99a4e] bg-[#fdf6e7] text-[#3f210e] shadow-sm'
                              : 'border-[#e2d4bf] bg-[#f8f2e8] text-[#7a5d47]'
                          }`}
                        >
                          {done ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2e6f40]" />
                          ) : (
                            <span
                              className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                                active ? 'animate-ping bg-[#d99a4e]' : 'bg-[#cbb69b]'
                              }`}
                            />
                          )}
                          <span>{label}</span>
                        </div>
                      );
                    })}
                  </div>
                )}

                {searchError && (
                  <div className="animate-pop-in flex items-start gap-3 rounded-xl border-2 border-[#9b2c20] bg-[#f9ebe9] p-4 text-sm text-[#7f2016]">
                    <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
                    <div>
                      <p className="font-extrabold uppercase text-xs tracking-wide">
                        Ditolak oleh Guard Domain Khusus Kopi
                      </p>
                      <p className="mt-1 font-medium">{searchError}</p>
                    </div>
                  </div>
                )}

                {searchResult && (
                  <div
                    className={`animate-pop-in rounded-xl border-2 p-4 ${
                      searchResult.exactMatchIds.length > 0
                        ? 'border-[#2e6f40] bg-[#edf6ef]'
                        : 'border-[#d99a4e] bg-[#fdf6e7]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="flex items-center gap-2 text-sm font-extrabold text-[#1c1009]">
                        {searchResult.exactMatchIds.length > 0 ? (
                          <CheckCircle2 className="h-5 w-5 text-[#2e6f40]" />
                        ) : (
                          <AlertTriangle className="h-5 w-5 text-[#9b2c20]" />
                        )}
                        {searchResult.message}
                      </p>
                      <span className="rounded bg-[#23140c] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#f0c674]">
                        {searchResult.engine}
                      </span>
                    </div>

                    {searchResult.exactMatchIds.length === 0 && searchResult.alternatives.length > 0 && (
                      <div className="mt-3 grid grid-cols-1 gap-2.5 border-t border-[#e2c693] pt-3 md:grid-cols-3">
                        {searchResult.alternatives.map((alt) => (
                          <div
                            key={alt.batchId}
                            className="rounded-lg border border-[#e2c693] bg-[#fffdf8] p-3 text-xs"
                          >
                            <p className="font-bold text-[#1c1009]">{alt.title}</p>
                            <p className="text-[11px] text-ink-secondary">{alt.processorName}</p>
                            <p className="mt-1.5 text-[11px] font-medium text-[#9b2c20]">
                              Beda di: {alt.mismatches.join(' · ')}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="animate-fade-rise space-y-5">
                <div className="grid grid-cols-1 gap-3 lg:grid-cols-12 lg:items-end">
                  <div className="lg:col-span-7">
                    <p className="mb-2 text-xs font-bold text-[#5c3318]">Pilih tujuan uji coba:</p>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {ROUTE_PRESETS.map((r) => (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => {
                            setRoutePresetId(r.id);
                            setQuote(null);
                            setQuoteError(null);
                          }}
                          className={`rounded-xl border-2 px-3 py-2 text-left transition-all ${
                            routePresetId === r.id
                              ? 'border-[#1c1009] bg-[#f0c674] text-[#1c1009]'
                              : 'border-[#dfd0bc] bg-[#f8f2e8] text-[#3f210e] hover:border-[#d99a4e]'
                          }`}
                        >
                          <p className="text-xs font-extrabold">{r.label}</p>
                          <p className="text-[10px] font-semibold opacity-75">{r.tag}</p>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="lg:col-span-3">
                    <p className="mb-2 text-xs font-bold text-[#5c3318]">Berat pesanan:</p>
                    <div className="grid grid-cols-3 gap-1.5">
                      {[
                        { kg: 1, label: '1 kg' },
                        { kg: 60, label: '60 kg' },
                        { kg: 500, label: '500 kg' },
                      ].map((w) => (
                        <button
                          key={w.kg}
                          type="button"
                          onClick={() => setQtyKg(w.kg)}
                          className={`rounded-xl border-2 py-2.5 font-mono text-xs font-bold transition-all ${
                            qtyKg === w.kg
                              ? 'border-[#1c1009] bg-[#23140c] text-[#f0c674]'
                              : 'border-[#dfd0bc] bg-[#f8f2e8] text-[#3f210e]'
                          }`}
                        >
                          {w.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={quoteLoading}
                    onClick={() => runQuoteDemo()}
                    className="mom-card-sm inline-flex items-center justify-center gap-2 rounded-xl bg-[#d99a4e] px-5 py-3 text-xs font-extrabold uppercase text-[#1c1009] transition-colors hover:bg-[#f0c674] disabled:opacity-60 lg:col-span-2"
                  >
                    <Package className="h-4 w-4" />
                    {quoteLoading ? 'Menghitung...' : 'Hitung Rute'}
                  </button>
                </div>

                {/* Animated Live Logistics Step Rail */}
                {(quoteLoading || quoteStage >= 0) && (
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {QUOTE_STEPS.map((label, idx) => {
                      const done = quoteStage > idx || (!quoteLoading && quoteStage >= QUOTE_STEPS.length);
                      const active = quoteLoading && quoteStage === idx;
                      return (
                        <div
                          key={label}
                          className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-[11px] font-semibold transition-all duration-300 ${
                            done
                              ? 'border-[#2e6f40]/40 bg-[#edf6ef] text-[#1f512d]'
                              : active
                              ? 'border-[#d99a4e] bg-[#fdf6e7] text-[#3f210e] shadow-sm'
                              : 'border-[#e2d4bf] bg-[#f8f2e8] text-[#7a5d47]'
                          }`}
                        >
                          {done ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2e6f40]" />
                          ) : (
                            <span
                              className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                                active ? 'animate-ping bg-[#d99a4e]' : 'bg-[#cbb69b]'
                              }`}
                            />
                          )}
                          <span>{label}</span>
                        </div>
                      );
                    })}
                  </div>
                )}

                {quoteError && (
                  <div className="animate-pop-in rounded-xl border-2 border-[#9b2c20] bg-[#f9ebe9] p-4 text-xs font-semibold text-[#7f2016]">
                    {quoteError}
                  </div>
                )}

                {quote && (
                  <div className="animate-pop-in space-y-4 rounded-xl border-2 border-[#1c1009] bg-[#f8f2e8] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d9c7af] pb-3 text-xs">
                      <div>
                        <p className="font-extrabold text-[#1c1009]">
                          {quote.originPort} → {activePort?.portName || quote.destinationPort}
                          {quote.distanceKm ? ` (${quote.distanceKm.toLocaleString('id-ID')} km)` : ''}
                        </p>
                        <p className="text-[11px] text-ink-secondary">
                          Kurs live: Rp{quote.fxRateIdr.toLocaleString('id-ID')}/USD · {quote.tariffScheme}
                        </p>
                      </div>
                      <span className="rounded bg-[#23140c] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#f0c674]">
                        {quote.estimationSource}
                      </span>
                    </div>

                    {quote.portOptions && quote.portOptions.length > 0 && (
                      <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 lg:grid-cols-4">
                        {quote.portOptions.map((opt) => {
                          const active = (selectedPortId || quote.selectedPortId) === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setSelectedPortId(opt.id)}
                              className={`rounded-xl border-2 p-3 text-left transition-all ${
                                active
                                  ? 'border-[#2e6f40] bg-[#edf6ef]'
                                  : 'border-[#dfd0bc] bg-[#fffdf8] hover:border-[#d99a4e]'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-1">
                                <span className="text-xs font-extrabold text-[#1c1009]">{opt.portName}</span>
                                {opt.recommended && (
                                  <span className="shrink-0 rounded bg-[#d99a4e] px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-[#1c1009]">
                                    Saran
                                  </span>
                                )}
                              </div>
                              <p className="mt-1 text-[10px] font-semibold text-ink-secondary">
                                {opt.carrierLabel} · ETA {opt.etaDays} hari
                              </p>
                              <p className="mt-2 font-mono text-sm font-extrabold text-[#1c1009] tabular-nums">
                                {isDomesticQuote
                                  ? formatIdr(opt.totalPayableUsd * quote.fxRateIdr)
                                  : formatUsd(opt.totalPayableUsd)}
                              </p>
                              <p className="font-mono text-[10px] text-ink-secondary tabular-nums">
                                Ongkir:{' '}
                                {isDomesticQuote
                                  ? formatIdr((opt.freightUsd + opt.lastMileUsd) * quote.fxRateIdr)
                                  : formatUsd(opt.freightUsd + opt.lastMileUsd)}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
                      <p className="max-w-2xl text-ink-secondary">{quote.rationale}</p>
                      <Link
                        href="/marketplace"
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#23140c] px-4 py-2 text-xs font-extrabold uppercase text-[#f0c674] hover:bg-[#3f210e]"
                      >
                        Buka Katalog Lengkap <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
