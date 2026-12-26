'use client';

import React, { useMemo, useState } from 'react';
import { Ban, CheckCircle2, ShieldAlert, ShieldCheck, Star } from 'lucide-react';
import type { Role, VerificationStatus } from '@/lib/types';
import OrderTimeline from './OrderTimeline';
import { AdminDisputePanel } from './TradeExtrasPanels';
import { AppState, StatusBadge, formatKg, formatUsd, roleLabel } from './ui';

interface Props {
  state: AppState;
  tab: string;
  busy: boolean;
  onAction: (fn: () => Promise<void>) => Promise<void>;
  onFeedback: (type: 'ok' | 'err', text: string) => void;
}

export default function AdminWorkspace({ state, tab, busy, onAction, onFeedback }: Props) {
  const [statusFilter, setStatusFilter] = useState<'ALL' | VerificationStatus>('ALL');
  const [roleFilter, setRoleFilter] = useState<'ALL' | Role>('ALL');

  const nonAdminUsers = useMemo(
    () => state.users.filter((u) => u.role !== 'admin'),
    [state.users]
  );

  const filteredUsers = useMemo(() => {
    return nonAdminUsers.filter((u) => {
      if (statusFilter !== 'ALL' && u.verificationStatus !== statusFilter) return false;
      if (roleFilter === 'farmer') return u.role === 'farmer' || u.role === 'supplier';
      if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
      return true;
    });
  }, [nonAdminUsers, statusFilter, roleFilter]);

  const counts = useMemo(() => {
    return {
      newUsers: nonAdminUsers.filter((u) => u.verificationStatus === 'NEW').length,
      verifiedUsers: nonAdminUsers.filter((u) => u.verificationStatus === 'VERIFIED').length,
      suspendedUsers: nonAdminUsers.filter((u) => u.verificationStatus === 'SUSPENDED').length,
      totalGmvUsd: state.purchaseOrders
        .filter((o) => o.status !== 'REJECTED')
        .reduce((s, o) => s + o.totalUsd, 0),
    };
  }, [nonAdminUsers, state.purchaseOrders]);

  async function setUserStatus(userId: string, verificationStatus: VerificationStatus) {
    await onAction(async () => {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ verificationStatus }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memperbarui status akun');
      onFeedback('ok', `Status akun ${data.user.name} diubah menjadi ${verificationStatus}.`);
    });
  }

  async function updateListing(batchId: string, patch: { verifiedListing?: boolean; featured?: boolean }) {
    await onAction(async () => {
      const res = await fetch(`/api/admin/listings/${batchId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memperbarui etalase');
      onFeedback('ok', `Katalog ${data.batch.code} diperbarui.`);
    });
  }

  async function advanceShipment(orderId: string) {
    await onAction(async () => {
      const res = await fetch(`/api/orders/${orderId}/track`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'advance_shipment' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memperbarui pengiriman');
      onFeedback('ok', data.order.note);
    });
  }

  return (
    <div className="space-y-6">
      {/* KPI strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-surface p-5">
          <p className="text-xs text-ink-secondary">Akun baru (butuh verifikasi)</p>
          <p className="mt-2 text-2xl font-semibold text-caramel tabular-nums">{counts.newUsers}</p>
          <p className="mt-1 text-xs text-ink-muted">Menunggu peninjauan Admin</p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-5">
          <p className="text-xs text-ink-secondary">Akun terverifikasi</p>
          <p className="mt-2 text-2xl font-semibold text-accent tabular-nums">{counts.verifiedUsers}</p>
          <p className="mt-1 text-xs text-ink-muted">Dari {nonAdminUsers.length} akun terdaftar</p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-5">
          <p className="text-xs text-ink-secondary">Produk etalase aktif</p>
          <p className="mt-2 text-2xl font-semibold text-ink tabular-nums">
            {state.processedBatches.filter((b) => b.status === 'READY').length}
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            {state.processedBatches.filter((b) => b.featured).length} unggulan
          </p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-5">
          <p className="text-xs text-ink-secondary">Volume transaksi platform</p>
          <p className="mt-2 text-2xl font-semibold text-ink tabular-nums">{formatUsd(counts.totalGmvUsd)}</p>
          <p className="mt-1 text-xs text-ink-muted">{state.purchaseOrders.length} pesanan & PO</p>
        </div>
      </div>

      {/* TAB 1: Verifikasi Akun */}
      {tab === 'main' && (
        <section className="rounded-xl border border-border bg-surface p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-base font-semibold text-ink">Kontrol Verifikasi Akun</h1>
              <p className="mt-0.5 text-xs text-ink-secondary">
                Pilih mana akun baru yang layak diverifikasi, mana yang tetap baru, atau nonaktifkan akun bermasalah.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(['ALL', 'NEW', 'VERIFIED', 'SUSPENDED'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                    statusFilter === st
                      ? 'border-accent bg-accent-soft text-accent'
                      : 'border-border bg-canvas text-ink-secondary hover:text-ink'
                  }`}
                >
                  {st === 'ALL'
                    ? 'Semua status'
                    : st === 'NEW'
                    ? `Baru (${counts.newUsers})`
                    : st === 'VERIFIED'
                    ? `Terverifikasi (${counts.verifiedUsers})`
                    : `Nonaktif (${counts.suspendedUsers})`}
                </button>
              ))}

              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value as 'ALL' | Role)}
                className="rounded-lg border border-border bg-canvas px-2.5 py-1.5 text-xs text-ink focus:border-accent focus:outline-none"
              >
                <option value="ALL">Semua peran</option>
                <option value="farmer">Petani / Koperasi</option>
                <option value="exporter">Pengekspor</option>
                <option value="buyer">Pembeli Global</option>
              </select>
            </div>
          </div>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border text-ink-muted">
                  <th className="pb-2.5 font-medium">Pengguna & Usaha</th>
                  <th className="pb-2.5 font-medium">Peran</th>
                  <th className="pb-2.5 font-medium">Wilayah</th>
                  <th className="pb-2.5 font-medium">Status</th>
                  <th className="pb-2.5 text-right font-medium">Tindakan Admin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredUsers.map((u) => (
                  <tr key={u.id}>
                    <td className="py-3">
                      <p className="font-medium text-ink">{u.name}</p>
                      <p className="text-[11px] text-ink-secondary">{u.organization}</p>
                      <p className="font-mono text-[11px] text-ink-muted">@{u.username} · {u.email}</p>
                    </td>
                    <td className="py-3 text-ink-secondary">{roleLabel(u.role)}</td>
                    <td className="py-3 text-ink-secondary">{u.region}</td>
                    <td className="py-3">
                      <StatusBadge status={u.verificationStatus} />
                    </td>
                    <td className="py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {u.verificationStatus !== 'VERIFIED' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => setUserStatus(u.id, 'VERIFIED')}
                            className="inline-flex items-center gap-1 rounded-md bg-accent px-2.5 py-1 text-xs font-medium text-white hover:bg-accent-hover disabled:opacity-50"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Verifikasi
                          </button>
                        )}
                        {u.verificationStatus === 'VERIFIED' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => setUserStatus(u.id, 'NEW')}
                            className="inline-flex items-center gap-1 rounded-md border border-border bg-canvas px-2.5 py-1 text-xs text-ink-secondary hover:text-ink"
                          >
                            <ShieldAlert className="h-3.5 w-3.5" /> Tandai Baru
                          </button>
                        )}
                        {u.verificationStatus !== 'SUSPENDED' ? (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => setUserStatus(u.id, 'SUSPENDED')}
                            className="inline-flex items-center gap-1 rounded-md border border-[#e7cbc6] bg-[#f7ebe9] px-2.5 py-1 text-xs text-[#8a2f22] hover:opacity-90"
                          >
                            <Ban className="h-3.5 w-3.5" /> Nonaktifkan
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => setUserStatus(u.id, 'NEW')}
                            className="inline-flex items-center gap-1 rounded-md border border-border bg-canvas px-2.5 py-1 text-xs text-ink"
                          >
                            Aktifkan
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 2: Kurasi Etalase Marketplace */}
      {tab === 'listings' && (
        <section className="rounded-xl border border-border bg-surface p-6">
          <h1 className="text-base font-semibold text-ink">Kurasi Katalog Marketplace Kopi</h1>
          <p className="mt-1 text-xs text-ink-secondary">
            Tentukan batch mana yang mendapat lencana Terverifikasi Admin dan tampil sebagai Unggulan di etalase global.
          </p>
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {state.processedBatches.map((b) => (
              <div key={b.id} className="overflow-hidden rounded-xl border border-border bg-canvas">
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#2e1a10]">
                  <img
                    src={b.imageUrl || '/images/slide-mill.jpg'}
                    alt={b.code}
                    width={960}
                    height={540}
                    loading="lazy"
                    decoding="async"
                    onError={(e) => {
                      const el = e.currentTarget;
                      if (!el.src.endsWith('/images/slide-mill.jpg')) {
                        el.src = '/images/slide-mill.jpg';
                      }
                    }}
                    className="block h-full w-full object-cover object-center"
                  />
                </div>
                <div className="p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-medium text-ink">{b.code}</span>
                    <StatusBadge status={b.status} />
                  </div>
                  <p className="mt-1 text-sm font-semibold text-ink">{b.variety} {b.region}</p>
                  <p className="text-xs text-ink-secondary">{b.processorName} · {b.processMethod} · SCA {b.cuppingScore}</p>
                  <p className="mt-1.5 font-mono text-xs text-ink tabular-nums">
                    {formatUsd(b.unitPriceUsd)}/kg · Stok {formatKg(b.availableKg)}
                  </p>
                  <div className="mt-3 flex items-center gap-2 border-t border-border pt-3">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => updateListing(b.id, { verifiedListing: !b.verifiedListing })}
                      className={`inline-flex flex-1 items-center justify-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                        b.verifiedListing
                          ? 'border-accent bg-accent-soft text-accent'
                          : 'border-border bg-surface text-ink-secondary'
                      }`}
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      {b.verifiedListing ? 'Terverifikasi' : 'Verifikasi'}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => updateListing(b.id, { featured: !b.featured })}
                      className={`inline-flex flex-1 items-center justify-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                        b.featured
                          ? 'border-caramel bg-[#f5e7d5] text-[#5c3318]'
                          : 'border-border bg-surface text-ink-secondary'
                      }`}
                    >
                      <Star className="h-3.5 w-3.5" />
                      {b.featured ? 'Unggulan' : 'Jadikan Unggulan'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TAB 3: Monitoring Transaksi Global */}
      {tab === 'orders' && (
        <div className="space-y-6">
        <AdminDisputePanel
          state={state}
          onChanged={() => onAction(async () => {})}
          onFeedback={onFeedback}
        />
        <section className="rounded-xl border border-border bg-surface p-6">
          <h1 className="text-base font-semibold text-ink">Monitoring Pesanan Borongan & Ekspor B2B</h1>
          {state.purchaseOrders.length === 0 ? (
            <p className="mt-4 rounded-lg border border-dashed border-border bg-canvas p-6 text-center text-xs text-ink-secondary">
              Belum ada pesanan borongan atau PO yang tercatat.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {state.purchaseOrders.map((po) => (
                <div key={po.id} className="rounded-lg border border-border bg-canvas p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-medium text-ink">{po.poNumber}</span>
                      <span className="rounded bg-surface-muted px-2 py-0.5 font-mono text-[11px] text-ink-secondary">
                        {po.orderChannel}
                      </span>
                      <StatusBadge status={po.status} />
                    </div>
                    <span className="font-mono text-sm font-semibold text-ink tabular-nums">
                      {formatUsd(po.totalUsd)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-ink-secondary">
                    Pembeli: {po.buyerName} · Tujuan {po.destinationCountry} ({po.incoterms}) · {formatKg(po.allocatedKg)} ({po.allocations.length} koperasi/petani)
                  </p>
                  <OrderTimeline order={po} />
                  {['APPROVED_READY', 'EXPORTED'].includes(po.status) && (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5">
                      <div className="flex items-center gap-2">
                        <StatusBadge status={po.escrowStatus || 'UNPAID'} />
                        <StatusBadge status={po.shipmentStage || 'PREPARING'} />
                      </div>
                      {po.shipmentStage !== 'DELIVERED' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => advanceShipment(po.id)}
                          className="rounded-md bg-accent px-3 py-1 text-xs font-medium text-white hover:bg-accent-hover disabled:opacity-50"
                        >
                          Lanjut tahap pengiriman →
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
        </div>
      )}
    </div>
  );
}
