'use client';

import React, { useState } from 'react';
import { Check, CheckCircle2, Send, UserPlus, X } from 'lucide-react';
import type { ProcessMethod, PublicUser } from '@/lib/types';
import { AppState, StatusBadge, formatIdr, formatKg, formatUsd } from './ui';

interface Props {
  user: PublicUser;
  state: AppState;
  tab: string;
  busy: boolean;
  onAction: (fn: () => Promise<void>) => Promise<void>;
  onFeedback: (type: 'ok' | 'err', text: string) => void;
}

export default function SupplierWorkspace({ user, state, tab, busy, onAction, onFeedback }: Props) {
  const farmerPartnerships = state.partnerships.filter(
    (p) => p.type === 'FARMER_TO_SUPPLIER' && p.targetId === user.id
  );
  const approvedFarmerIds = new Set(
    farmerPartnerships.filter((p) => p.status === 'APPROVED').map((p) => p.applicantId)
  );
  const pendingFarmerApps = farmerPartnerships.filter((p) => p.status === 'PENDING');

  const partnerAvailableLots = state.harvestLots.filter(
    (l) => l.status === 'AVAILABLE' && (l.farmerId === user.id || approvedFarmerIds.has(l.farmerId))
  );
  const myBatches = state.processedBatches.filter((b) => b.supplierId === user.id);

  // POs where this supplier has an allocation
  const myOrders = state.purchaseOrders.filter((po) =>
    po.allocations.some((a) => a.supplierId === user.id)
  );
  const pendingGate2 = myOrders.filter(
    (po) =>
      po.status === 'AWAITING_SUPPLIERS' &&
      po.allocations.some((a) => a.supplierId === user.id && !a.approvedAt && !a.rejectedAt)
  );

  const exporterPartnerships = state.partnerships.filter(
    (p) => p.type === 'SUPPLIER_TO_EXPORTER' && p.applicantId === user.id
  );
  const exporters = state.users.filter((u) => u.role === 'exporter');
  const unpartneredFarmers = state.users.filter(
    (u) =>
      u.role === 'farmer' &&
      !farmerPartnerships.some((p) => p.applicantId === u.id && p.status !== 'REJECTED')
  );

  const [selectedLotIds, setSelectedLotIds] = useState<string[]>([]);
  const [batchForm, setBatchForm] = useState({
    processMethod: 'Washed' as ProcessMethod,
    cuppingScore: '85.8',
    unitPriceUsd: '8.75',
    minOrderKg: '25',
    tier1MinKg: '100',
    tier1Pct: '6',
    tier2MinKg: '500',
    tier2Pct: '12',
  });

  const activeShipments = myOrders.filter((po) =>
    ['APPROVED_READY', 'EXPORTED'].includes(po.status)
  );

  const [applyExporterId, setApplyExporterId] = useState(exporters[0]?.id || '');
  const [exporterPitch, setExporterPitch] = useState(
    'Mengajukan kemitraan suplai batch green bean siap ekspor dengan ketertelusuran petani lengkap.'
  );
  const [exporterRate, setExporterRate] = useState('USD 8.65/kg FOB');

  function toggleLot(id: string) {
    setSelectedLotIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function handleDecideFarmer(id: string, decision: 'approve' | 'reject') {
    await onAction(async () => {
      const res = await fetch(`/api/partnerships/${id}/decide`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memproses pengajuan petani');
      onFeedback('ok', decision === 'approve' ? 'Petani disetujui masuk ke jaringan pasokan Anda.' : 'Pengajuan petani ditolak.');
    });
  }

  async function handleSelectFarmer(farmerId: string) {
    await onAction(async () => {
      const res = await fetch('/api/partnerships', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          counterpartyId: farmerId,
          pitch: `Dipilih langsung sebagai petani mitra oleh ${user.organization}.`,
          proposedRate: 'Sesuai harga kebun lot',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memilih petani');
      onFeedback('ok', 'Petani ditambahkan ke jaringan mitra Anda.');
    });
  }

  async function handleCreateBatch(e: React.FormEvent) {
    e.preventDefault();
    await onAction(async () => {
      const res = await fetch('/api/batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          processMethod: batchForm.processMethod,
          cuppingScore: Number(batchForm.cuppingScore),
          unitPriceUsd: Number(batchForm.unitPriceUsd),
          minOrderKg: Number(batchForm.minOrderKg),
          tier1MinKg: Number(batchForm.tier1MinKg),
          tier1Pct: Number(batchForm.tier1Pct),
          tier2MinKg: Number(batchForm.tier2MinKg),
          tier2Pct: Number(batchForm.tier2Pct),
          lotIds: selectedLotIds,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal merilis batch');
      setSelectedLotIds([]);
      onFeedback('ok', `Batch ${data.batch.code} (${formatKg(data.batch.readyKg)}) siap ditawarkan ke pengekspor.`);
    });
  }

  async function handleGate2(orderId: string, decision: 'approve' | 'reject') {
    await onAction(async () => {
      const res = await fetch(`/api/orders/${orderId}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memproses Gate 2');
      onFeedback('ok', data.order.note);
    });
  }

  async function handleAdvanceShipment(orderId: string) {
    await onAction(async () => {
      const res = await fetch(`/api/orders/${orderId}/track`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'advance_shipment' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memperbarui status pengiriman');
      onFeedback('ok', data.order.note);
    });
  }

  async function handleApplyExporter(e: React.FormEvent) {
    e.preventDefault();
    await onAction(async () => {
      const res = await fetch('/api/partnerships', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          counterpartyId: applyExporterId,
          pitch: exporterPitch,
          proposedRate: exporterRate,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengajukan diri ke pengekspor');
      onFeedback('ok', 'Pengajuan kemitraan terkirim ke Pengekspor.');
    });
  }

  if (tab === 'farmers') {
    return (
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <section className="rounded-xl border border-border bg-surface p-6">
            <div className="flex items-center justify-between">
              <h1 className="text-base font-semibold text-ink">Pengajuan masuk dari Petani</h1>
              <span className="font-mono text-xs text-ink-muted">{pendingFarmerApps.length} menunggu</span>
            </div>
            {pendingFarmerApps.length === 0 ? (
              <p className="mt-4 rounded-lg border border-dashed border-border bg-canvas p-5 text-center text-xs text-ink-secondary">
                Tidak ada pengajuan petani baru saat ini.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {pendingFarmerApps.map((p) => {
                  const farmer = state.users.find((u) => u.id === p.applicantId);
                  return (
                    <div key={p.id} className="rounded-lg border border-border bg-canvas p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-medium text-ink">{farmer?.name}</p>
                          <p className="text-xs text-ink-secondary">{farmer?.organization} · {farmer?.region}</p>
                        </div>
                        <span className="font-mono text-xs text-ink">{p.proposedRate}</span>
                      </div>
                      <p className="mt-2 text-xs text-ink-secondary">{p.pitch}</p>
                      <div className="mt-3 flex justify-end gap-2">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleDecideFarmer(p.id, 'reject')}
                          className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-3 py-1.5 text-xs text-ink-secondary hover:text-ink"
                        >
                          <X className="h-3.5 w-3.5" /> Tolak
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleDecideFarmer(p.id, 'approve')}
                          className="inline-flex items-center gap-1 rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-accent-hover"
                        >
                          <Check className="h-3.5 w-3.5" /> Terima jadi mitra
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="rounded-xl border border-border bg-surface p-6">
            <h2 className="text-base font-semibold text-ink">Petani mitra aktif ({approvedFarmerIds.size})</h2>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {Array.from(approvedFarmerIds).map((fid) => {
                const f = state.users.find((u) => u.id === fid);
                const availKg = state.harvestLots
                  .filter((l) => l.farmerId === fid && l.status === 'AVAILABLE')
                  .reduce((s, l) => s + l.weightKg, 0);
                if (!f) return null;
                return (
                  <div key={fid} className="rounded-lg border border-border bg-canvas p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium text-ink">{f.name}</p>
                      <StatusBadge status="APPROVED" />
                    </div>
                    <p className="mt-0.5 text-xs text-ink-secondary">{f.organization}</p>
                    <p className="mt-1.5 font-mono text-xs text-ink-muted">
                      Lot tersedia: {formatKg(availKg)}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        <div className="lg:col-span-5">
          <section className="rounded-xl border border-border bg-surface p-6">
            <h2 className="text-base font-semibold text-ink">Pilih petani tambahan</h2>
            <p className="mt-1 text-xs text-ink-secondary">
              Tambahkan beberapa petani langsung ke jaringan pasokan mill Anda.
            </p>
            <div className="mt-4 space-y-2.5">
              {unpartneredFarmers.length === 0 ? (
                <p className="rounded-lg bg-canvas p-4 text-xs text-ink-secondary">
                  Seluruh petani terdaftar sudah terhubung dengan akun Anda.
                </p>
              ) : (
                unpartneredFarmers.map((f) => (
                  <div key={f.id} className="flex items-center justify-between gap-3 rounded-lg border border-border bg-canvas p-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink">{f.name}</p>
                      <p className="truncate text-xs text-ink-secondary">{f.region}</p>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleSelectFarmer(f.id)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-ink hover:border-accent"
                    >
                      <UserPlus className="h-3.5 w-3.5" /> Pilih
                    </button>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      </div>
    );
  }

  if (tab === 'exporters') {
    return (
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <section className="rounded-xl border border-border bg-surface p-6">
            <h1 className="text-base font-semibold text-ink">Ajukan diri ke Pengekspor</h1>
            <p className="mt-1 text-xs text-ink-secondary">
              Setelah disetujui Pengekspor, batch siap ekspor Anda otomatis masuk radar agen pengadaan mereka.
            </p>
            <form onSubmit={handleApplyExporter} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs text-ink-secondary">Pengekspor tujuan</label>
                <select
                  value={applyExporterId}
                  onChange={(e) => setApplyExporterId(e.target.value)}
                  className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm focus:border-accent focus:outline-none"
                >
                  {exporters.map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      {ex.organization} ({ex.region})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-ink-secondary">Indikasi harga FOB</label>
                <input
                  value={exporterRate}
                  onChange={(e) => setExporterRate(e.target.value)}
                  className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-ink-secondary">Profil kualitas & kapasitas</label>
                <textarea
                  rows={3}
                  value={exporterPitch}
                  onChange={(e) => setExporterPitch(e.target.value)}
                  className="w-full resize-none rounded-lg border border-border bg-canvas px-3 py-2 text-sm focus:border-accent focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" /> Ajukan kemitraan
              </button>
            </form>
          </section>
        </div>

        <div className="lg:col-span-7">
          <section className="rounded-xl border border-border bg-surface p-6">
            <h2 className="text-base font-semibold text-ink">Status kemitraan Pengekspor</h2>
            <div className="mt-4 space-y-3">
              {exporterPartnerships.length === 0 ? (
                <p className="rounded-lg border border-dashed border-border bg-canvas p-5 text-center text-xs text-ink-secondary">
                  Belum ada pengajuan ke Pengekspor.
                </p>
              ) : (
                exporterPartnerships.map((p) => {
                  const ex = state.users.find((u) => u.id === p.targetId);
                  return (
                    <div key={p.id} className="rounded-lg border border-border bg-canvas p-4">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-medium text-ink">{ex?.organization}</p>
                          <p className="text-xs text-ink-muted">{ex?.name} · {ex?.region}</p>
                        </div>
                        <StatusBadge status={p.status} />
                      </div>
                      <p className="mt-2 text-xs text-ink-secondary">{p.pitch}</p>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="space-y-6 lg:col-span-7">
        <section className="rounded-xl border border-border bg-surface p-6">
          <div className="flex items-center justify-between">
            <h1 className="text-base font-semibold text-ink">Gate 2 · PO menunggu konfirmasi Anda</h1>
            <span className="font-mono text-xs text-ink-muted">{pendingGate2.length} PO</span>
          </div>
          {pendingGate2.length === 0 ? (
            <p className="mt-4 rounded-lg border border-dashed border-border bg-canvas p-5 text-center text-xs text-ink-secondary">
              Belum ada PO yang dialokasikan ke {user.organization} untuk dikonfirmasi saat ini.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {pendingGate2.map((po) => {
                const myAlloc = po.allocations.find((a) => a.supplierId === user.id);
                return (
                  <div key={po.id} className="rounded-lg border border-border bg-canvas p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-sm font-medium text-ink">{po.poNumber}</span>
                      <StatusBadge status={po.status} />
                    </div>
                    <p className="mt-1 text-xs text-ink-secondary">
                      Dari {po.exporterName} (Tujuan {po.destinationCountry}) · Alokasi Anda:{' '}
                      <span className="font-mono font-medium text-ink">
                        {myAlloc?.batchCode} · {formatKg(myAlloc?.allocatedKg || 0)}
                      </span>
                    </p>
                    <div className="mt-3 flex justify-end gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleGate2(po.id, 'reject')}
                        className="rounded-md border border-border bg-surface px-3 py-1.5 text-xs text-ink-secondary hover:text-ink"
                      >
                        Tolak alokasi
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleGate2(po.id, 'approve')}
                        className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-accent-hover"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Konfirmasi & Kunci Stok
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-border bg-surface p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-ink">Pengiriman & Escrow Aktif</h2>
            <span className="font-mono text-xs text-ink-muted">{activeShipments.length} PO</span>
          </div>
          {activeShipments.length === 0 ? (
            <p className="mt-4 rounded-lg border border-dashed border-border bg-canvas p-4 text-center text-xs text-ink-secondary">
              Belum ada pengiriman aktif. Setelah Gate 2 selesai, perbarui progres kargo di sini.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {activeShipments.map((po) => (
                <div key={po.id} className="rounded-lg border border-border bg-canvas p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-sm font-medium text-ink">{po.poNumber}</span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <StatusBadge status={po.escrowStatus || 'UNPAID'} />
                      <StatusBadge status={po.shipmentStage || 'PREPARING'} />
                    </div>
                  </div>
                  <p className="mt-1 text-xs text-ink-secondary">
                    Tujuan {po.destinationCountry} ({po.incoterms}) · {formatKg(po.allocatedKg)} · {formatUsd(po.totalUsd)}
                  </p>
                  {po.shippingAddress && (
                    <p className="mt-0.5 text-[11px] text-ink-secondary">
                      Alamat: {po.shippingAddress.recipientName} ({po.shippingAddress.phone}) — {po.shippingAddress.streetAddress}, {po.shippingAddress.city} {po.shippingAddress.postalCode}
                    </p>
                  )}
                  <p className="mt-0.5 text-[11px] text-ink-muted">{po.note}</p>
                  {po.shipmentStage !== 'DELIVERED' && (
                    <div className="mt-3 flex justify-end">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleAdvanceShipment(po.id)}
                        className="rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-accent-hover disabled:opacity-50"
                      >
                        Lanjut tahap pengiriman →
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-border bg-surface p-6">
          <h2 className="text-base font-semibold text-ink">Batch siap ekspor milik Anda</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border text-ink-muted">
                  <th className="pb-2.5 font-medium">Batch</th>
                  <th className="pb-2.5 font-medium">Varietas</th>
                  <th className="pb-2.5 text-right font-medium">Cupping</th>
                  <th className="pb-2.5 text-right font-medium">Tersedia</th>
                  <th className="pb-2.5 text-right font-medium">FOB/kg</th>
                  <th className="pb-2.5 text-right font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {myBatches.map((b) => (
                  <tr key={b.id}>
                    <td className="py-3 font-mono text-ink">{b.code}</td>
                    <td className="py-3 text-ink-secondary">{b.variety} · {b.processMethod}</td>
                    <td className="py-3 text-right font-mono tabular-nums">{b.cuppingScore}</td>
                    <td className="py-3 text-right font-mono tabular-nums">{formatKg(b.availableKg)}</td>
                    <td className="py-3 text-right font-mono tabular-nums">{formatUsd(b.unitPriceUsd)}</td>
                    <td className="py-3 text-right"><StatusBadge status={b.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <div className="lg:col-span-5">
        <section className="rounded-xl border border-border bg-surface p-6">
          <h2 className="text-base font-semibold text-ink">Gabungkan lot petani mitra jadi batch</h2>
          <p className="mt-1 text-xs text-ink-secondary">
            Hanya lot dari petani yang sudah Anda terima sebagai mitra yang muncul di sini.
          </p>
          <form onSubmit={handleCreateBatch} className="mt-4 space-y-4">
            <div className="space-y-2">
              {partnerAvailableLots.length === 0 ? (
                <p className="rounded-lg bg-canvas p-3 text-xs text-ink-secondary">
                  Belum ada lot tersedia dari petani mitra. Terima pengajuan petani di tab Pengajuan Petani.
                </p>
              ) : (
                partnerAvailableLots.map((lot) => {
                  const checked = selectedLotIds.includes(lot.id);
                  return (
                    <label
                      key={lot.id}
                      className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-xs ${
                        checked ? 'border-accent bg-accent-soft' : 'border-border bg-canvas'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleLot(lot.id)}
                          className="accent-accent"
                        />
                        <div>
                          <p className="font-mono font-medium text-ink">{lot.code} · {lot.variety}</p>
                          <p className="text-ink-secondary">{lot.farmerName} · {formatIdr(lot.farmGateIdrPerKg)}/kg</p>
                        </div>
                      </div>
                      <span className="font-mono text-ink tabular-nums">{formatKg(lot.weightKg)}</span>
                    </label>
                  );
                })
              )}
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="mb-1 block text-xs text-ink-secondary">Proses</label>
                <select
                  value={batchForm.processMethod}
                  onChange={(e) => setBatchForm({ ...batchForm, processMethod: e.target.value as ProcessMethod })}
                  className="w-full rounded-lg border border-border bg-canvas px-2.5 py-2 text-xs focus:border-accent focus:outline-none"
                >
                  <option value="Washed">Washed</option>
                  <option value="Wet-Hulled">Wet-Hulled</option>
                  <option value="Natural">Natural</option>
                  <option value="Honey">Honey</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-ink-secondary">Cupping</label>
                <input
                  type="number"
                  step="0.1"
                  value={batchForm.cuppingScore}
                  onChange={(e) => setBatchForm({ ...batchForm, cuppingScore: e.target.value })}
                  className="w-full rounded-lg border border-border bg-canvas px-2.5 py-2 text-xs tabular-nums focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-ink-secondary">FOB (USD)</label>
                <input
                  type="number"
                  step="0.05"
                  value={batchForm.unitPriceUsd}
                  onChange={(e) => setBatchForm({ ...batchForm, unitPriceUsd: e.target.value })}
                  className="w-full rounded-lg border border-border bg-canvas px-2.5 py-2 text-xs tabular-nums focus:border-accent focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5 rounded-lg border border-border bg-canvas p-3">
              <div>
                <label className="mb-1 block text-[11px] text-ink-secondary">MOQ (kg)</label>
                <input
                  type="number"
                  min={10}
                  value={batchForm.minOrderKg}
                  onChange={(e) => setBatchForm({ ...batchForm, minOrderKg: e.target.value })}
                  className="w-full rounded-md border border-border bg-surface px-2 py-1.5 text-xs tabular-nums"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-ink-secondary">Grosir 1 (%) ≥{batchForm.tier1MinKg}kg</label>
                <input
                  type="number"
                  min={0}
                  max={30}
                  value={batchForm.tier1Pct}
                  onChange={(e) => setBatchForm({ ...batchForm, tier1Pct: e.target.value })}
                  className="w-full rounded-md border border-border bg-surface px-2 py-1.5 text-xs tabular-nums"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-ink-secondary">Grosir 2 (%) ≥{batchForm.tier2MinKg}kg</label>
                <input
                  type="number"
                  min={0}
                  max={35}
                  value={batchForm.tier2Pct}
                  onChange={(e) => setBatchForm({ ...batchForm, tier2Pct: e.target.value })}
                  className="w-full rounded-md border border-border bg-surface px-2 py-1.5 text-xs tabular-nums"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={busy || selectedLotIds.length === 0}
              className="w-full rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover disabled:opacity-50"
            >
              Rilis batch siap ekspor
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
