'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Bot, Check, Clock, Copy, MapPin, MessageSquare, ShieldCheck, Star, TicketPercent } from 'lucide-react';
import { getProductStarRating } from '@/lib/ai-labels';
import type { ProcessedBatch, ProductReview, Voucher } from '@/lib/types';
import CoffeeBeanLogo from './CoffeeBeanLogo';
import { LanguageToggle, useLang } from './LanguageProvider';
import { formatIdr, formatUsd } from './ui';

interface StorefrontProps {
  seller: {
    id: string;
    name: string;
    organization: string;
    region: string;
    businessAddress?: string;
    storeHours?: string;
    aiAutoReply?: boolean;
    bio?: string;
    verified?: boolean;
    bankName?: string;
  };
  batches: ProcessedBatch[];
  reviews: ProductReview[];
  vouchers?: Voucher[];
  avgRating: string | null;
  fxRate?: number;
}

export default function SellerStorefrontClient({
  seller,
  batches,
  reviews,
  vouchers = [],
  avgRating,
  fxRate = 16250,
}: StorefrontProps) {
  const { lang, t } = useLang();
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  function claimVoucher(code: string) {
    try {
      navigator.clipboard?.writeText(code);
      window.localStorage.setItem('nusaexport_claimed_voucher_last', code);
    } catch {
      // Ignore clipboard failures
    }
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2400);
  }

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <header className="sticky top-0 z-30 border-b border-[#1c1009] bg-roast/95 text-[#fffdf8] backdrop-blur-md">
        <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-4 px-6 py-3.5">
          <Link href="/" className="flex items-center gap-2">
            <CoffeeBeanLogo className="h-8 w-8 shrink-0" />
            <span className="font-display text-base uppercase tracking-tight">NusaExport</span>
          </Link>
          <div className="flex items-center gap-2.5">
            <LanguageToggle compact />
            <Link
              href="/marketplace"
              className="inline-flex items-center gap-1.5 rounded-lg bg-caramel px-3.5 py-2 text-xs font-semibold text-roast hover:bg-crema"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> {t('Kembali ke Katalog', 'Back to Catalog')}
            </Link>
          </div>
        </div>
      </header>
      <div className="batik-band" aria-hidden="true" />

      <main className="motif-batik-kawung mx-auto max-w-[1280px] px-6 py-8">
        <section className="mom-card rounded-2xl bg-[#fffdf8] p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl uppercase text-[#1c1009] sm:text-3xl">
                  {seller.organization || seller.name}
                </h1>
                {seller.verified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-bold text-white">
                    <ShieldCheck className="h-3.5 w-3.5" /> {t('Terverifikasi', 'Verified')}
                  </span>
                )}
              </div>
              <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-ink-secondary">
                <MapPin className="h-4 w-4 shrink-0 text-caramel" />
                <span>{seller.region} · {t('Penanggung jawab:', 'Contact:')} {seller.name}</span>
              </p>
              {seller.businessAddress && (
                <p className="mt-1.5 rounded-lg border border-border bg-canvas px-3 py-2 text-xs text-ink">
                  <strong className="text-ink-secondary">{t('Alamat Lengkap Toko:', 'Full Store Address:')}</strong>{' '}
                  {seller.businessAddress}
                </p>
              )}
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-ink-secondary">
                {seller.storeHours && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-border bg-canvas px-2.5 py-1">
                    <Clock className="h-3.5 w-3.5 text-caramel" /> {seller.storeHours}
                  </span>
                )}
                {seller.aiAutoReply !== false && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-accent/25 bg-accent-soft px-2.5 py-1 font-medium text-accent">
                    <Bot className="h-3.5 w-3.5" /> {t('Didukung Asisten Chat NusaAI', 'NusaAI Store Assistant Active')}
                  </span>
                )}
              </div>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-secondary">
                {seller.bio ||
                  t(
                    'Penjual resmi kopi asli Indonesia di NusaExport.',
                    'Official Indonesian coffee producer on NusaExport.'
                  )}
              </p>
            </div>

            <div className="flex gap-3">
              <div className="rounded-xl border border-border bg-canvas px-4 py-3 text-center">
                <p className="font-mono text-xl font-extrabold text-ink">{batches.length}</p>
                <p className="text-[11px] text-ink-muted">{t('Produk Siap', 'Ready Listings')}</p>
              </div>
              <div className="rounded-xl border border-border bg-canvas px-4 py-3 text-center">
                <p className="flex items-center justify-center gap-1 font-mono text-xl font-extrabold text-[#9b2c20]">
                  <Star className="h-4 w-4 fill-caramel text-caramel" />
                  {avgRating ?? '—'}
                </p>
                <p className="text-[11px] text-ink-muted">
                  {reviews.length} {t('Ulasan', 'Reviews')}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <Link
              href={`/dashboard?tab=chat&partnerId=${encodeURIComponent(seller.id)}&draft=${encodeURIComponent(
                lang === 'en'
                  ? `Hi ${seller.organization || seller.name}, I would like to ask about your coffee stock.`
                  : `Halo ${seller.organization || seller.name}, saya ingin bertanya soal stok kopi.`
              )}`}
              className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-white hover:bg-accent-hover"
            >
              <MessageSquare className="h-3.5 w-3.5" /> {t('Chat Penjual', 'Chat Seller')}
            </Link>
            {seller.bankName && (
              <p className="inline-block rounded-lg border border-caramel/40 bg-[#f2e4d0] px-3 py-1.5 text-xs font-medium text-[#3f210e]">
                {t(
                  `Mendukung Transfer Bank (${seller.bankName}). Nomor rekening lengkap ditampilkan otomatis setelah pesanan & stok dikonfirmasi.`,
                  `Supports Bank Transfer (${seller.bankName}). Full account number is shared automatically once order & stock are confirmed.`
                )}
              </p>
            )}
          </div>

          {/* Shopee-style Claimable Store Vouchers */}
          {vouchers.length > 0 && (
            <div className="mt-5 rounded-xl border border-accent/25 bg-accent-soft/45 p-4">
              <p className="flex items-center gap-1.5 text-xs font-bold text-accent">
                <TicketPercent className="h-4 w-4" />
                {t('Voucher Toko Tersedia — Klik Klaim untuk Dipakai di Keranjang', 'Active Store Vouchers — Click to Claim & Use at Checkout')}
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {vouchers.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => claimVoucher(v.code)}
                    className="inline-flex items-center gap-2 rounded-lg border border-dashed border-accent bg-white px-3 py-2 text-left text-xs hover:bg-[#fdf6e7]"
                  >
                    <div>
                      <p className="font-mono font-bold text-accent">
                        {v.code} · {v.discountType === 'PERCENT' ? `-${v.discountValue}%` : `-${formatUsd(v.discountValue)}`}
                      </p>
                      <p className="text-[10px] text-ink-secondary">
                        {v.description} (Min. {v.minQtyKg || 1} kg · {t('Sisa', 'Left')} {v.maxUses - v.usedCount})
                      </p>
                    </div>
                    {copiedCode === v.code ? (
                      <span className="inline-flex items-center gap-1 rounded bg-accent px-2 py-0.5 text-[10px] font-bold text-white">
                        <Check className="h-3 w-3" /> {t('Disalin', 'Copied')}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded border border-accent/40 px-2 py-0.5 text-[10px] font-bold text-accent">
                        <Copy className="h-3 w-3" /> {t('Klaim', 'Claim')}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className="mt-8">
          <h2 className="font-display text-lg uppercase text-ink">
            {t(`Koleksi Kopi ${seller.organization}`, `${seller.organization} Coffee Collection`)}
          </h2>
          {batches.length === 0 ? (
            <p className="mt-4 rounded-xl border border-dashed border-border bg-surface p-8 text-center text-sm text-ink-secondary">
              {t('Belum ada stok aktif saat ini.', 'No active listings at the moment.')}
            </p>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {batches.map((b) => {
                const starInfo = getProductStarRating(b, reviews);
                return (
                <article key={b.id} className="overflow-hidden rounded-2xl border border-border bg-surface">
                  <Link href={`/product/${b.id}`} className="block relative aspect-[16/9] w-full overflow-hidden bg-[#2e1a10]">
                    <img
                      src={b.imageUrl || '/images/slide-mill.jpg'}
                      alt={`${b.variety} ${b.region}`}
                      className="block h-full w-full object-cover object-center transition duration-300 hover:scale-105"
                    />
                  </Link>
                  <div className="p-4">
                    <Link href={`/product/${b.id}`} className="block text-base font-semibold text-ink hover:text-accent">
                      {b.variety} {b.region}
                    </Link>
                    <div className="mt-1 flex items-center justify-between gap-2 text-xs text-ink-secondary">
                      <span className="truncate">{seller.organization} · {b.processMethod}</span>
                      <span className="inline-flex shrink-0 items-center gap-1 font-mono text-xs font-bold text-ink">
                        <Star className="h-3.5 w-3.5 fill-caramel text-caramel" />
                        {starInfo.formatted}
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap items-baseline justify-between gap-1">
                      <div>
                        <p className="font-mono text-sm font-bold text-ink">
                          {formatIdr(b.unitPriceUsd * fxRate)}/kg
                        </p>
                        <p className="font-mono text-xs font-semibold text-accent">
                          {formatUsd(b.unitPriceUsd)}/kg
                        </p>
                      </div>
                      <span className="font-mono text-[11px] text-ink-muted">
                        {t('Stok', 'Stock')} {b.availableKg.toLocaleString(lang === 'en' ? 'en-US' : 'id-ID')} kg
                      </span>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <Link
                        href={`/product/${b.id}`}
                        className="rounded-lg bg-accent py-2 text-center text-xs font-semibold text-white hover:bg-accent-hover"
                      >
                        {t('Detail Produk', 'Product Page')}
                      </Link>
                      <Link
                        href={`/marketplace?search=${encodeURIComponent(`${b.variety} ${b.region}`)}`}
                        className="rounded-lg border border-border bg-canvas py-2 text-center text-xs font-semibold text-ink hover:border-caramel"
                      >
                        {t('Buka di Katalog', 'In Catalog')}
                      </Link>
                    </div>
                  </div>
                </article>
                );
              })}
            </div>
          )}
        </section>

        <section className="mt-8">
          <h2 className="font-display text-lg uppercase text-ink">
            {t(`Ulasan Pembeli (${reviews.length})`, `Buyer Reviews (${reviews.length})`)}
          </h2>
          {reviews.length === 0 ? (
            <p className="mt-3 rounded-xl border border-border bg-surface p-6 text-xs text-ink-secondary">
              {t('Belum ada ulasan untuk toko ini.', 'No reviews for this store yet.')}
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {reviews.map((r) => (
                <div key={r.id} className="rounded-xl border border-border bg-surface p-4 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold text-ink">{r.buyerName}</p>
                    <p className="font-mono text-[#9b2c20]">
                      {'★'.repeat(r.rating)}
                      {'☆'.repeat(5 - r.rating)}
                    </p>
                  </div>
                  <p className="mt-1.5 text-ink-secondary">{r.comment}</p>
                  {r.sellerReply && (
                    <div className="mt-2.5 rounded-lg border-l-2 border-accent bg-canvas px-3 py-2">
                      <p className="text-[11px] font-bold text-accent">{t('Balasan Penjual:', 'Seller Reply:')}</p>
                      <p className="mt-0.5 text-ink-secondary">{r.sellerReply}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
