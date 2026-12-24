'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, Download, ShieldCheck, ShoppingBag } from 'lucide-react';
import type { PublicUser } from '@/lib/types';
import { AppState, StatusBadge, formatIdr, formatKg, formatUsd } from './ui';

interface Props {
  user: PublicUser;
  state: AppState;
}

export default function BuyerWorkspace({ user, state }: Props) {
  const myOrders = state.purchaseOrders.filter((po) => po.exporterId === user.id);
  const myRuns = state.agentRuns.filter((r) => r.exporterId === user.id);

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-roast p-6 text-[#f7efe4]">
        <div>
          <p className="font-mono text-xs text-caramel">Pembeli Global · Borongan & Ekspor Langsung</p>
          <h1 className="mt-1 text-xl font-semibold text-[#fffaf2]">
            Belanja kopi langsung dari supplier & petani Indonesia
          </h1>
          <p className="mt-1 text-xs text-[#cbb8a4]">
            Pilih beberapa supplier dalam satu keranjang, dapatkan diskon harga borongan otomatis, dan unduh Export Pack PDF setelah supplier mengonfirmasi stok.
          </p>
        </div>
        <Link
          href="/marketplace"
          className="inline-flex items-center gap-2 rounded-lg bg-caramel px-4 py-2.5 text-sm font-semibold text-roast hover:bg-crema"
        >
          <ShoppingBag className="h-4 w-4" />
          Buka Katalog Marketplace
          <ArrowRight className="h-4 w-4" />
        </Link>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-xl border border-border bg-surface p-6 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-ink">Pesanan Borongan Anda</h2>
            <span className="font-mono text-xs text-ink-muted">{myOrders.length} pesanan</span>
          </div>

          {myOrders.length === 0 ? (
            <div className="mt-4 rounded-lg border border-dashed border-border bg-canvas p-8 text-center">
              <p className="text-sm text-ink-secondary">Belum ada pesanan borongan.</p>
              <Link
                href="/marketplace"
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-accent hover:underline"
              >
                Jelajahi Katalog Kopi Nusantara <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {myOrders.map((po) => (
                <div key={po.id} className="rounded-lg border border-border bg-canvas p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-medium text-ink">{po.poNumber}</span>
                      <StatusBadge status={po.status} />
                    </div>
                    <span className="font-mono text-sm font-semibold text-ink tabular-nums">
                      {formatUsd(po.totalUsd)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-ink-secondary">
                    {formatKg(po.allocatedKg)} · {po.incoterms} {po.destinationCountry} · {formatIdr(po.totalIdr)}
                  </p>
                  <div className="mt-3 space-y-1.5 rounded-lg border border-border bg-surface p-3">
                    <p className="text-[11px] font-medium text-ink-muted">Konfirmasi stok per Supplier (Gate 2):</p>
                    {po.allocations.map((alloc) => (
                      <div key={alloc.batchId} className="flex items-center justify-between text-xs">
                        <span className="text-ink">
                          {alloc.supplierName} ({alloc.batchCode} · {formatKg(alloc.allocatedKg)})
                        </span>
                        <StatusBadge
                          status={alloc.approvedAt ? 'APPROVED' : alloc.rejectedAt ? 'REJECTED' : 'PENDING'}
                        />
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-xs text-ink-muted">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      HS {po.hsCode} · {po.complianceStatus}
                    </span>
                    {['APPROVED_READY', 'EXPORTED'].includes(po.status) && (
                      <a
                        href={`/api/orders/${po.id}/export`}
                        className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-accent-hover"
                      >
                        <Download className="h-3.5 w-3.5" /> Unduh Export Pack PDF
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-border bg-surface p-6 lg:col-span-5">
          <h2 className="text-base font-semibold text-ink">Jejak Agen Kepatuhan Ekspor</h2>
          {myRuns.length === 0 ? (
            <p className="mt-4 text-xs text-ink-secondary">
              Saat Anda checkout borongan di Marketplace, agen otomatis memeriksa EUDR, kurs FX, dan dokumen negara tujuan di sini.
            </p>
          ) : (
            <ol className="relative mt-4 space-y-3 border-l border-border pl-4">
              {myRuns[0].steps.map((s) => (
                <li key={s.step} className="relative">
                  <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-accent ring-4 ring-surface" />
                  <p className="font-mono text-xs font-medium text-ink">{s.tool}</p>
                  <p className="mt-0.5 text-xs text-ink-secondary">{s.summary}</p>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}
