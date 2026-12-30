'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Download,
  MapPin,
  MessageSquare,
  PackageCheck,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { formatAiEngineLabel } from '@/lib/ai-labels';
import type { PublicUser, PurchaseOrder } from '@/lib/types';
import { useLang } from './LanguageProvider';
import OrderTimeline from './OrderTimeline';
import { BuyerOrderExtras, PdfGuideButton } from './TradeExtrasPanels';
import { AppState, StatusBadge, formatIdr, formatKg, formatUsd } from './ui';

interface Props {
  user: PublicUser;
  state: AppState;
  busy: boolean;
  onAction: (fn: () => Promise<void>) => Promise<void>;
  onOpenAddresses?: () => void;
  onFeedback: (type: 'ok' | 'err', text: string) => void;
}

type OrderTab = 'ALL' | 'CONFIRM' | 'UNPAID' | 'PACKING' | 'SHIPPING' | 'DONE' | 'CANCELLED';

function getOrderTab(po: PurchaseOrder): Exclude<OrderTab, 'ALL'> {
  if (po.status === 'CANCELLED' || po.status === 'REJECTED' || po.paymentStatus === 'REFUNDED') {
    return 'CANCELLED';
  }
  if (po.shipmentStage === 'DELIVERED' || po.escrowStatus === 'RELEASED') return 'DONE';
  if (po.shipmentStage === 'IN_TRANSIT') return 'SHIPPING';
  if (po.shipmentStage === 'PREPARING' || po.shipmentStage === 'CUSTOMS_CLEARANCE') return 'PACKING';
  if (po.status === 'AWAITING_EXPORTER' || po.status === 'AWAITING_SUPPLIERS') return 'CONFIRM';
  return 'UNPAID';
}

function getOrderProgressStep(po: PurchaseOrder): number {
  if (po.status === 'CANCELLED' || po.status === 'REJECTED') return -1;
  if (po.shipmentStage === 'DELIVERED' || po.escrowStatus === 'RELEASED') return 5;
  if (po.shipmentStage === 'IN_TRANSIT') return 4;
  if (
    po.shipmentStage === 'PREPARING' ||
    po.shipmentStage === 'CUSTOMS_CLEARANCE' ||
    po.paymentStatus === 'VERIFIED' ||
    po.escrowStatus === 'ESCROW_FUNDED'
  ) {
    return 3;
  }
  if (po.status === 'APPROVED_READY' || po.status === 'EXPORTED') return 2;
  if (po.status === 'AWAITING_SUPPLIERS') return 1;
  return 0;
}

export default function BuyerWorkspace({ user, state, busy, onAction, onOpenAddresses, onFeedback }: Props) {
  const router = useRouter();
  const { lang, t } = useLang();
  const defaultAddr =
    user.savedAddresses?.find((a) => a.isDefault) || user.savedAddresses?.[0] || null;
  const destPlace = defaultAddr
    ? `${defaultAddr.city}, ${defaultAddr.country}`
    : user.region || 'Indonesia';
  const shortCity = defaultAddr?.city || user.region?.split(',')[0]?.trim() || 'Indonesia';
  const [agentGoal, setAgentGoal] = useState(
    lang === 'en' ? `Find 50 kg Arabica to ${shortCity}` : `Carikan 50 kg Arabika ke ${shortCity}`
  );
  const lastCityRef = useRef(shortCity);
  useEffect(() => {
    if (lastCityRef.current !== shortCity) {
      lastCityRef.current = shortCity;
      setAgentGoal(
        lang === 'en' ? `Find 50 kg Arabica to ${shortCity}` : `Carikan 50 kg Arabika ke ${shortCity}`
      );
    }
  }, [shortCity, lang]);
  const [agentError, setAgentError] = useState<string | null>(null);
  const [orderTab, setOrderTab] = useState<OrderTab>('ALL');
  const myOrders = useMemo(
    () => state.purchaseOrders.filter((po) => po.exporterId === user.id),
    [state.purchaseOrders, user.id]
  );
  const tabCounts = useMemo(() => {
    const counts: Record<OrderTab, number> = {
      ALL: myOrders.length,
      CONFIRM: 0,
      UNPAID: 0,
      PACKING: 0,
      SHIPPING: 0,
      DONE: 0,
      CANCELLED: 0,
    };
    for (const po of myOrders) counts[getOrderTab(po)] += 1;
    return counts;
  }, [myOrders]);
  const filteredOrders = useMemo(
    () => (orderTab === 'ALL' ? myOrders : myOrders.filter((po) => getOrderTab(po) === orderTab)),
    [myOrders, orderTab]
  );
  const myRuns = state.agentRuns.filter((r) => r.exporterId === user.id);
  const quickExamples = [
    t(`Carikan 50 kg Arabika ke ${shortCity}`, `Find 50 kg Arabica to ${shortCity}`),
    t(`Kopi paling murah 25 kg ke ${shortCity}`, `Cheapest 25 kg coffee to ${shortCity}`),
    t(`100 kg Robusta dari Lampung ke ${shortCity}`, `100 kg Robusta from Lampung to ${shortCity}`),
  ];

  async function handleRunAgent(e: React.FormEvent) {
    e.preventDefault();
    setAgentError(null);
    await onAction(async () => {
      const res = await fetch('/api/agent/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ goal: agentGoal, lang }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || t('Agen gagal dijalankan', 'Failed to run AI agent');
        setAgentError(msg);
        throw new Error(msg);
      }
      onFeedback(data.run.status === 'FAILED' ? 'err' : 'ok', data.run.summary);
    });
  }

  async function handleGate1(orderId: string, decision: 'approve' | 'reject' | 'reallocate_fallback') {
    await onAction(async () => {
      const res = await fetch(`/api/orders/${orderId}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t('Gagal memproses persetujuan pesanan', 'Failed to process order approval'));
      onFeedback('ok', data.order.note);
    });
  }

  async function handleConfirmDelivery(orderId: string) {
    await onAction(async () => {
      const res = await fetch(`/api/orders/${orderId}/track`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'confirm_delivery' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t('Gagal mengonfirmasi pesanan diterima', 'Failed to confirm delivery'));
      onFeedback('ok', t('Pesanan dikonfirmasi diterima! Silakan beri ulasan untuk penjual.', 'Order confirmed received! You can now rate & review the seller.'));
    });
  }

  function handleBuyAgain(po: PurchaseOrder) {
    try {
      const cartKey = `nusaexport_cart_v2_${user.id}`;
      const sampleKey = `nusaexport_samples_v2_${user.id}`;
      const saved = window.localStorage.getItem(cartKey);
      const nextCart: Record<string, number> = saved ? JSON.parse(saved) : {};
      const savedSamples = window.localStorage.getItem(sampleKey);
      const nextSamples: Record<string, boolean> = savedSamples ? JSON.parse(savedSamples) : {};
      for (const a of po.allocations) {
        nextCart[a.batchId] = a.allocatedKg;
        if (po.orderType === 'SAMPLE') nextSamples[a.batchId] = true;
        else delete nextSamples[a.batchId];
      }
      window.localStorage.setItem(cartKey, JSON.stringify(nextCart));
      window.localStorage.setItem(sampleKey, JSON.stringify(nextSamples));
    } catch {
      // Ignore storage errors
    }
    router.push('/marketplace?openCart=1');
  }

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-roast p-6 text-[#ffffff]">
        <div>
          <p className="font-mono text-xs text-caramel">{t('Akun Pembeli', 'Buyer Account')}</p>
          <h1 className="mt-1 text-xl font-semibold text-[#ffffff]">
            {t('Halo, siap belanja kopi langsung dari petani?', 'Ready to buy coffee straight from farmers?')}
          </h1>
          <p className="mt-1 text-xs text-[#f0c674]">
            {t(
              'Pilih kopi di katalog, isi alamat tujuan, lihat total ongkir & pajak dulu, baru bayar.',
              'Pick coffee from the catalog, add your address, check shipping & tax first, then pay.'
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <PdfGuideButton role="buyer" />
          <Link
            href="/marketplace"
            className="inline-flex items-center gap-2 rounded-lg bg-caramel px-4 py-2.5 text-sm font-semibold text-roast hover:bg-crema"
          >
            <ShoppingBag className="h-4 w-4" />
            {t('Belanja Kopi', 'Browse Coffee')}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* Synced Default Shipping Address & OpenStreetMap Pin Bar */}
      <section
        className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 ${
          defaultAddr
            ? 'border-accent/25 bg-surface'
            : 'border-caramel/50 bg-[#fdf8f0]'
        }`}
      >
        <div className="flex min-w-0 items-start gap-2.5">
          <MapPin className={`mt-0.5 h-4 w-4 shrink-0 ${defaultAddr ? 'text-accent' : 'text-caramel'}`} />
          <div className="min-w-0">
            {defaultAddr ? (
              <>
                <p className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-ink">
                  <span>{t('Alamat Utama Pengiriman:', 'Default Shipping Address:')}</span>
                  <span className="rounded bg-accent-soft px-1.5 py-0.5 text-[10px] text-accent">
                    {defaultAddr.label}
                  </span>
                  {typeof defaultAddr.latitude === 'number' && typeof defaultAddr.longitude === 'number' && (
                    <span className="inline-flex items-center gap-1 rounded bg-canvas px-1.5 py-0.5 font-mono text-[10px] text-accent">
                      <CheckCircle2 className="h-3 w-3" />
                      OpenStreetMap {defaultAddr.latitude.toFixed(4)}, {defaultAddr.longitude.toFixed(4)}
                    </span>
                  )}
                </p>
                <p className="mt-0.5 text-xs text-ink-secondary">
                  {defaultAddr.recipientName} ({defaultAddr.phone}) · {defaultAddr.streetAddress}
                  {defaultAddr.addressDetail ? ` (${defaultAddr.addressDetail})` : ''},{' '}
                  {[defaultAddr.village, defaultAddr.district, defaultAddr.city, defaultAddr.province, defaultAddr.country, defaultAddr.postalCode]
                    .filter(Boolean)
                    .join(', ')}
                </p>
              </>
            ) : (
              <>
                <p className="text-xs font-semibold text-[#5c3318]">
                  {t('Alamat pengiriman & titik peta OpenStreetMap belum dilengkapi', 'Shipping address & OpenStreetMap pin not set yet')}
                </p>
                <p className="mt-0.5 text-[11px] text-[#7a4b25]">
                  {t(
                    'Tambahkan alamat lengkap (negara, provinsi, kota/kabupaten, kode pos) + titik peta sekali agar otomatis tersinkron saat belanja & cek ongkir.',
                    'Add your complete address + OpenStreetMap pin once so it automatically syncs to checkout & shipping quotes.'
                  )}
                </p>
              </>
            )}
          </div>
        </div>
        {onOpenAddresses && (
          <button
            type="button"
            onClick={onOpenAddresses}
            className="shrink-0 rounded-lg border border-accent/40 bg-accent-soft px-3 py-1.5 text-xs font-semibold text-accent hover:bg-[#e5d2b6]"
          >
            {defaultAddr
              ? t('Ubah / Tambah Alamat', 'Manage / Add Address')
              : t('Isi Alamat & Titik Peta →', 'Add Address & Map Pin →')}
          </button>
        )}
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-xl border border-border bg-surface p-6 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-ink">{t('Pesanan Saya', 'My Orders')}</h2>
            <span className="font-mono text-xs text-ink-muted">{t(`${myOrders.length} pesanan`, `${myOrders.length} orders`)}</span>
          </div>

          {/* Shopee / TikTok Shop / Blibli Order Status Tabs */}
          {myOrders.length > 0 && (
            <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
              {(
                [
                  { id: 'ALL', label: t('Semua', 'All') },
                  { id: 'CONFIRM', label: t('Perlu Konfirmasi', 'To Confirm') },
                  { id: 'UNPAID', label: t('Belum Bayar', 'To Pay') },
                  { id: 'PACKING', label: t('Dikemas', 'Packing') },
                  { id: 'SHIPPING', label: t('Dikirim', 'Shipping') },
                  { id: 'DONE', label: t('Selesai', 'Completed') },
                  { id: 'CANCELLED', label: t('Dibatalkan', 'Cancelled') },
                ] as const
              ).map((tb) => {
                const active = orderTab === tb.id;
                const count = tabCounts[tb.id];
                return (
                  <button
                    key={tb.id}
                    type="button"
                    onClick={() => setOrderTab(tb.id)}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
                      active
                        ? 'border-accent bg-accent text-white'
                        : 'border-border bg-canvas text-ink-secondary hover:border-caramel hover:text-ink'
                    }`}
                  >
                    <span>{tb.label}</span>
                    {count > 0 && (
                      <span
                        className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] leading-none ${
                          active ? 'bg-white/20 text-white' : 'bg-surface text-ink-muted'
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {filteredOrders.length === 0 ? (
            <div className="mt-4 rounded-lg border border-dashed border-border bg-canvas p-8 text-center">
              <p className="text-sm text-ink-secondary">
                {myOrders.length === 0
                  ? t('Belum ada pesanan.', 'No orders yet.')
                  : t('Tidak ada pesanan di status ini.', 'No orders in this status tab.')}
              </p>
              <Link
                href="/marketplace"
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-accent hover:underline"
              >
                {t('Pilih kopi pertama Anda', 'Pick your first coffee')} <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {filteredOrders.map((po) => {
                const stepIdx = getOrderProgressStep(po);
                const progressLabels = [
                  t('Dipesan', 'Ordered'),
                  t('Stok', 'Stock'),
                  t('Bayar', 'Pay'),
                  t('Dikemas', 'Packed'),
                  t('Dikirim', 'Shipped'),
                  t('Selesai', 'Done'),
                ];
                return (
                <div key={po.id} className="rounded-lg border border-border bg-canvas p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-medium text-ink">{po.poNumber}</span>
                      {po.orderType === 'SAMPLE' && (
                        <span className="rounded border border-caramel/40 bg-[#f2e4d0] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#5c3318]">
                          {t('SAMPEL', 'SAMPLE')}
                        </span>
                      )}
                      <StatusBadge status={po.status} />
                      {['APPROVED_READY', 'EXPORTED'].includes(po.status) && (
                        <>
                          <StatusBadge status={po.escrowStatus || 'UNPAID'} />
                          <StatusBadge status={po.shipmentStage || 'PREPARING'} />
                        </>
                      )}
                    </div>
                    <span className="font-mono text-sm font-semibold text-ink tabular-nums">
                      {formatUsd(po.totalUsd)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-ink-secondary">
                    {formatKg(po.allocatedKg)} · {po.incoterms} {po.destinationCountry} · {formatIdr(po.totalIdr)}
                  </p>
                  {po.buyerNote && (
                    <p className="mt-1.5 rounded-md border border-caramel/35 bg-[#fdf8f0] px-2.5 py-1 text-[11px] text-[#5c3318]">
                      <strong>{t('Catatan Pembeli:', 'Buyer Note:')}</strong> {po.buyerNote}
                    </p>
                  )}

                  {/* 24-Hour Payment Deadline SLA Countdown */}
                  {po.status === 'APPROVED_READY' &&
                    (po.paymentStatus || 'UNPAID') === 'UNPAID' &&
                    po.paymentDeadlineAt && (
                      <div className="mt-2 flex items-center gap-1.5 rounded-md border border-[#e6d5b8] bg-[#fff8ea] px-2.5 py-1.5 text-[11px] font-medium text-[#7a5216]">
                        <Clock className="h-3.5 w-3.5 shrink-0" />
                        <span>
                          {t('Batas pembayaran 24 jam sebelum batal otomatis:', '24-hour payment deadline before auto-cancel:')}{' '}
                          <strong className="font-mono">
                            {new Date(po.paymentDeadlineAt).toLocaleString(lang === 'en' ? 'en-US' : 'id-ID')}
                          </strong>
                        </span>
                      </div>
                    )}

                  {/* Autonomous AI Failure Recovery Card (when Seller rejects Gate 2) */}
                  {po.status === 'REJECTED' && po.fallbackProposal?.status === 'PROPOSED' && (
                    <div className="mt-3 space-y-2 rounded-xl border border-accent/40 bg-accent-soft/60 p-3.5 text-xs">
                      <p className="flex items-center gap-1.5 font-bold text-accent">
                        <Sparkles className="h-4 w-4" />
                        {t(
                          'Pemulihan Otomatis Agen AI: Penjual Pengganti Terverifikasi Ditemukan',
                          'Autonomous AI Recovery: Verified Replacement Seller Found'
                        )}
                      </p>
                      <p className="text-[11px] text-ink-secondary">
                        {po.fallbackProposal.reason}
                      </p>
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 text-[11px]">
                        <span>
                          <strong>{po.fallbackProposal.alternativeSupplierName}</strong> ({po.fallbackProposal.alternativeRegion}) · SCA{' '}
                          {po.fallbackProposal.alternativeCuppingScore} ·{' '}
                          <strong className="font-mono">{formatUsd(po.fallbackProposal.alternativeUnitPriceUsd)}/kg</strong>
                          {po.fallbackProposal.priceDiffUsd !== 0 && (
                            <span className="ml-1.5 font-mono text-ink-muted">
                              ({po.fallbackProposal.priceDiffUsd > 0 ? '+' : ''}
                              {formatUsd(po.fallbackProposal.priceDiffUsd)})
                            </span>
                          )}
                        </span>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleGate1(po.id, 'reallocate_fallback')}
                          className="rounded-lg bg-accent px-3 py-1.5 text-[11px] font-bold text-white hover:bg-accent-hover disabled:opacity-50"
                        >
                          {t('Setujui Re-alokasi AI', 'Approve AI Re-allocation')}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Shopee/Blibli Horizontal Order Progress Stepper */}
                  {stepIdx >= 0 && (
                    <div className="mt-3 grid grid-cols-6 gap-1 rounded-lg border border-border/70 bg-surface p-2 text-center">
                      {progressLabels.map((lbl, idx) => {
                        const done = idx <= stepIdx;
                        const current = idx === stepIdx;
                        return (
                          <div key={lbl} className="flex flex-col items-center gap-1">
                            <span
                              className={`flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-bold ${
                                done
                                  ? 'bg-accent text-white'
                                  : 'border border-border bg-canvas text-ink-muted'
                              } ${current ? 'ring-2 ring-accent/30' : ''}`}
                            >
                              {done ? <CheckCircle2 className="h-3 w-3" /> : idx + 1}
                            </span>
                            <span
                              className={`text-[9px] leading-tight ${
                                done ? 'font-semibold text-ink' : 'text-ink-muted'
                              }`}
                            >
                              {lbl}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Full Shipping Address, Port/Courier Route, ETA & Cost Breakdown */}
                  <div className="mt-3 space-y-2 rounded-lg border border-border bg-surface p-3 text-xs">
                    <div>
                      <p className="text-[11px] font-semibold text-ink-muted">
                        {t('Alamat Lengkap Pengiriman', 'Full Shipping Address')}
                      </p>
                      {po.shippingAddress ? (
                        <p className="mt-0.5 leading-relaxed text-ink">
                          <span className="font-semibold">{po.shippingAddress.recipientName}</span>{' '}
                          <span className="text-ink-secondary">({po.shippingAddress.phone})</span>
                          <br />
                          {[
                            po.shippingAddress.streetAddress,
                            po.shippingAddress.addressDetail ? `(${po.shippingAddress.addressDetail})` : null,
                            po.shippingAddress.village,
                            po.shippingAddress.district,
                            po.shippingAddress.city,
                            po.shippingAddress.province,
                            po.shippingAddress.postalCode,
                            po.shippingAddress.country || po.destinationCountry,
                          ]
                            .filter(Boolean)
                            .join(', ')}
                        </p>
                      ) : (
                        <p className="mt-0.5 text-[11px] text-[#9b2c20]">
                          {t(
                            'Alamat lengkap belum terlampir — lengkapi di menu Akun & Alamat sebelum menyetujui.',
                            'Full address missing — add one in Account & Addresses before approving.'
                          )}
                        </p>
                      )}
                    </div>

                    {po.logisticsBreakdown && (
                      <div className="border-t border-border/70 pt-2">
                        <p className="text-[11px] font-semibold text-ink-muted">
                          {t('Rute, Pelabuhan / Kurir & Estimasi', 'Route, Port / Courier & ETA')}
                        </p>
                        <p className="mt-0.5 font-medium text-ink">
                          {po.logisticsBreakdown.originPort} → {po.logisticsBreakdown.destinationPort}
                        </p>
                        <p className="mt-0.5 text-[11px] text-ink-secondary">
                          {po.logisticsBreakdown.shippingMode} · {po.logisticsBreakdown.carrierLabel} ·{' '}
                          <strong className="text-ink">
                            {t(`Estimasi ±${po.logisticsBreakdown.etaDays} hari`, `ETA ~${po.logisticsBreakdown.etaDays} days`)}
                          </strong>
                          {po.logisticsBreakdown.distanceKm
                            ? ` · ${po.logisticsBreakdown.distanceKm.toLocaleString(lang === 'en' ? 'en-US' : 'id-ID')} km`
                            : ''}
                        </p>
                        {po.logisticsBreakdown.routeLegs && po.logisticsBreakdown.routeLegs.length > 0 && (
                          <div className="mt-2 rounded-md border border-caramel/35 bg-[#fdf8f0] p-2 text-[11px]">
                            <p className="font-semibold text-ink">
                              {t('Tahapan Rute & Moda:', 'Multimodal Route Steps:')}
                            </p>
                            <ol className="mt-1 space-y-1 border-l border-caramel/60 pl-2">
                              {po.logisticsBreakdown.routeLegs.map((leg) => (
                                <li key={leg.leg} className="leading-snug">
                                  <span className="font-medium text-ink">
                                    {leg.leg}. {leg.label}
                                  </span>{' '}
                                  <span className="font-mono text-[10px] text-accent">
                                    [{leg.mode} · {leg.estDays}]
                                  </span>
                                  <span className="block text-[10px] text-ink-secondary">
                                    {leg.from} → {leg.to} ({leg.carrier})
                                  </span>
                                </li>
                              ))}
                            </ol>
                          </div>
                        )}
                        <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 border-t border-border/50 pt-2 text-[11px] text-ink-secondary tabular-nums">
                          <span>{t('Harga kopi', 'Coffee subtotal')}</span>
                          <span className="text-right font-mono text-ink">{formatUsd(po.logisticsBreakdown.subtotalCoffeeUsd)}</span>
                          <span>{t('Ongkir utama', 'Main freight')}</span>
                          <span className="text-right font-mono text-ink">{formatUsd(po.logisticsBreakdown.freightUsd)}</span>
                          {(po.logisticsBreakdown.lastMileUsd || 0) > 0 && (
                            <>
                              <span>{t('Antar ke alamat', 'Last-mile delivery')}</span>
                              <span className="text-right font-mono text-ink">{formatUsd(po.logisticsBreakdown.lastMileUsd || 0)}</span>
                            </>
                          )}
                          {(po.logisticsBreakdown.exportHandlingUsd || 0) > 0 && (
                            <>
                              <span>{t('Handling & dokumen', 'Handling & docs')}</span>
                              <span className="text-right font-mono text-ink">{formatUsd(po.logisticsBreakdown.exportHandlingUsd)}</span>
                            </>
                          )}
                          {(po.logisticsBreakdown.insuranceUsd || 0) > 0 && (
                            <>
                              <span>{t('Asuransi kargo', 'Cargo insurance')}</span>
                              <span className="text-right font-mono text-ink">{formatUsd(po.logisticsBreakdown.insuranceUsd)}</span>
                            </>
                          )}
                          {(po.logisticsBreakdown.importDutyUsd || 0) + (po.logisticsBreakdown.vatUsd || 0) > 0 && (
                            <>
                              <span>{t('Est. Bea & Pajak', 'Est. Duty & Tax')}</span>
                              <span className="text-right font-mono text-ink">
                                {formatUsd((po.logisticsBreakdown.importDutyUsd || 0) + (po.logisticsBreakdown.vatUsd || 0))}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  <p className="mt-2 text-xs text-ink-muted">{po.note}</p>

                  <div className="mt-3 space-y-1.5 rounded-lg border border-border bg-surface p-3">
                    <p className="text-[11px] font-medium text-ink-muted">{t('Konfirmasi stok penjual:', 'Seller stock confirmation:')}</p>
                    {po.allocations.map((alloc) => (
                      <div key={alloc.batchId} className="flex items-center justify-between text-xs">
                        <span className="text-ink">
                          {alloc.supplierName} · {formatKg(alloc.allocatedKg)}
                        </span>
                        <StatusBadge
                          status={alloc.approvedAt ? 'APPROVED' : alloc.rejectedAt ? 'REJECTED' : 'PENDING'}
                        />
                      </div>
                    ))}
                  </div>

                  <OrderTimeline order={po} />

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-xs text-ink-muted">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      HS {po.hsCode} · {po.complianceStatus}
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      {po.allocations[0]?.supplierId && (
                        <Link
                          href={`/dashboard?tab=chat&partnerId=${encodeURIComponent(po.allocations[0].supplierId)}&draft=${encodeURIComponent(
                            lang === 'en'
                              ? `Hi, I would like to check on order ${po.poNumber}.`
                              : `Halo, saya ingin menanyakan status pesanan ${po.poNumber}.`
                          )}`}
                          className="inline-flex items-center gap-1.5 rounded-md border border-caramel/50 bg-[#fdf6e7] px-3 py-1.5 text-xs font-medium text-[#5c3318] hover:bg-[#f2e4d0]"
                        >
                          <MessageSquare className="h-3.5 w-3.5" /> {t('Hubungi Penjual', 'Chat Seller')}
                        </Link>
                      )}
                      {po.status === 'AWAITING_EXPORTER' && (
                        <>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleGate1(po.id, 'reject')}
                            className="rounded-md border border-border bg-surface px-3 py-1.5 text-xs text-ink-secondary hover:text-ink"
                          >
                            {t('Batalkan', 'Cancel')}
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleGate1(po.id, 'approve')}
                            className="rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-accent-hover"
                          >
                            {t('Alamat & Rute Cocok — Lanjutkan', 'Confirm Address & Route')}
                          </button>
                        </>
                      )}
                      {po.shipmentStage === 'IN_TRANSIT' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleConfirmDelivery(po.id)}
                          className="inline-flex items-center gap-1.5 rounded-md bg-[#2e6f40] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                        >
                          <PackageCheck className="h-3.5 w-3.5" /> {t('Pesanan Diterima', 'Order Received')}
                        </button>
                      )}
                      {(po.shipmentStage === 'DELIVERED' || po.status === 'CANCELLED') && (
                        <button
                          type="button"
                          onClick={() => handleBuyAgain(po)}
                          className="inline-flex items-center gap-1.5 rounded-md border border-accent bg-accent-soft px-3 py-1.5 text-xs font-semibold text-accent hover:bg-[#e4d0b2]"
                        >
                          <RotateCcw className="h-3.5 w-3.5" /> {t('Beli Lagi', 'Buy Again')}
                        </button>
                      )}
                      {['APPROVED_READY', 'EXPORTED'].includes(po.status) && (
                        <a
                          href={`/api/orders/${po.id}/export`}
                          className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-accent-hover"
                        >
                          <Download className="h-3.5 w-3.5" /> {t('Unduh Dokumen PDF', 'Download PDF Pack')}
                        </a>
                      )}
                    </div>
                  </div>

                  <BuyerOrderExtras
                    order={po}
                    state={state}
                    onChanged={() => onAction(async () => {})}
                    onFeedback={onFeedback}
                  />
                </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-border bg-surface p-6 lg:col-span-5">
          <h2 className="text-base font-semibold text-ink">{t('Asisten Carikan Kopi (AI)', 'AI Coffee Finder')}</h2>
          <p className="mt-1 text-xs text-ink-secondary">
            {t(
              'Ketik kebutuhan Anda pakai bahasa biasa — AI akan cari stok, hitung ongkir ke alamat Anda, lalu tunggu persetujuan.',
              'Write what you need in plain words — AI finds stock, estimates shipping to your address, and waits for your approval.'
            )}
          </p>
          <p className="mt-2 rounded-lg border border-border bg-canvas px-3 py-1.5 text-[11px] text-ink-secondary">
            {t('Tujuan kirim otomatis:', 'Default shipping destination:')}{' '}
            <b className="text-ink">{defaultAddr ? `${defaultAddr.label} — ${destPlace}` : destPlace}</b>
            <span className="mt-0.5 block text-[10px] text-ink-muted">
              {t(
                'Untuk menjaga akurasi ongkir, pesanan hanya bisa ke negara yang ada di alamat tersimpan Anda.',
                'For accurate shipping, orders are limited to countries in your saved addresses.'
              )}
            </span>
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {quickExamples.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => setAgentGoal(ex)}
                className="rounded-full border border-border bg-canvas px-2.5 py-1 text-[11px] text-ink-secondary hover:border-caramel hover:text-ink"
              >
                {ex}
              </button>
            ))}
          </div>
          <form onSubmit={handleRunAgent} className="mt-3 space-y-2.5">
            <textarea
              rows={2}
              value={agentGoal}
              onChange={(e) => setAgentGoal(e.target.value)}
              placeholder={t(`Contoh: Carikan 50 kg Arabika ke ${shortCity}`, `Example: Find 50 kg Arabica to ${shortCity}`)}
              className="w-full resize-none rounded-lg border border-border bg-canvas px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
            />
            {agentError && (
              <div className="rounded-lg border border-[#e7cbc6] bg-[#f7ebe9] px-3 py-2 text-xs text-[#8a2f22]">
                {agentError}
              </div>
            )}
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-lg bg-accent py-2.5 text-xs font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
            >
              {busy ? t('Sedang mencari & menghitung...', 'Searching & calculating...') : t('Carikan & Hitung Ongkir', 'Find & Estimate Shipping')}
            </button>
          </form>

          {myRuns.length === 0 ? (
            <p className="mt-4 border-t border-border pt-4 text-xs text-ink-muted">
              {t(
                'Setelah Anda menekan tombol di atas atau checkout di katalog, ringkasan proses AI akan tampil di sini.',
                'Once you run the assistant above or check out from the catalog, the step-by-step AI summary appears here.'
              )}
            </p>
          ) : (
            <details className="mt-5 border-t border-border pt-4">
              <summary className="cursor-pointer text-xs font-semibold text-accent hover:underline">
                {t(`Lihat ringkasan langkah NusaAI (${myRuns[0].steps.length} langkah)`, `View NusaAI step summary (${myRuns[0].steps.length} steps)`)}
              </summary>
              <div className="mt-3 space-y-3">
                <span className="inline-block rounded bg-surface-muted px-2 py-0.5 font-mono text-[11px] text-ink-secondary">
                  {formatAiEngineLabel(myRuns[0].aiEngine, lang === 'en')}
                </span>
                <ol className="relative space-y-3 border-l border-border pl-4">
                  {myRuns[0].steps.map((s) => (
                    <li key={s.step} className="relative">
                      <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-accent ring-4 ring-surface" />
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-mono text-xs font-medium text-ink">{s.tool}</p>
                        <span className="font-mono text-[10px] text-ink-muted tabular-nums">{s.durationMs} ms</span>
                      </div>
                      <p className="mt-0.5 text-xs text-ink-secondary">{s.summary}</p>
                    </li>
                  ))}
                </ol>
              </div>
            </details>
          )}
        </section>
      </div>
    </div>
  );
}
