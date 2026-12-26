'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, CreditCard, Download, MessageSquare, ShieldCheck, ShoppingBag } from 'lucide-react';
import type { PublicUser } from '@/lib/types';
import { useLang } from './LanguageProvider';
import OrderTimeline from './OrderTimeline';
import { BuyerOrderExtras, PdfGuideButton } from './TradeExtrasPanels';
import { AppState, StatusBadge, formatIdr, formatKg, formatUsd } from './ui';

interface Props {
  user: PublicUser;
  state: AppState;
  busy: boolean;
  onAction: (fn: () => Promise<void>) => Promise<void>;
  onFeedback: (type: 'ok' | 'err', text: string) => void;
}

export default function BuyerWorkspace({ user, state, busy, onAction, onFeedback }: Props) {
  const { t } = useLang();
  const defaultAddr =
    user.savedAddresses?.find((a) => a.isDefault) || user.savedAddresses?.[0] || null;
  const destPlace = defaultAddr
    ? `${defaultAddr.city}, ${defaultAddr.country}`
    : user.region || 'Indonesia';
  const shortCity = defaultAddr?.city || user.region?.split(',')[0]?.trim() || 'Indonesia';
  const [agentGoal, setAgentGoal] = React.useState(`Carikan 50 kg Arabika ke ${shortCity}`);
  const [agentError, setAgentError] = React.useState<string | null>(null);
  const myOrders = state.purchaseOrders.filter((po) => po.exporterId === user.id);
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
        body: JSON.stringify({ goal: agentGoal }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || 'Agen gagal dijalankan';
        setAgentError(msg);
        throw new Error(msg);
      }
      onFeedback(data.run.status === 'FAILED' ? 'err' : 'ok', data.run.summary);
    });
  }

  async function handleGate1(orderId: string, decision: 'approve' | 'reject') {
    await onAction(async () => {
      const res = await fetch(`/api/orders/${orderId}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memproses Gate 1');
      onFeedback('ok', data.order.note);
    });
  }

  async function handleFundEscrow(orderId: string) {
    await onAction(async () => {
      const res = await fetch(`/api/orders/${orderId}/track`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'fund_escrow' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengonfirmasi escrow');
      onFeedback('ok', data.order.note);
    });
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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-xl border border-border bg-surface p-6 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-ink">{t('Pesanan Saya', 'My Orders')}</h2>
            <span className="font-mono text-xs text-ink-muted">{t(`${myOrders.length} pesanan`, `${myOrders.length} orders`)}</span>
          </div>

          {myOrders.length === 0 ? (
            <div className="mt-4 rounded-lg border border-dashed border-border bg-canvas p-8 text-center">
              <p className="text-sm text-ink-secondary">{t('Belum ada pesanan.', 'No orders yet.')}</p>
              <Link
                href="/marketplace"
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-accent hover:underline"
              >
                {t('Pilih kopi pertama Anda', 'Pick your first coffee')} <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {myOrders.map((po) => (
                <div key={po.id} className="rounded-lg border border-border bg-canvas p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-medium text-ink">{po.poNumber}</span>
                      {po.orderType === 'SAMPLE' && (
                        <span className="rounded border border-caramel/40 bg-[#f2e4d0] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#5c3318]">
                          SAMPEL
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
                            ? ` · ${po.logisticsBreakdown.distanceKm.toLocaleString('id-ID')} km`
                            : ''}
                        </p>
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
                          href={`/dashboard?tab=chat&partnerId=${encodeURIComponent(po.allocations[0].supplierId)}&draft=${encodeURIComponent(`Halo, saya ingin menanyakan status pesanan ${po.poNumber}.`)}`}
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
                      {['APPROVED_READY', 'EXPORTED'].includes(po.status) &&
                        (po.escrowStatus || 'UNPAID') === 'UNPAID' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleFundEscrow(po.id)}
                            className="inline-flex items-center gap-1.5 rounded-md border border-caramel bg-[#f2e4d0] px-3 py-1.5 text-xs font-semibold text-[#5c3318] hover:bg-[#e5cfa9]"
                          >
                            <CreditCard className="h-3.5 w-3.5" /> {t('Konfirmasi Dana Siap', 'Confirm Payment Ready')}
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
              ))}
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
                {t(`Lihat rincian proses AI (${myRuns[0].steps.length} langkah)`, `View AI technical trace (${myRuns[0].steps.length} steps)`)}
              </summary>
              <div className="mt-3 space-y-3">
                <span className="inline-block rounded bg-surface-muted px-2 py-0.5 font-mono text-[11px] text-ink-secondary">
                  Engine: {myRuns[0].aiEngine || 'deterministic-fallback'}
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
