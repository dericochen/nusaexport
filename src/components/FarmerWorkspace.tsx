'use client';

import React, { useState } from 'react';
import { MapPin, Send, Sprout } from 'lucide-react';
import type { CoffeeVariety, PublicUser } from '@/lib/types';
import { AppState, StatusBadge, formatIdr, formatKg } from './ui';

interface Props {
  user: PublicUser;
  state: AppState;
  tab: string;
  busy: boolean;
  onAction: (fn: () => Promise<void>) => Promise<void>;
  onFeedback: (type: 'ok' | 'err', text: string) => void;
}

export default function FarmerWorkspace({ user, state, tab, busy, onAction, onFeedback }: Props) {
  const myLots = state.harvestLots.filter((l) => l.farmerId === user.id);
  const myPartnerships = state.partnerships.filter(
    (p) => p.type === 'FARMER_TO_SUPPLIER' && p.applicantId === user.id
  );
  const suppliers = state.users.filter((u) => u.role === 'supplier');

  const [form, setForm] = useState({
    variety: 'Arabika' as CoffeeVariety,
    weightKg: '900',
    moisturePct: '11.5',
    farmGateIdrPerKg: '100000',
    latitude: '4.6320',
    longitude: '96.8450',
    eudrVerified: true,
  });

  const [applyTarget, setApplyTarget] = useState<string>(suppliers[0]?.id || '');
  const [pitch, setPitch] = useState('Mengajukan kemitraan suplai panen kopi petik merah dengan koordinat kebun EUDR terverifikasi.');
  const [proposedRate, setProposedRate] = useState('Rp100.000/kg');

  async function handleAddLot(e: React.FormEvent) {
    e.preventDefault();
    await onAction(async () => {
      const res = await fetch('/api/harvest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          variety: form.variety,
          weightKg: Number(form.weightKg),
          moisturePct: Number(form.moisturePct),
          farmGateIdrPerKg: Number(form.farmGateIdrPerKg),
          latitude: Number(form.latitude),
          longitude: Number(form.longitude),
          eudrVerified: form.eudrVerified,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mencatat lot panen');
      onFeedback('ok', `Lot ${data.lot.code} (${formatKg(data.lot.weightKg)}) tercatat di akun Anda.`);
    });
  }

  async function handleApplySupplier(e: React.FormEvent) {
    e.preventDefault();
    await onAction(async () => {
      const res = await fetch('/api/partnerships', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ counterpartyId: applyTarget, pitch, proposedRate }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengirim pengajuan');
      onFeedback('ok', 'Pengajuan kemitraan terkirim ke Supplier. Menunggu persetujuan mereka.');
    });
  }

  const lockedValueIdr = myLots
    .filter((l) => l.status === 'LOCKED')
    .reduce((s, l) => s + l.weightKg * l.farmGateIdrPerKg, 0);

  if (tab === 'apply') {
    return (
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <section className="rounded-xl border border-border bg-surface p-6">
            <h1 className="text-lg font-semibold text-ink">Ajukan diri ke Supplier / Mill</h1>
            <p className="mt-1 text-xs text-ink-secondary">
              Pilih satu atau beberapa supplier pengelola untuk bermitra. Setelah disetujui, lot panen Anda otomatis tersedia untuk mereka batch.
            </p>

            <form onSubmit={handleApplySupplier} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs text-ink-secondary">Supplier tujuan</label>
                <select
                  value={applyTarget}
                  onChange={(e) => setApplyTarget(e.target.value)}
                  className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm focus:border-accent focus:outline-none"
                >
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.organization} ({s.region})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-ink-secondary">Penawaran harga kebun</label>
                <input
                  value={proposedRate}
                  onChange={(e) => setProposedRate(e.target.value)}
                  className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-ink-secondary">Catatan pengajuan & kapasitas</label>
                <textarea
                  rows={3}
                  value={pitch}
                  onChange={(e) => setPitch(e.target.value)}
                  className="w-full resize-none rounded-lg border border-border bg-canvas px-3 py-2 text-sm focus:border-accent focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={busy || !applyTarget}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                Kirim pengajuan kemitraan
              </button>
            </form>
          </section>
        </div>

        <div className="lg:col-span-7">
          <section className="rounded-xl border border-border bg-surface p-6">
            <h2 className="text-base font-semibold text-ink">Status kemitraan Supplier Anda</h2>
            {myPartnerships.length === 0 ? (
              <p className="mt-4 rounded-lg border border-dashed border-border bg-canvas p-6 text-center text-sm text-ink-secondary">
                Belum ada pengajuan ke Supplier. Ajukan diri di formulir sebelah kiri.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {myPartnerships.map((p) => {
                  const sup = state.users.find((u) => u.id === p.targetId);
                  return (
                    <div key={p.id} className="rounded-lg border border-border bg-canvas p-4">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-medium text-ink">{sup?.organization || p.targetId}</p>
                          <p className="text-xs text-ink-muted">{sup?.name} · {sup?.region}</p>
                        </div>
                        <StatusBadge status={p.status} />
                      </div>
                      <p className="mt-2 text-xs text-ink-secondary">{p.pitch}</p>
                      <p className="mt-1.5 font-mono text-xs text-ink-muted">Usulan: {p.proposedRate}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-surface p-5">
          <p className="text-xs text-ink-secondary">Total lot Anda</p>
          <p className="mt-2 text-2xl font-semibold text-ink tabular-nums">
            {formatKg(myLots.reduce((s, l) => s + l.weightKg, 0))}
          </p>
          <p className="mt-1 text-xs text-ink-muted">{myLots.length} lot tercatat</p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-5">
          <p className="text-xs text-ink-secondary">Supplier mitra aktif</p>
          <p className="mt-2 text-2xl font-semibold text-ink tabular-nums">
            {myPartnerships.filter((p) => p.status === 'APPROVED').length}
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            {myPartnerships.filter((p) => p.status === 'PENDING').length} menunggu respons
          </p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-5">
          <p className="text-xs text-ink-secondary">Lot terkunci ekspor</p>
          <p className="mt-2 text-2xl font-semibold text-ink tabular-nums">
            {myLots.filter((l) => l.status === 'LOCKED').length}
          </p>
          <p className="mt-1 text-xs text-ink-muted">Terverifikasi di PO aktif</p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-5">
          <p className="text-xs text-ink-secondary">Estimasi pembayaran terkunci</p>
          <p className="mt-2 text-2xl font-semibold text-accent tabular-nums">{formatIdr(lockedValueIdr)}</p>
          <p className="mt-1 text-xs text-ink-muted">Harga kebun × volume lot</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <section className="rounded-xl border border-border bg-surface p-6">
            <div className="flex items-center gap-2">
              <Sprout className="h-4 w-4 text-accent" />
              <h2 className="text-base font-semibold text-ink">Catat lot panen baru</h2>
            </div>
            <p className="mt-1 text-xs text-ink-secondary">
              Lot otomatis terhubung ke profil kebun {user.organization} ({user.region}).
            </p>
            <form onSubmit={handleAddLot} className="mt-4 grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs text-ink-secondary">Varietas</label>
                <select
                  value={form.variety}
                  onChange={(e) => setForm({ ...form, variety: e.target.value as CoffeeVariety })}
                  className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm focus:border-accent focus:outline-none"
                >
                  <option value="Arabika">Arabika</option>
                  <option value="Robusta">Robusta</option>
                  <option value="Liberika">Liberika</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-ink-secondary">Berat (kg)</label>
                <input
                  type="number"
                  value={form.weightKg}
                  onChange={(e) => setForm({ ...form, weightKg: e.target.value })}
                  className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm tabular-nums focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-ink-secondary">Kadar air (%)</label>
                <input
                  type="number"
                  step="0.1"
                  value={form.moisturePct}
                  onChange={(e) => setForm({ ...form, moisturePct: e.target.value })}
                  className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm tabular-nums focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-ink-secondary">Harga (Rp/kg)</label>
                <input
                  type="number"
                  value={form.farmGateIdrPerKg}
                  onChange={(e) => setForm({ ...form, farmGateIdrPerKg: e.target.value })}
                  className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm tabular-nums focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-ink-secondary">Latitude</label>
                <input
                  type="number"
                  step="0.0001"
                  value={form.latitude}
                  onChange={(e) => setForm({ ...form, latitude: e.target.value })}
                  className="w-full rounded-lg border border-border bg-canvas px-3 py-2 font-mono text-sm tabular-nums focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-ink-secondary">Longitude</label>
                <input
                  type="number"
                  step="0.0001"
                  value={form.longitude}
                  onChange={(e) => setForm({ ...form, longitude: e.target.value })}
                  className="w-full rounded-lg border border-border bg-canvas px-3 py-2 font-mono text-sm tabular-nums focus:border-accent focus:outline-none"
                />
              </div>
              <label className="col-span-2 flex items-center gap-2 text-xs text-ink-secondary">
                <input
                  type="checkbox"
                  checked={form.eudrVerified}
                  onChange={(e) => setForm({ ...form, eudrVerified: e.target.checked })}
                  className="accent-accent"
                />
                <span>Poligon kebun bebas deforestasi (EUDR) siap</span>
              </label>
              <button
                type="submit"
                disabled={busy}
                className="col-span-2 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover disabled:opacity-50"
              >
                Simpan lot panen
              </button>
            </form>
          </section>
        </div>

        <div className="lg:col-span-7">
          <section className="rounded-xl border border-border bg-surface p-6">
            <h2 className="text-base font-semibold text-ink">Buku panen milik Anda</h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border text-ink-muted">
                    <th className="pb-2.5 font-medium">Kode Lot</th>
                    <th className="pb-2.5 font-medium">Varietas</th>
                    <th className="pb-2.5 text-right font-medium">Berat</th>
                    <th className="pb-2.5 text-right font-medium">Harga/kg</th>
                    <th className="pb-2.5 text-right font-medium">GPS</th>
                    <th className="pb-2.5 text-right font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {myLots.map((lot) => (
                    <tr key={lot.id}>
                      <td className="py-3 font-mono text-ink">{lot.code}</td>
                      <td className="py-3 text-ink-secondary">{lot.variety}</td>
                      <td className="py-3 text-right font-mono tabular-nums">{formatKg(lot.weightKg)}</td>
                      <td className="py-3 text-right font-mono tabular-nums">{formatIdr(lot.farmGateIdrPerKg)}</td>
                      <td className="py-3 text-right font-mono text-ink-muted tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3" />
                          {lot.latitude.toFixed(2)},{lot.longitude.toFixed(2)}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        <StatusBadge status={lot.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
