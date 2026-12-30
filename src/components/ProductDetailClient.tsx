'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Check,
  Clock,
  Copy,
  MapPin,
  MessageSquare,
  Minus,
  Package,
  Plus,
  Share2,
  ShieldCheck,
  ShoppingCart,
  Star,
  Store,
  TicketPercent,
  Zap,
} from 'lucide-react';
import { getProductStarRating } from '@/lib/ai-labels';
import CoffeeBeanLogo from './CoffeeBeanLogo';
import { LanguageToggle, useLang } from './LanguageProvider';
import { formatIdr, formatKg, formatUsd } from './ui';
import type { PackagingVariant, ProcessedBatch, ProductReview, Voucher } from '@/lib/types';

const DEFAULT_VARIANTS: PackagingVariant[] = [
  { id: 'var-jute-25', label: 'Karung Goni 25 kg (Standard)', bagKg: 25, bagType: 'JUTE', priceMultiplier: 1.0 },
  { id: 'var-grainpro-60', label: 'GrainPro Hermetic 60 kg (Export)', bagKg: 60, bagType: 'GRAINPRO', priceMultiplier: 1.03 },
  { id: 'var-vacuum-10', label: 'Vacuum Sealed 10 kg (Specialty)', bagKg: 10, bagType: 'VACUUM', priceMultiplier: 1.07 },
];

interface Props {
  batch: ProcessedBatch;
  seller: {
    id: string;
    name: string;
    organization: string;
    region: string;
    businessAddress?: string;
    storeHours?: string;
    aiAutoReply?: boolean;
    bio: string;
    verified: boolean;
  };
  reviews: ProductReview[];
  vouchers: Voucher[];
  relatedBatches: ProcessedBatch[];
  soldKg: number;
  fxRate?: number;
}

export default function ProductDetailClient({
  batch,
  seller,
  reviews,
  vouchers,
  relatedBatches,
  soldKg,
  fxRate: initialFxRate = 16250,
}: Props) {
  const router = useRouter();
  const { lang, t } = useLang();
  const gallery = useMemo(() => {
    const raw = batch.galleryUrls && batch.galleryUrls.length > 0 ? batch.galleryUrls : [batch.imageUrl];
    return Array.from(new Set([batch.imageUrl, ...raw]));
  }, [batch.galleryUrls, batch.imageUrl]);

  const variants = batch.packagingVariants && batch.packagingVariants.length > 0 ? batch.packagingVariants : DEFAULT_VARIANTS;

  const [activePhoto, setActivePhoto] = useState(gallery[0]);
  const [selectedVariant, setSelectedVariant] = useState<PackagingVariant>(variants[0]);
  const [orderMode, setOrderMode] = useState<'BULK' | 'SAMPLE'>('BULK');
  const [qty, setQty] = useState<number>(batch.minOrderKg);
  const [userId, setUserId] = useState<string>('guest');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [fxRate, setFxRate] = useState<number>(initialFxRate);
  const [toast, setToast] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/state', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.fx?.rate) setFxRate(Number(d.fx.rate));
        if (d?.currentUser?.id) {
          setUserId(d.currentUser.id);
          setIsLoggedIn(true);
        }
      })
      .catch(() => {});
  }, []);

  function flash(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  }

  const tierDiscountPct = useMemo(() => {
    if (orderMode === 'SAMPLE') return 0;
    let d = 0;
    for (const tier of batch.wholesaleTiers) {
      if (qty >= tier.minKg && tier.discountPct > d) d = tier.discountPct;
    }
    return d;
  }, [batch.wholesaleTiers, orderMode, qty]);

  const unitPrice = useMemo(() => {
    if (orderMode === 'SAMPLE') {
      return batch.samplePriceUsd ?? Math.max(12, Math.round(batch.unitPriceUsd * 2.2));
    }
    const base = batch.unitPriceUsd * (selectedVariant?.priceMultiplier || 1);
    return Number((base * (1 - tierDiscountPct / 100)).toFixed(2));
  }, [batch.samplePriceUsd, batch.unitPriceUsd, orderMode, selectedVariant, tierDiscountPct]);

  const subtotalUsd = Number((unitPrice * qty).toFixed(2));

  const ratingHistogram = useMemo(() => {
    const counts = [0, 0, 0, 0, 0];
    for (const r of reviews) {
      const idx = Math.max(1, Math.min(5, Math.round(r.rating))) - 1;
      counts[idx] += 1;
    }
    return counts;
  }, [reviews]);

  const starInfo = useMemo(() => getProductStarRating(batch, reviews), [batch, reviews]);
  const avgRating = starInfo.formatted;

  function addToUserCart(openCartImmediately: boolean) {
    if (!isLoggedIn) {
      router.push(`/login?next=${encodeURIComponent(`/product/${batch.id}`)}`);
      return;
    }
    try {
      const cartKey = `nusaexport_cart_v2_${userId}`;
      const sampleKey = `nusaexport_samples_v2_${userId}`;
      const prevCart: Record<string, number> = JSON.parse(window.localStorage.getItem(cartKey) || '{}');
      const prevSamples: Record<string, boolean> = JSON.parse(window.localStorage.getItem(sampleKey) || '{}');
      prevCart[batch.id] = qty;
      if (orderMode === 'SAMPLE') prevSamples[batch.id] = true;
      else delete prevSamples[batch.id];
      window.localStorage.setItem(cartKey, JSON.stringify(prevCart));
      window.localStorage.setItem(sampleKey, JSON.stringify(prevSamples));
    } catch {
      // Ignore storage quota errors
    }
    if (openCartImmediately) {
      router.push('/marketplace?openCart=1');
    } else {
      flash(
        t(
          `${qty} kg ${batch.variety} ditambahkan ke keranjang!`,
          `${qty} kg ${batch.variety} added to your cart!`
        )
      );
    }
  }

  function claimVoucher(code: string) {
    try {
      navigator.clipboard?.writeText(code);
      window.localStorage.setItem(`nusaexport_claimed_voucher_${userId}`, code);
    } catch {
      // Ignore clipboard failures
    }
    setCopiedCode(code);
    flash(
      t(
        `Voucher ${code} diklaim & otomatis siap dipakai saat checkout!`,
        `Voucher ${code} claimed & ready to apply at checkout!`
      )
    );
    setTimeout(() => setCopiedCode(null), 2500);
  }

  function shareProductUrl() {
    const url = typeof window !== 'undefined' ? window.location.href : '';
    try {
      navigator.clipboard?.writeText(url);
      flash(t('Tautan produk disalin! Bagikan ke WhatsApp atau email.', 'Product link copied!'));
    } catch {
      flash(url);
    }
  }

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <header className="sticky top-0 z-30 border-b border-border bg-[#2e1a10]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2 text-white">
              <CoffeeBeanLogo className="h-7 w-7" />
              <span className="font-display text-base tracking-tight">NusaExport</span>
            </Link>
            <Link
              href="/marketplace"
              className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-[#f2e4d0] hover:bg-white/20"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> {t('Katalog', 'Catalog')}
            </Link>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={shareProductUrl}
              className="inline-flex items-center gap-1 rounded-lg border border-white/20 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-white/10"
            >
              <Share2 className="h-3.5 w-3.5" /> {t('Bagikan', 'Share')}
            </button>
            <LanguageToggle />
            <Link
              href={isLoggedIn ? '/marketplace?openCart=1' : '/login'}
              className="inline-flex items-center gap-1.5 rounded-lg bg-caramel px-3 py-1.5 text-xs font-bold text-[#2e1a10] hover:bg-crema"
            >
              <ShoppingCart className="h-3.5 w-3.5" /> {t('Keranjang', 'Cart')}
            </Link>
          </div>
        </div>
      </header>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl border border-caramel/40 bg-[#2e1a10] px-4 py-3 text-xs font-semibold text-white shadow-xl">
          {toast}
        </div>
      )}

      <main className="mx-auto max-w-6xl space-y-8 px-4 py-6 sm:px-6">
        {/* Breadcrumb */}
        <nav className="flex flex-wrap items-center gap-1.5 text-xs text-ink-muted">
          <Link href="/" className="hover:text-ink">NusaExport</Link>
          <span>/</span>
          <Link href="/marketplace" className="hover:text-ink">{t('Katalog Kopi', 'Coffee Catalog')}</Link>
          <span>/</span>
          <span className="font-medium text-ink">{batch.variety} {batch.region}</span>
        </nav>

        {/* Main 2-column Product Showcase (Shopee / Tokopedia PDP Layout) */}
        <section className="grid grid-cols-1 gap-8 rounded-2xl border border-border bg-surface p-5 shadow-sm lg:grid-cols-12 lg:p-7">
          {/* Left: Multi-photo gallery */}
          <div className="space-y-3 lg:col-span-5">
            <div className="relative aspect-[16/11] w-full overflow-hidden rounded-xl border border-border bg-[#2e1a10]">
              <img
                src={activePhoto}
                alt={`${batch.variety} ${batch.region}`}
                className="h-full w-full object-cover"
              />
              {batch.verifiedListing && (
                <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-1 text-[11px] font-semibold text-white">
                  <ShieldCheck className="h-3.5 w-3.5" /> {t('Terverifikasi', 'Verified')}
                </span>
              )}
            </div>
            {gallery.length > 1 && (
              <div className="grid grid-cols-4 gap-2">
                {gallery.map((url, idx) => (
                  <button
                    key={`${url}-${idx}`}
                    type="button"
                    onClick={() => setActivePhoto(url)}
                    className={`aspect-[16/10] overflow-hidden rounded-lg border-2 transition ${
                      activePhoto === url ? 'border-caramel ring-2 ring-caramel/30' : 'border-border opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img src={url} alt={`Preview ${idx + 1}`} className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}

            {/* Seller mini card with full Store Address & Operating Hours */}
            <div className="space-y-2 rounded-xl border border-border bg-canvas p-3.5">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-xs font-bold text-ink">
                    <Store className="h-3.5 w-3.5 shrink-0 text-caramel" />
                    <span className="truncate">{seller.organization}</span>
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 text-[11px] text-ink-secondary">
                    <MapPin className="h-3 w-3 shrink-0" /> {seller.region}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1.5">
                  <Link
                    href={`/seller/${seller.id}`}
                    className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-[11px] font-semibold text-ink hover:border-caramel"
                  >
                    {t('Kunjungi Toko', 'Visit Store')}
                  </Link>
                  <Link
                    href={`/dashboard?tab=chat&partnerId=${encodeURIComponent(seller.id)}&batchId=${encodeURIComponent(batch.id)}`}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#3f210e] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#5c3318]"
                  >
                    <MessageSquare className="h-3 w-3" /> {t('Chat', 'Chat')}
                  </Link>
                </div>
              </div>
              {seller.businessAddress && (
                <p className="border-t border-border/70 pt-2 text-[11px] leading-relaxed text-ink-secondary">
                  <strong className="text-ink">{t('Alamat Toko:', 'Store Address:')}</strong> {seller.businessAddress}
                </p>
              )}
              {seller.storeHours && (
                <p className="flex items-center gap-1 text-[11px] text-ink-muted">
                  <Clock className="h-3 w-3 text-caramel" /> {seller.storeHours}
                </p>
              )}
            </div>
          </div>

          {/* Right: Specs, Variants, Vouchers, & Purchase Actions */}
          <div className="space-y-4 lg:col-span-7">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-md bg-[#f2e4d0] px-2 py-0.5 font-semibold text-[#5c3318]">
                  {batch.variety}
                </span>
                <span className="rounded-md bg-accent-soft px-2 py-0.5 font-semibold text-accent">
                  {batch.processMethod}
                </span>
                <span className="inline-flex items-center gap-1 font-mono font-bold text-[#8a5512]">
                  <Star className="h-3.5 w-3.5 fill-caramel text-caramel" /> {avgRating}
                  {reviews.length > 0 ? ` (${reviews.length})` : ''}
                </span>
                {soldKg > 0 && (
                  <span className="text-ink-muted">· {formatKg(soldKg)} {t('terjual', 'sold')}</span>
                )}
              </div>
              <h1 className="mt-2 font-display text-2xl font-bold text-ink sm:text-3xl">
                {batch.variety} {batch.region}
              </h1>
              {batch.tastingNotes && (
                <p className="mt-1.5 text-sm text-ink-secondary">{batch.tastingNotes}</p>
              )}
            </div>

            {/* Dual Currency Price Box (IDR + USD) */}
            <div className="rounded-xl border border-caramel/30 bg-[#fdf6e7] p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="font-mono text-2xl font-extrabold text-[#3f210e]">
                      {formatIdr(unitPrice * fxRate)}
                    </span>
                    <span className="text-xs text-[#6d4525]">/ kg</span>
                    <span className="rounded-md bg-white px-2 py-0.5 font-mono text-sm font-bold text-accent border border-caramel/30">
                      {formatUsd(unitPrice)} / kg
                    </span>
                    {tierDiscountPct > 0 && (
                      <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-bold text-white">
                        -{tierDiscountPct}% {t('Grosir', 'Wholesale')}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 font-mono text-[11px] text-[#6d4525]">
                    {t('Kurs live:', 'Live FX:')} $1 = {formatIdr(fxRate)}
                  </p>
                </div>
                <span className="font-mono text-xs text-[#6d4525]">
                  {t('Stok tersedia:', 'Stock available:')} <strong>{formatKg(batch.availableKg)}</strong>
                </span>
              </div>
              {batch.wholesaleTiers.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-2 text-[11px]">
                  {batch.wholesaleTiers.map((tier) => (
                    <span
                      key={tier.minKg}
                      className="rounded-lg border border-caramel/30 bg-white px-2.5 py-1 font-mono text-[#5c3318]"
                    >
                      ≥ {tier.minKg} kg → <strong>-{tier.discountPct}%</strong>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Claimable Store Vouchers right on PDP */}
            {vouchers.length > 0 && (
              <div className="space-y-1.5">
                <p className="flex items-center gap-1.5 text-xs font-bold text-ink">
                  <TicketPercent className="h-4 w-4 text-accent" />
                  {t('Voucher Toko Tersedia (Klik Klaim)', 'Available Store Vouchers (Click to Claim)')}
                </p>
                <div className="flex flex-wrap gap-2">
                  {vouchers.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => claimVoucher(v.code)}
                      className="inline-flex items-center gap-2 rounded-lg border border-dashed border-accent bg-accent-soft/60 px-3 py-1.5 text-left text-xs hover:bg-accent-soft"
                    >
                      <span className="font-mono font-bold text-accent">
                        {v.code} ({v.discountType === 'PERCENT' ? `-${v.discountValue}%` : `-${formatUsd(v.discountValue)}`})
                      </span>
                      <span className="text-[10px] text-ink-secondary">
                        Min {v.minQtyKg || 1} kg
                      </span>
                      {copiedCode === v.code ? (
                        <Check className="h-3.5 w-3.5 text-accent" />
                      ) : (
                        <Copy className="h-3.5 w-3.5 text-accent" />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Order Mode & SKU Packaging Variant Selector */}
            <div className="space-y-3 rounded-xl border border-border bg-canvas p-4">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setOrderMode('BULK');
                    setQty(Math.max(batch.minOrderKg, qty));
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    orderMode === 'BULK'
                      ? 'bg-[#3f210e] text-white'
                      : 'border border-border bg-surface text-ink-secondary'
                  }`}
                >
                  {t(`Grosir / Ekspor (Min. ${batch.minOrderKg} kg)`, `Bulk / Export (Min. ${batch.minOrderKg} kg)`)}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOrderMode('SAMPLE');
                    setQty(2);
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    orderMode === 'SAMPLE'
                      ? 'bg-[#3f210e] text-white'
                      : 'border border-border bg-surface text-ink-secondary'
                  }`}
                >
                  {t('Sampel Uji Roaster (1–5 kg)', 'Roaster Sample (1–5 kg)')}
                </button>
              </div>

              {orderMode === 'BULK' && (
                <div>
                  <p className="mb-1.5 flex items-center gap-1 text-[11px] font-semibold text-ink-secondary">
                    <Package className="h-3.5 w-3.5" /> {t('Pilih Kemasan / Varian SKU:', 'Select Packaging / SKU Variant:')}
                  </p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {variants.map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setSelectedVariant(v)}
                        className={`rounded-lg border px-2.5 py-2 text-left text-xs transition ${
                          selectedVariant.id === v.id
                            ? 'border-caramel bg-[#fdf6e7] font-semibold text-[#3f210e]'
                            : 'border-border bg-surface text-ink-secondary hover:border-caramel/50'
                        }`}
                      >
                        <p className="leading-snug">{v.label}</p>
                        <p className="mt-0.5 font-mono text-[10px] text-ink-muted">
                          {v.priceMultiplier === 1 ? t('Harga standar', 'Base price') : `+${Math.round((v.priceMultiplier - 1) * 100)}%`}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Quantity Stepper + Subtotal */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-ink-secondary">{t('Jumlah (kg):', 'Quantity (kg):')}</span>
                  <div className="inline-flex items-center rounded-lg border border-border bg-surface">
                    <button
                      type="button"
                      onClick={() =>
                        setQty((q) =>
                          orderMode === 'SAMPLE'
                            ? Math.max(1, q - 1)
                            : Math.max(batch.minOrderKg, q - 25)
                        )
                      }
                      className="px-2.5 py-1.5 text-ink hover:bg-canvas"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <input
                      type="number"
                      min={orderMode === 'SAMPLE' ? 1 : batch.minOrderKg}
                      max={orderMode === 'SAMPLE' ? 5 : batch.availableKg}
                      value={qty}
                      onChange={(e) => {
                        const val = Number(e.target.value) || (orderMode === 'SAMPLE' ? 1 : batch.minOrderKg);
                        setQty(
                          orderMode === 'SAMPLE'
                            ? Math.max(1, Math.min(5, val))
                            : Math.max(batch.minOrderKg, Math.min(batch.availableKg, val))
                        );
                      }}
                      className="w-16 bg-transparent text-center font-mono text-xs font-bold outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setQty((q) =>
                          orderMode === 'SAMPLE'
                            ? Math.min(5, q + 1)
                            : Math.min(batch.availableKg, q + 25)
                        )
                      }
                      className="px-2.5 py-1.5 text-ink hover:bg-canvas"
                      aria-label="Increase quantity"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-[11px] text-ink-muted">{t('Estimasi subtotal kopi:', 'Estimated coffee subtotal:')}</p>
                  <p className="font-mono text-lg font-extrabold text-ink">{formatIdr(subtotalUsd * fxRate)}</p>
                  <p className="font-mono text-xs font-semibold text-accent">{formatUsd(subtotalUsd)}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2.5 pt-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => addToUserCart(false)}
                  disabled={batch.availableKg <= 0}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border-2 border-[#3f210e] bg-surface px-4 py-2.5 text-xs font-bold text-[#3f210e] hover:bg-[#fdf6e7] disabled:opacity-50"
                >
                  <ShoppingCart className="h-4 w-4" /> {t('+ Masukkan Keranjang', '+ Add to Cart')}
                </button>
                <button
                  type="button"
                  onClick={() => addToUserCart(true)}
                  disabled={batch.availableKg <= 0}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-xs font-bold text-white hover:opacity-95 disabled:opacity-50"
                >
                  <Zap className="h-4 w-4" /> {t('Beli Sekarang & Hitung Ongkir AI', 'Buy Now & Calculate AI Shipping')}
                </button>
              </div>
            </div>

            {/* Technical Quality Specs */}
            <div className="grid grid-cols-2 gap-2.5 text-xs sm:grid-cols-4">
              <div className="rounded-lg border border-border bg-canvas p-2.5">
                <p className="text-[10px] text-ink-muted">{t('Kadar Air', 'Moisture')}</p>
                <p className="mt-0.5 font-mono font-bold">{batch.moisturePct}%</p>
              </div>
              <div className="rounded-lg border border-border bg-canvas p-2.5">
                <p className="text-[10px] text-ink-muted">{t('Ukuran Biji', 'Screen Size')}</p>
                <p className="mt-0.5 font-mono font-bold">{batch.screenSize || 'Screen 16–18'}</p>
              </div>
              <div className="rounded-lg border border-border bg-canvas p-2.5">
                <p className="text-[10px] text-ink-muted">{t('Mutu Biji', 'Bean Grade')}</p>
                <p className="mt-0.5 font-mono font-bold">{batch.defectGrade || 'Grade 1 Pilihan'}</p>
              </div>
              <div className="rounded-lg border border-border bg-canvas p-2.5">
                <p className="text-[10px] text-ink-muted">{t('Jaminan Asal', 'Origin Guarantee')}</p>
                <p className="mt-0.5 font-semibold truncate">{batch.certificateName || t('Asal Kebun Terverifikasi', 'Verified Farm Origin')}</p>
              </div>
            </div>
          </div>
        </section>

        {/* Verified Reviews + Rating Histogram + Seller Replies */}
        <section className="rounded-2xl border border-border bg-surface p-6">
          <h2 className="text-lg font-bold text-ink">
            {t('Ulasan Pembeli Terverifikasi', 'Verified Buyer Reviews')} ({reviews.length})
          </h2>
          {reviews.length === 0 ? (
            <p className="mt-3 rounded-xl bg-canvas p-4 text-xs text-ink-secondary">
              {t('Belum ada ulasan untuk produk ini. Jadilah pembeli pertama yang mengulas setelah pesanan diterima!', 'No reviews for this lot yet. Be the first to review after delivery!')}
            </p>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Rating Histogram */}
              <div className="rounded-xl border border-border bg-canvas p-4 lg:col-span-4">
                <div className="flex items-baseline gap-2">
                  <span className="font-mono text-4xl font-extrabold text-ink">{avgRating}</span>
                  <span className="text-xs text-ink-muted">/ 5.0 · {reviews.length} {t('ulasan', 'reviews')}</span>
                </div>
                <div className="mt-3 space-y-1.5">
                  {[5, 4, 3, 2, 1].map((star) => {
                    const count = ratingHistogram[star - 1];
                    const pct = reviews.length > 0 ? Math.round((count / reviews.length) * 100) : 0;
                    return (
                      <div key={star} className="flex items-center gap-2 text-xs">
                        <span className="w-8 font-mono font-semibold text-[#8a5512]">{star} ★</span>
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-border">
                          <div className="h-full rounded-full bg-caramel" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="w-8 text-right font-mono text-[11px] text-ink-muted">{count}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Review list */}
              <div className="space-y-3 lg:col-span-8">
                {reviews.map((r) => (
                  <article key={r.id} className="rounded-xl border border-border bg-canvas p-4 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="font-bold text-ink">{r.buyerName}</p>
                        <p className="text-caramel">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</p>
                      </div>
                      <span className="font-mono text-[10px] text-ink-muted">
                        {new Date(r.createdAt).toLocaleDateString(lang === 'en' ? 'en-US' : 'id-ID')}
                      </span>
                    </div>
                    <p className="mt-2 leading-relaxed text-ink-secondary">{r.comment}</p>
                    {r.photoUrl && (
                      <img
                        src={r.photoUrl}
                        alt={t('Foto ulasan pembeli', 'Buyer review photo')}
                        className="mt-2 h-24 w-32 rounded-lg border border-border object-cover"
                      />
                    )}
                    {r.sellerReply && (
                      <div className="mt-3 rounded-lg border-l-2 border-accent bg-surface px-3 py-2">
                        <p className="text-[11px] font-bold text-accent">
                          {t('Balasan Penjual', 'Seller Reply')} ({seller.organization}):
                        </p>
                        <p className="mt-0.5 text-ink-secondary">{r.sellerReply}</p>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Related Coffee Products */}
        {relatedBatches.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-base font-bold text-ink">{t('Kopi Serupa Lainnya', 'Similar Coffee Lots')}</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {relatedBatches.map((rb) => (
                <Link
                  key={rb.id}
                  href={`/product/${rb.id}`}
                  className="group overflow-hidden rounded-xl border border-border bg-surface transition hover:border-caramel"
                >
                  <div className="aspect-[16/10] w-full overflow-hidden bg-[#2e1a10]">
                    <img
                      src={rb.imageUrl}
                      alt={`${rb.variety} ${rb.region}`}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-3 text-xs">
                    <p className="font-bold text-ink line-clamp-1">{rb.variety} {rb.region}</p>
                    <p className="text-[11px] text-ink-muted truncate">{rb.processorName}</p>
                    <div className="mt-2 flex items-center justify-between gap-1">
                      <div>
                        <p className="font-mono text-xs font-bold text-[#5c3318]">{formatIdr(rb.unitPriceUsd * fxRate)}/kg</p>
                        <p className="font-mono text-[10px] font-semibold text-accent">{formatUsd(rb.unitPriceUsd)}/kg</p>
                      </div>
                      <span className="inline-flex items-center gap-0.5 font-mono text-[11px] font-bold text-ink">
                        <Star className="h-3 w-3 fill-caramel text-caramel" />
                        {getProductStarRating(rb).formatted}
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
