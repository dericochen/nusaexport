'use client';

import React, { useState } from 'react';
import { Bot, Building2, Clock, Landmark, MapPin, Save, ShieldCheck, Trash2 } from 'lucide-react';
import type { PublicUser, SavedAddress } from '@/lib/types';
import { useLang } from './LanguageProvider';

interface Props {
  user: PublicUser;
  busy: boolean;
  onAction: (fn: () => Promise<void>) => Promise<void>;
  onFeedback: (type: 'ok' | 'err', text: string) => void;
}

export default function ProfileSettingsPanel({ user, busy, onAction, onFeedback }: Props) {
  const { setLang, t } = useLang();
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
    storeHours: user.storeHours || 'Senin - Sabtu, 08:00 - 17:00 WIB',
    aiAutoReply: user.aiAutoReply !== false,
    storeFaqNotes: user.storeFaqNotes || '',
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
      if (!res.ok) throw new Error(data.error || t('Gagal mengubah alamat utama', 'Failed to update default address'));
      onFeedback('ok', t('Alamat utama berhasil diperbarui.', 'Default address updated.'));
    });
  }

  async function handleDeleteAddress(id: string) {
    await onAction(async () => {
      const res = await fetch(`/api/addresses?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t('Gagal menghapus alamat', 'Failed to delete address'));
      onFeedback('ok', t('Alamat tersimpan dihapus.', 'Saved address removed.'));
    });
  }

  async function handleResendVerify() {
    setSendingVerify(true);
    try {
      const res = await fetch('/api/auth/send-verification', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t('Gagal mengirim email verifikasi', 'Failed to send verification email'));
      onFeedback('ok', data.message || t('Email verifikasi telah dikirim.', 'Verification email sent.'));
    } catch (err) {
      onFeedback('err', err instanceof Error ? err.message : t('Gagal mengirim email verifikasi', 'Failed to send verification email'));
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
      if (!res.ok) throw new Error(data.error || t('Gagal menyimpan profil', 'Failed to save profile'));
      setLang(form.preferredLang);
      onFeedback('ok', t('Profil usaha, legalitas, dan rekening pencairan berhasil diperbarui.', 'Business profile, legality, and payout account updated.'));
    });
  }

  return (
    <form onSubmit={handleSave} className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <section className="space-y-4 rounded-xl border border-border bg-surface p-6 lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-accent" />
            <h1 className="text-base font-semibold text-ink">
              {t('Profil Usaha & Kontak Operasional', 'Business Profile & Contact Details')}
            </h1>
          </div>
          {user.emailVerified ? (
            <span className="rounded-md border border-accent/25 bg-accent-soft px-2 py-0.5 text-[11px] font-medium text-accent">
              {t('Email Terverifikasi', 'Email Verified')}
            </span>
          ) : (
            <button
              type="button"
              disabled={sendingVerify}
              onClick={handleResendVerify}
              className="rounded-md border border-caramel/40 bg-[#f2e4d0] px-2.5 py-1 text-[11px] font-medium text-[#5c3318] hover:bg-[#e5cfa9] disabled:opacity-50"
            >
              {sendingVerify ? t('Mengirim...', 'Sending...') : t('Kirim Verifikasi Email', 'Send Email Verification')}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs text-ink-secondary">{t('Nama penanggung jawab', 'Contact person name')}</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm focus:border-caramel focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-ink-secondary">{t('Nama usaha / koperasi / perusahaan', 'Business / Cooperative / Company')}</label>
            <input
              required
              value={form.organization}
              onChange={(e) => setForm({ ...form, organization: e.target.value })}
              className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm focus:border-caramel focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-ink-secondary">{t('Wilayah / Kota basis', 'Region / Base city')}</label>
            <input
              required
              value={form.region}
              onChange={(e) => setForm({ ...form, region: e.target.value })}
              className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm focus:border-caramel focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-ink-secondary">{t('No. Telepon / WhatsApp', 'Phone / WhatsApp')}</label>
            <input
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+62 812..."
              className="w-full rounded-lg border border-border bg-canvas px-3 py-2 font-mono text-sm focus:border-caramel focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-ink-secondary">
              {t('Bahasa akun & terjemahan chat AI', 'Account language & AI chat translation')}
            </label>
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
          <label className="mb-1 block text-xs font-medium text-ink-secondary">
            {isProducer
              ? t('Alamat Lengkap Toko / Gudang (tampil di profil toko)', 'Full Store / Warehouse Address (shown on storefront)')
              : t('Alamat lengkap rumah / kantor', 'Full home / office address')}
            {isProducer && <span className="ml-0.5 font-bold text-[#b93222]">*</span>}
          </label>
          <textarea
            rows={2}
            required={isProducer}
            value={form.businessAddress}
            onChange={(e) => setForm({ ...form, businessAddress: e.target.value })}
            placeholder={t('Contoh: Jl. Raya Takengon No. 48, Aceh Tengah, Aceh 24511', 'Street address, district, city, postal code...')}
            className="w-full resize-none rounded-lg border border-border bg-canvas px-3 py-2 text-sm focus:border-caramel focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs text-ink-secondary">{t('Deskripsi usaha / toko', 'Business / store description')}</label>
          <textarea
            rows={3}
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
            className="w-full resize-none rounded-lg border border-border bg-canvas px-3 py-2 text-sm focus:border-caramel focus:outline-none"
          />
        </div>

        {isProducer && (
          <div className="space-y-3 rounded-xl border border-accent/25 bg-accent-soft/40 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Bot className="h-4 w-4 text-accent" />
                <p className="text-xs font-semibold text-ink">
                  {t('Pengaturan Asisten Chat NusaAI (Khusus Toko Ini)', 'NusaAI Store Chat Assistant Settings (Store-Locked)')}
                </p>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-ink">
                <input
                  type="checkbox"
                  checked={form.aiAutoReply}
                  onChange={(e) => setForm({ ...form, aiAutoReply: e.target.checked })}
                  className="accent-accent"
                />
                {t('Aktifkan balasan otomatis NusaAI', 'Enable NusaAI auto-reply')}
              </label>
            </div>
            <p className="text-[11px] leading-relaxed text-ink-secondary">
              {t(
                'NusaAI hanya menjawab pertanyaan pembeli tentang stok, harga, minimal beli, voucher, alamat, dan jam operasional toko Anda sendiri. Jika pertanyaan di luar data toko atau butuh negosiasi manual, NusaAI otomatis meminta pembeli menunggu balasan langsung dari Anda.',
                'NusaAI only answers buyer questions about your own store stock, prices, minimum order, vouchers, address, and hours. For anything outside your store info or manual negotiation, NusaAI politely hands off to you.'
              )}
            </p>
            <div>
              <label className="mb-1 flex items-center gap-1 text-xs text-ink-secondary">
                <Clock className="h-3.5 w-3.5 text-caramel" />
                {t('Jam Operasional Toko', 'Store Operating Hours')}
              </label>
              <input
                value={form.storeHours}
                onChange={(e) => setForm({ ...form, storeHours: e.target.value })}
                placeholder={t('Contoh: Senin - Sabtu, 08:00 - 17:00 WIB', 'e.g., Monday - Saturday, 08:00 - 17:00 WIB')}
                className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm focus:border-caramel focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-ink-secondary">
                {t('Informasi Tambahan / FAQ Toko untuk NusaAI', 'Extra Store Info / FAQ for NusaAI')}
              </label>
              <textarea
                rows={2}
                value={form.storeFaqNotes}
                onChange={(e) => setForm({ ...form, storeFaqNotes: e.target.value })}
                placeholder={t(
                  'Contoh: Pesanan sebelum jam 15:00 dikirim hari yang sama. Tersedia kemasan plastik vakum & karung goni.',
                  'e.g., Orders before 3 PM ship same day. Vacuum bags and jute sacks available.'
                )}
                className="w-full resize-none rounded-lg border border-border bg-surface px-3 py-2 text-sm focus:border-caramel focus:outline-none"
              />
            </div>
          </div>
        )}
      </section>

      <section className="space-y-4 rounded-xl border border-border bg-surface p-6 lg:col-span-5">
        <div className="flex items-center gap-2">
          <Landmark className="h-4 w-4 text-caramel" />
          <h2 className="text-base font-semibold text-ink">
            {t('Identitas Usaha & Rekening Bank', 'Business Details & Bank Account')}
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs text-ink-secondary">{t('NPWP', 'Tax ID (NPWP)')}</label>
            <input
              value={form.npwp}
              onChange={(e) => setForm({ ...form, npwp: e.target.value })}
              placeholder="00.000.000.0-000.000"
              className="w-full rounded-lg border border-border bg-canvas px-3 py-2 font-mono text-xs focus:border-caramel focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-ink-secondary">{t('NIB / Izin Usaha', 'Business License (NIB)')}</label>
            <input
              value={form.nib}
              onChange={(e) => setForm({ ...form, nib: e.target.value })}
              placeholder="912000..."
              className="w-full rounded-lg border border-border bg-canvas px-3 py-2 font-mono text-xs focus:border-caramel focus:outline-none"
            />
          </div>
        </div>

        <div className="space-y-2.5 border-t border-border pt-3">
          <p className="text-xs font-medium text-ink">
            {t('Rekening Bank Penerima Transfer', 'Bank Account for Receiving Transfers')}
          </p>
          <input
            value={form.bankName}
            onChange={(e) => setForm({ ...form, bankName: e.target.value })}
            placeholder={t('Nama Bank (BCA / Mandiri / BRI / Wise)', 'Bank Name (BCA / Mandiri / BRI / Wise)')}
            className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-xs focus:border-caramel focus:outline-none"
          />
          <input
            value={form.bankAccountNo}
            onChange={(e) => setForm({ ...form, bankAccountNo: e.target.value })}
            placeholder={t('Nomor rekening', 'Account number')}
            className="w-full rounded-lg border border-border bg-canvas px-3 py-2 font-mono text-xs focus:border-caramel focus:outline-none"
          />
          <input
            value={form.bankAccountName}
            onChange={(e) => setForm({ ...form, bankAccountName: e.target.value })}
            placeholder={t('Nama pemilik rekening', 'Account holder full name')}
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
                <ShieldCheck className="h-3.5 w-3.5 text-accent" />{' '}
                {t('Gunakan Bantuan Izin Kirim Luar Negeri NusaExport', 'Use NusaExport International Shipping Assistance')}
              </strong>
              {t(
                'Cocok untuk penjual/petani yang belum memiliki dokumen ekspor sendiri saat mengirim ke pembeli luar negeri.',
                'Ideal for sellers/farmers without their own export permit when shipping internationally.'
              )}
            </span>
          </label>
        )}

        <button
          type="submit"
          disabled={busy}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-white hover:bg-accent-hover disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          {t('Simpan Profil & Rekening', 'Save Profile & Bank')}
        </button>

        {savedAddresses.length > 0 && (
          <div className="space-y-2 border-t border-border pt-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-ink">
              <MapPin className="h-3.5 w-3.5 text-accent" />{' '}
              {t(`Buku Alamat Tersimpan (${savedAddresses.length})`, `Saved Address Book (${savedAddresses.length})`)}
            </p>
            {savedAddresses.map((sa) => (
              <div key={sa.id} className="rounded-lg border border-border bg-canvas p-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-ink">
                    {sa.label} · {sa.recipientName}
                    {sa.isDefault && (
                      <span className="ml-2 rounded bg-accent-soft px-1.5 py-0.5 text-[10px] font-medium text-accent">
                        {t('Utama', 'Default')}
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
                        {t('Jadikan Utama', 'Set Default')}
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
                  {sa.streetAddress}{sa.addressDetail ? ` (${sa.addressDetail})` : ''}, {sa.district ? `${sa.district}, ` : ''}{sa.city}, {sa.province ? `${sa.province}, ` : ''}{sa.country} {sa.postalCode}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </form>
  );
}
