'use client';

import React, { useState } from 'react';
import { MapPin, Pencil, Sprout, Trash2 } from 'lucide-react';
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

  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    variety: 'Arabika' as CoffeeVariety,
    weightKg: '500',
    moisturePct: '11.5',
    farmGateIdrPerKg: '100000',
    originAddress: user.businessAddress || user.region || '',
  });

  function startEdit(lot: HarvestLot) {
    setEditingId(lot.id);
    setForm({
      variety: lot.variety,
      weightKg: String(lot.weightKg),
      moisturePct: String(lot.moisturePct),
      farmGateIdrPerKg: String(lot.farmGateIdrPerKg),
      originAddress: user.businessAddress || lot.region || user.region || '',
    });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm({
      variety: 'Arabika',
      weightKg: '500',
      moisturePct: '11.5',
      farmGateIdrPerKg: '100000',
      originAddress: user.businessAddress || user.region || '',
    });
  }

  async function handleSubmitLot(e: React.FormEvent) {
    e.preventDefault();
    await onAction(async () => {
      const payload = {
        variety: form.variety,
        weightKg: Number(form.weightKg),
        moisturePct: Number(form.moisturePct),
        farmGateIdrPerKg: Number(form.farmGateIdrPerKg),
        latitude: -2.5,
        longitude: 118.0,
        eudrVerified: true,
        geoJsonName: form.originAddress ? form.originAddress.slice(0, 80) : undefined,
      };
      const url = editingId ? `/api/harvest/${editingId}` : '/api/harvest';
      const method = editingId ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t('Gagal menyimpan catatan panen', 'Failed to save harvest record'));
      onFeedback(
        'ok',
        editingId
          ? t('Catatan panen berhasil diperbarui.', 'Harvest record updated.')
          : t(`Hasil panen ${form.variety} (${formatKg(data.lot.weightKg)}) berhasil dicatat.`, `Harvest ${form.variety} (${formatKg(data.lot.weightKg)}) saved.`)
      );
      cancelEdit();
    });
  }

  async function handleDeleteLot(lot: HarvestLot) {
    if (!window.confirm(t(`Hapus catatan panen ${lot.variety} (${formatKg(lot.weightKg)})?`, `Delete ${lot.variety} harvest record?`))) return;
    await onAction(async () => {
      const res = await fetch(`/api/harvest/${lot.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t('Gagal menghapus catatan panen', 'Failed to delete harvest record'));
      onFeedback('ok', t('Catatan panen dihapus.', 'Harvest record deleted.'));
      if (editingId === lot.id) cancelEdit();
    });
  }

  const totalValueIdr = myLots.reduce((s, l) => s + l.weightKg * l.farmGateIdrPerKg, 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-surface p-5">
          <p className="text-xs text-ink-secondary">{t('Total Stok Panen Tercatat', 'Total Recorded Harvest')}</p>
          <p className="mt-2 text-2xl font-semibold text-ink tabular-nums">
            {formatKg(myLots.reduce((s, l) => s + l.weightKg, 0))}
          </p>
          <p className="mt-1 text-xs text-ink-muted">{myLots.length} {t('catatan panen', 'harvest records')}</p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-5">
          <p className="text-xs text-ink-secondary">{t('Siap Dijadikan Produk', 'Ready to Publish')}</p>
          <p className="mt-2 text-2xl font-semibold text-ink tabular-nums">
            {myLots.filter((l) => l.status === 'AVAILABLE').length}
          </p>
          <p className="mt-1 text-xs text-ink-muted">{t('Dapat dipilih di menu Produk & Stok', 'Available under Products & Stock')}</p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-5">
          <p className="text-xs text-ink-secondary">{t('Estimasi Nilai Panen', 'Estimated Harvest Value')}</p>
          <p className="mt-2 text-2xl font-semibold text-accent tabular-nums">{formatIdr(totalValueIdr)}</p>
          <p className="mt-1 text-xs text-ink-muted">{t('Harga dasar × berat panen', 'Base price × harvest weight')}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <section className="rounded-xl border border-border bg-surface p-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sprout className="h-4 w-4 text-accent" />
                <h2 className="text-base font-semibold text-ink">
                  {editingId ? t('Ubah Catatan Panen', 'Edit Harvest Record') : t('Catat Hasil Panen Baru', 'Record New Harvest')}
                </h2>
              </div>
              {editingId && (
                <button type="button" onClick={cancelEdit} className="text-xs text-ink-muted hover:text-ink">
                  {t('Batal ubah', 'Cancel')}
                </button>
              )}
            </div>
            <p className="mt-1 text-xs text-ink-secondary">
              {t(
                `Tercatat otomatis di toko ${user.organization} (${user.region}).`,
                `Automatically linked to store ${user.organization} (${user.region}).`
              )}
            </p>
            <form onSubmit={handleSubmitLot} className="mt-4 grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs text-ink-secondary">
                  {t('Jenis Kopi', 'Coffee Variety')}<span className="ml-0.5 font-bold text-[#b93222]">*</span>
                </label>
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
                <label className="mb-1 block text-xs text-ink-secondary">
                  {t('Berat Panen (kg)', 'Weight (kg)')}<span className="ml-0.5 font-bold text-[#b93222]">*</span>
                </label>
                <input
                  type="number"
                  required
                  min={10}
                  value={form.weightKg}
                  onChange={(e) => setForm({ ...form, weightKg: e.target.value })}
                  className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm tabular-nums focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-ink-secondary">
                  {t('Kadar Air (%)', 'Moisture (%)')}<span className="ml-0.5 font-bold text-[#b93222]">*</span>
                </label>
                <input
                  type="number"
                  step="0.1"
                  required
                  value={form.moisturePct}
                  onChange={(e) => setForm({ ...form, moisturePct: e.target.value })}
                  className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm tabular-nums focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-ink-secondary">
                  {t('Harga Dasar (Rp/kg)', 'Base Price (IDR/kg)')}<span className="ml-0.5 font-bold text-[#b93222]">*</span>
                </label>
                <input
                  type="number"
                  required
                  value={form.farmGateIdrPerKg}
                  onChange={(e) => setForm({ ...form, farmGateIdrPerKg: e.target.value })}
                  className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm tabular-nums focus:border-accent focus:outline-none"
                />
              </div>
              <div className="col-span-2">
                <label className="mb-1 block text-xs text-ink-secondary">
                  {t('Alamat Kebun / Gudang Penyimpanan', 'Farm / Warehouse Address')}
                </label>
                <input
                  value={form.originAddress}
                  onChange={(e) => setForm({ ...form, originAddress: e.target.value })}
                  placeholder={t('Contoh: Desa Bale Atu, Kec. Lut Tawar, Aceh Tengah', 'e.g., Village, District, Regency')}
                  className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm focus:border-accent focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="col-span-2 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover disabled:opacity-50"
              >
                {editingId ? t('Simpan Perubahan', 'Save Changes') : t('Simpan Catatan Panen', 'Save Harvest Record')}
              </button>
            </form>
          </section>
        </div>

        <div className="lg:col-span-7">
          <section className="rounded-xl border border-border bg-surface p-6">
            <h2 className="text-base font-semibold text-ink">{t('Daftar Catatan Panen Anda', 'Your Harvest Records')}</h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border text-ink-muted">
                    <th className="pb-2.5 font-medium">{t('Jenis Kopi', 'Variety')}</th>
                    <th className="pb-2.5 font-medium">{t('Lokasi', 'Location')}</th>
                    <th className="pb-2.5 text-right font-medium">{t('Berat', 'Weight')}</th>
                    <th className="pb-2.5 text-right font-medium">{t('Harga/kg', 'Price/kg')}</th>
                    <th className="pb-2.5 text-right font-medium">Status</th>
                    <th className="pb-2.5 text-right font-medium">{t('Aksi', 'Action')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {myLots.map((lot) => (
                    <tr key={lot.id}>
                      <td className="py-3 font-medium text-ink">
                        <p>{lot.variety}</p>
                        <p className="text-[10px] text-ink-muted">{t('Kadar air', 'Moisture')} {lot.moisturePct}%</p>
                      </td>
                      <td className="py-3 text-ink-secondary">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3 shrink-0 text-caramel" />
                          <span className="truncate max-w-[160px]">{user.businessAddress || lot.region}</span>
                        </span>
                      </td>
                      <td className="py-3 text-right font-mono tabular-nums">{formatKg(lot.weightKg)}</td>
                      <td className="py-3 text-right font-mono tabular-nums">{formatIdr(lot.farmGateIdrPerKg)}</td>
                      <td className="py-3 text-right">
                        <StatusBadge status={lot.status} />
                      </td>
                      <td className="py-3 text-right">
                        {lot.status !== 'LOCKED' && (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              aria-label={t('Ubah panen', 'Edit harvest')}
                              onClick={() => startEdit(lot)}
                              className="rounded p-1 text-ink-muted hover:bg-surface-muted hover:text-ink"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            {lot.status === 'AVAILABLE' && (
                              <button
                                type="button"
                                aria-label={t('Hapus panen', 'Delete harvest')}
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
