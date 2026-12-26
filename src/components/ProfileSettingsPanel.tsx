'use client';

import React, { useState } from 'react';
import { Building2, Landmark, MapPin, Save, ShieldCheck, Trash2 } from 'lucide-react';
import type { PublicUser, SavedAddress } from '@/lib/types';

interface Props {
  user: PublicUser;
  busy: boolean;
  onAction: (fn: () => Promise<void>) => Promise<void>;
  onFeedback: (type: 'ok' | 'err', text: string) => void;
}

export default function ProfileSettingsPanel({ user, busy, onAction, onFeedback }: Props) {
  const isProducer = user.role === 'farmer' || user.role === 'supplier';
  const [form, setForm] = useState({
    name: user.name || '',
    organization: user.organization || '',
    region: user.region || '',
    phone: user.phone || '',
    businessAddress: user.businessAddress || '',
    bio: user.bio || '',
    npwp: user.npwp || '',
    nib: user.nib || '',
    bankName: user.bankName || '',
    bankAccountNo: user.bankAccountNo || '',
    bankAccountName: user.bankAccountName || '',
    preferredLang: (user.preferredLang || 'id') as 'id' | 'en',
    useConsolidatorLicense: Boolean(user.useConsolidatorLicense),
  });

  const [sendingVerify, setSendingVerify] = useState(false);
  const savedAddresses: SavedAddress[] = user.savedAddresses || [];

  async function handleSetDefaultAddress(id: string) {
    await onAction(async () => {
      const res = await fetch('/api/addresses', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, setDefault: true }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengubah alamat utama');
      onFeedback('ok', 'Alamat utama berhasil diperbarui.');
    });
  }

  async function handleDeleteAddress(id: string) {
    await onAction(async () => {
      const res = await fetch(`/api/addresses?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menghapus alamat');
      onFeedback('ok', 'Alamat tersimpan dihapus.');
    });
  }

  async function handleResendVerify() {
    setSendingVerify(true);
    try {
      const res = await fetch('/api/auth/send-verification', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengirim email verifikasi');
      onFeedback('ok', data.message || 'Email verifikasi telah dikirim.');
    } catch (err) {
      onFeedback('err', err instanceof Error ? err.message : 'Gagal mengirim email verifikasi');
    } finally {
      setSendingVerify(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    await onAction(async () => {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan profil');
      onFeedback('ok', 'Profil usaha, legalitas, dan rekening pencairan berhasil diperbarui.');
    });
  }

  return (
    <form onSubmit={handleSave} className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <section className="space-y-4 rounded-xl border border-border bg-surface p-6 lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-accent" />
            <h1 className="text-base font-semibold text-ink">Profil Usaha & Kontak Operasional</h1>
          </div>
          {user.emailVerified ? (
            <span className="rounded-md border border-accent/25 bg-accent-soft px-2 py-0.5 text-[11px] font-medium text-accent">
              Email Terverifikasi
            </span>
          ) : (
            <button
              type="button"
              disabled={sendingVerify}
              onClick={handleResendVerify}
              className="rounded-md border border-caramel/40 bg-[#f2e4d0] px-2.5 py-1 text-[11px] font-medium text-[#5c3318] hover:bg-[#e5cfa9] disabled:opacity-50"
            >
              {sendingVerify ? 'Mengirim...' : 'Kirim Verifikasi Email'}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs text-ink-secondary">Nama penanggung jawab</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm focus:border-caramel focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-ink-secondary">Nama usaha / koperasi / perusahaan</label>
            <input
              required
              value={form.organization}
              onChange={(e) => setForm({ ...form, organization: e.target.value })}
              className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm focus:border-caramel focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-ink-secondary">Wilayah / Kota basis</label>
            <input
              required
              value={form.region}
              onChange={(e) => setForm({ ...form, region: e.target.value })}
              className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm focus:border-caramel focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-ink-secondary">No. Telepon / WhatsApp</label>
            <input
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+62 812..."
              className="w-full rounded-lg border border-border bg-canvas px-3 py-2 font-mono text-sm focus:border-caramel focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-ink-secondary">Bahasa akun &amp; terjemahan chat AI</label>
            <select
              value={form.preferredLang}
              onChange={(e) => setForm({ ...form, preferredLang: e.target.value as 'id' | 'en' })}
              className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm focus:border-caramel focus:outline-none"
            >
              <option value="id">Bahasa Indonesia (ID)</option>
              <option value="en">English (EN)</option>
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs text-ink-secondary">Alamat lengkap gudang / kantor / kebun</label>
          <input
            value={form.businessAddress}
            onChange={(e) => setForm({ ...form, businessAddress: e.target.value })}
            placeholder="Jl. Raya Takengon, Aceh Tengah..."
            className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm focus:border-caramel focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs text-ink-secondary">Deskripsi usaha</label>
          <textarea
            rows={3}
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
            className="w-full resize-none rounded-lg border border-border bg-canvas px-3 py-2 text-sm focus:border-caramel focus:outline-none"
          />
        </div>
      </section>

      <section className="space-y-4 rounded-xl border border-border bg-surface p-6 lg:col-span-5">
        <div className="flex items-center gap-2">
          <Landmark className="h-4 w-4 text-caramel" />
          <h2 className="text-base font-semibold text-ink">Legalitas Ekspor & Rekening Escrow</h2>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs text-ink-secondary">NPWP</label>
            <input
              value={form.npwp}
              onChange={(e) => setForm({ ...form, npwp: e.target.value })}
              placeholder="00.000.000.0-000.000"
              className="w-full rounded-lg border border-border bg-canvas px-3 py-2 font-mono text-xs focus:border-caramel focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-ink-secondary">NIB / Izin Usaha</label>
            <input
              value={form.nib}
              onChange={(e) => setForm({ ...form, nib: e.target.value })}
              placeholder="912000..."
              className="w-full rounded-lg border border-border bg-canvas px-3 py-2 font-mono text-xs focus:border-caramel focus:outline-none"
            />
          </div>
        </div>

        <div className="space-y-2.5 border-t border-border pt-3">
          <p className="text-xs font-medium text-ink">Rekening Bank Pencairan (Escrow Release)</p>
          <input
            value={form.bankName}
            onChange={(e) => setForm({ ...form, bankName: e.target.value })}
            placeholder="Nama Bank (BCA / Mandiri / BRI / Wise)"
            className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-xs focus:border-caramel focus:outline-none"
          />
          <input
            value={form.bankAccountNo}
            onChange={(e) => setForm({ ...form, bankAccountNo: e.target.value })}
            placeholder="Nomor rekening"
            className="w-full rounded-lg border border-border bg-canvas px-3 py-2 font-mono text-xs focus:border-caramel focus:outline-none"
          />
          <input
            value={form.bankAccountName}
            onChange={(e) => setForm({ ...form, bankAccountName: e.target.value })}
            placeholder="Nama pemilik rekening"
            className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-xs focus:border-caramel focus:outline-none"
          />
        </div>

        {isProducer && (
          <label className="flex items-start gap-2.5 rounded-lg border border-caramel/35 bg-[#f2e4d0]/60 p-3 text-xs text-[#5c3318]">
            <input
              type="checkbox"
              checked={form.useConsolidatorLicense}
              onChange={(e) => setForm({ ...form, useConsolidatorLicense: e.target.checked })}
              className="mt-0.5 accent-accent"
            />
            <span>
              <strong className="flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5 text-accent" /> Gunakan Izin Ekspor Konsolidator (Undername)
              </strong>
              Cocok untuk petani/koperasi yang belum memiliki PEB/SPEK sendiri saat mengirim ke pembeli luar negeri.
            </span>
          </label>
        )}

        <button
          type="submit"
          disabled={busy}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-white hover:bg-accent-hover disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          Simpan Profil &amp; Rekening
        </button>

        {savedAddresses.length > 0 && (
          <div className="space-y-2 border-t border-border pt-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-ink">
              <MapPin className="h-3.5 w-3.5 text-accent" /> Buku Alamat Tersimpan ({savedAddresses.length})
            </p>
            {savedAddresses.map((sa) => (
              <div key={sa.id} className="rounded-lg border border-border bg-canvas p-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-ink">
                    {sa.label} · {sa.recipientName}
                    {sa.isDefault && (
                      <span className="ml-2 rounded bg-accent-soft px-1.5 py-0.5 text-[10px] font-medium text-accent">
                        Utama
                      </span>
                    )}
                  </span>
                  <div className="flex items-center gap-2">
                    {!sa.isDefault && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleSetDefaultAddress(sa.id)}
                        className="text-[11px] font-medium text-accent hover:underline"
                      >
                        Jadikan Utama
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleDeleteAddress(sa.id)}
                      className="text-ink-muted hover:text-[#9b2c20]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <p className="mt-1 text-[11px] text-ink-secondary">
                  {sa.streetAddress}, {sa.district ? `${sa.district}, ` : ''}{sa.city}, {sa.province ? `${sa.province}, ` : ''}{sa.country} {sa.postalCode}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </form>
  );
}
