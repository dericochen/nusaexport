'use client';

import React, { useState } from 'react';
import { FileUp, MapPin, Pencil, Sprout, Trash2 } from 'lucide-react';
import type { CoffeeVariety, HarvestLot, PublicUser } from '@/lib/types';
import { useLang } from './LanguageProvider';
import { AppState, StatusBadge, formatIdr, formatKg } from './ui';

interface Props {
  user: PublicUser;
  state: AppState;
  busy: boolean;
  onAction: (fn: () => Promise<void>) => Promise<void>;
  onFeedback: (type: 'ok' | 'err', text: string) => void;
}

export default function FarmerWorkspace({ user, state, busy, onAction, onFeedback }: Props) {
  const { t } = useLang();
  const myLots = state.harvestLots.filter((l) => l.farmerId === user.id);
  const myPartnerships = state.partnerships.filter(
    (p) => p.type === 'FARMER_TO_SUPPLIER' && p.applicantId === user.id
  );

  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    variety: 'Arabika' as CoffeeVariety,
    weightKg: '900',
    moisturePct: '11.5',
    farmGateIdrPerKg: '100000',
    latitude: '4.6320',
    longitude: '96.8450',
    eudrVerified: true,
    geoJsonName: '',
    geoJsonSnippet: '',
  });

  function startEdit(lot: HarvestLot) {
    setEditingId(lot.id);
    setForm({
      variety: lot.variety,
      weightKg: String(lot.weightKg),
      moisturePct: String(lot.moisturePct),
      farmGateIdrPerKg: String(lot.farmGateIdrPerKg),
      latitude: String(lot.latitude),
      longitude: String(lot.longitude),
      eudrVerified: lot.eudrVerified,
      geoJsonName: lot.geoJsonName || '',
      geoJsonSnippet: lot.geoJsonSnippet || '',
    });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm({
      variety: 'Arabika',
      weightKg: '900',
      moisturePct: '11.5',
      farmGateIdrPerKg: '100000',
      latitude: '4.6320',
      longitude: '96.8450',
      eudrVerified: true,
      geoJsonName: '',
      geoJsonSnippet: '',
    });
  }

  async function handleGeoJsonUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 200_000) {
      onFeedback('err', 'Ukuran file GeoJSON maksimal 200 KB.');
      return;
    }
    try {
      const text = await file.text();
      const json = JSON.parse(text) as Record<string, unknown>;
      // Try extracting first coordinate pair [lng, lat] if standard GeoJSON
      const extractPair = (node: unknown): [number, number] | null => {
        if (Array.isArray(node)) {
          if (
            node.length >= 2 &&
            typeof node[0] === 'number' &&
            typeof node[1] === 'number'
          ) {
            return [node[0], node[1]];
          }
          for (const item of node) {
            const found = extractPair(item);
            if (found) return found;
          }
        } else if (node && typeof node === 'object') {
          for (const val of Object.values(node as Record<string, unknown>)) {
            const found = extractPair(val);
            if (found) return found;
          }
        }
        return null;
      };
      const pair = extractPair(json);
      setForm((prev) => ({
        ...prev,
        geoJsonName: file.name,
        geoJsonSnippet: text.slice(0, 1800),
        eudrVerified: true,
        ...(pair ? { longitude: pair[0].toFixed(4), latitude: pair[1].toFixed(4) } : {}),
      }));
      onFeedback('ok', `Berkas poligon ${file.name} berhasil dibaca${pair ? ' & koordinat terisi otomatis' : ''}.`);
    } catch {
      onFeedback('err', 'File tidak berformat GeoJSON/JSON yang valid.');
    }
  }

  async function handleSubmitLot(e: React.FormEvent) {
    e.preventDefault();
    await onAction(async () => {
      const payload = {
        variety: form.variety,
        weightKg: Number(form.weightKg),
        moisturePct: Number(form.moisturePct),
        farmGateIdrPerKg: Number(form.farmGateIdrPerKg),
        latitude: Number(form.latitude),
        longitude: Number(form.longitude),
        eudrVerified: form.eudrVerified,
        geoJsonName: form.geoJsonName || undefined,
        geoJsonSnippet: form.geoJsonSnippet || undefined,
      };
      const url = editingId ? `/api/harvest/${editingId}` : '/api/harvest';
      const method = editingId ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan lot panen');
      onFeedback(
        'ok',
        editingId
          ? `Lot ${data.lot.code} berhasil diperbarui.`
          : `Lot ${data.lot.code} (${formatKg(data.lot.weightKg)}) tercatat di akun Anda.`
      );
      cancelEdit();
    });
  }

  async function handleDeleteLot(lot: HarvestLot) {
    if (!window.confirm(`Hapus lot panen ${lot.code}?`)) return;
    await onAction(async () => {
      const res = await fetch(`/api/harvest/${lot.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menghapus lot');
      onFeedback('ok', `Lot ${lot.code} dihapus.`);
      if (editingId === lot.id) cancelEdit();
    });
  }

  const lockedValueIdr = myLots
    .filter((l) => l.status === 'LOCKED')
    .reduce((s, l) => s + l.weightKg * l.farmGateIdrPerKg, 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-surface p-5">
          <p className="text-xs text-ink-secondary">{t('Total lot Anda', 'Your Total Harvest Volume')}</p>
          <p className="mt-2 text-2xl font-semibold text-ink tabular-nums">
            {formatKg(myLots.reduce((s, l) => s + l.weightKg, 0))}
          </p>
          <p className="mt-1 text-xs text-ink-muted">{myLots.length} {t('lot tercatat', 'lots recorded')}</p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-5">
          <p className="text-xs text-ink-secondary">{t('Kemitraan aktif', 'Active Partnerships')}</p>
          <p className="mt-2 text-2xl font-semibold text-ink tabular-nums">
            {myPartnerships.filter((p) => p.status === 'APPROVED').length}
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            {myPartnerships.filter((p) => p.status === 'PENDING').length} {t('menunggu respons', 'awaiting reply')}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-5">
          <p className="text-xs text-ink-secondary">{t('Lot terkunci ekspor', 'Export-Locked Lots')}</p>
          <p className="mt-2 text-2xl font-semibold text-ink tabular-nums">
            {myLots.filter((l) => l.status === 'LOCKED').length}
          </p>
          <p className="mt-1 text-xs text-ink-muted">{t('Terverifikasi di PO aktif', 'Verified in active orders')}</p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-5">
          <p className="text-xs text-ink-secondary">{t('Estimasi pembayaran terkunci', 'Estimated Locked Payout')}</p>
          <p className="mt-2 text-2xl font-semibold text-accent tabular-nums">{formatIdr(lockedValueIdr)}</p>
          <p className="mt-1 text-xs text-ink-muted">{t('Harga kebun × volume lot', 'Farm-gate price × lot volume')}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <section className="rounded-xl border border-border bg-surface p-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sprout className="h-4 w-4 text-accent" />
                <h2 className="text-base font-semibold text-ink">
                  {editingId ? t('Edit lot panen', 'Edit Harvest Lot') : t('Catat lot panen baru', 'Record New Harvest Lot')}
                </h2>
              </div>
              {editingId && (
                <button
                  type="button"
                  onClick={cancelEdit}
                  className="text-xs text-ink-muted hover:text-ink"
                >
                  {t('Batal edit', 'Cancel edit')}
                </button>
              )}
            </div>
            <p className="mt-1 text-xs text-ink-secondary">
              {t(
                `Lot otomatis terhubung ke profil kebun ${user.organization} (${user.region}).`,
                `Lots automatically link to your farm profile ${user.organization} (${user.region}).`
              )}
            </p>
            <form onSubmit={handleSubmitLot} className="mt-4 grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs text-ink-secondary">{t('Varietas', 'Variety')}</label>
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
                <label className="mb-1 block text-xs text-ink-secondary">{t('Berat (kg)', 'Weight (kg)')}</label>
                <input
                  type="number"
                  value={form.weightKg}
                  onChange={(e) => setForm({ ...form, weightKg: e.target.value })}
                  className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm tabular-nums focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-ink-secondary">{t('Kadar air (%)', 'Moisture (%)')}</label>
                <input
                  type="number"
                  step="0.1"
                  value={form.moisturePct}
                  onChange={(e) => setForm({ ...form, moisturePct: e.target.value })}
                  className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm tabular-nums focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-ink-secondary">{t('Harga (Rp/kg)', 'Farm-gate (IDR/kg)')}</label>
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

              <div className="col-span-2">
                <label className="mb-1 block text-xs text-ink-secondary">
                  {t('Unggah Poligon Kebun EUDR (.geojson / .json, opsional)', 'Upload EUDR Farm Polygon (.geojson / .json, optional)')}
                </label>
                <label className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-dashed border-border bg-canvas px-3 py-2 text-xs text-ink-secondary hover:border-caramel">
                  <span className="flex items-center gap-2 truncate">
                    <FileUp className="h-3.5 w-3.5 shrink-0 text-caramel" />
                    {form.geoJsonName || t('Pilih file GeoJSON poligon kebun', 'Choose farm polygon GeoJSON file')}
                  </span>
                  <input
                    type="file"
                    accept=".geojson,.json,application/json"
                    onChange={handleGeoJsonUpload}
                    className="hidden"
                  />
                </label>
              </div>

              <label className="col-span-2 flex items-center gap-2 text-xs text-ink-secondary">
                <input
                  type="checkbox"
                  checked={form.eudrVerified}
                  onChange={(e) => setForm({ ...form, eudrVerified: e.target.checked })}
                  className="accent-accent"
                />
                <span>{t('Poligon kebun bebas deforestasi (EUDR) siap', 'Deforestation-free farm polygon (EUDR) ready')}</span>
              </label>
              <button
                type="submit"
                disabled={busy}
                className="col-span-2 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover disabled:opacity-50"
              >
                {editingId ? t('Simpan perubahan lot', 'Save Lot Changes') : t('Simpan lot panen', 'Save Harvest Lot')}
              </button>
            </form>
          </section>
        </div>

        <div className="lg:col-span-7">
          <section className="rounded-xl border border-border bg-surface p-6">
            <h2 className="text-base font-semibold text-ink">{t('Buku panen milik Anda', 'Your Harvest Ledger')}</h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border text-ink-muted">
                    <th className="pb-2.5 font-medium">{t('Kode Lot', 'Lot Code')}</th>
                    <th className="pb-2.5 font-medium">{t('Varietas', 'Variety')}</th>
                    <th className="pb-2.5 text-right font-medium">{t('Berat', 'Weight')}</th>
                    <th className="pb-2.5 text-right font-medium">{t('Harga/kg', 'Price/kg')}</th>
                    <th className="pb-2.5 text-right font-medium">GPS / EUDR</th>
                    <th className="pb-2.5 text-right font-medium">Status</th>
                    <th className="pb-2.5 text-right font-medium">{t('Aksi', 'Action')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {myLots.map((lot) => (
                    <tr key={lot.id}>
                      <td className="py-3 font-mono text-ink">
                        <p>{lot.code}</p>
                        {lot.geoJsonName && (
                          <p className="text-[10px] text-accent truncate max-w-[110px]">{lot.geoJsonName}</p>
                        )}
                      </td>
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
                      <td className="py-3 text-right">
                        {lot.status !== 'LOCKED' && (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              aria-label="Edit lot"
                              onClick={() => startEdit(lot)}
                              className="rounded p-1 text-ink-muted hover:bg-surface-muted hover:text-ink"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            {lot.status === 'AVAILABLE' && (
                              <button
                                type="button"
                                aria-label="Hapus lot"
                                disabled={busy}
                                onClick={() => handleDeleteLot(lot)}
                                className="rounded p-1 text-ink-muted hover:bg-[#f7ebe9] hover:text-[#8a2f22]"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        )}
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
