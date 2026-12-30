'use client';

import React, { useMemo, useState } from 'react';
import { Ban, Check, CheckCircle2, Copy, KeyRound, ShieldAlert, ShieldCheck, Star, UserPlus } from 'lucide-react';
import type { Role, VerificationStatus } from '@/lib/types';
import { useLang } from './LanguageProvider';
import OrderTimeline from './OrderTimeline';
import { AdminDisputePanel } from './TradeExtrasPanels';
import { getProductStarRating } from '@/lib/ai-labels';
import { AppState, StatusBadge, formatKg, formatUsd, roleLabel } from './ui';

interface Props {
  state: AppState;
  tab: string;
  busy: boolean;
  onAction: (fn: () => Promise<void>) => Promise<void>;
  onFeedback: (type: 'ok' | 'err', text: string) => void;
}

export default function AdminWorkspace({ state, tab, busy, onAction, onFeedback }: Props) {
  const { lang, t } = useLang();
  const [statusFilter, setStatusFilter] = useState<'ALL' | VerificationStatus>('ALL');
  const [roleFilter, setRoleFilter] = useState<'ALL' | Role>('ALL');

  const nonAdminUsers = useMemo(
    () => state.users.filter((u) => u.role !== 'admin'),
    [state.users]
  );

  const adminUsers = useMemo(
    () => state.users.filter((u) => u.role === 'admin'),
    [state.users]
  );

  const [adminForm, setAdminForm] = useState({
    name: '',
    username: '',
    email: '',
    password: '',
    region: 'Jakarta, Indonesia',
  });
  const [createdCreds, setCreatedCreds] = useState<{
    name: string;
    username: string;
    email: string;
    password: string;
  } | null>(null);
  const [copiedCreds, setCopiedCreds] = useState(false);

  async function handleGenerateAdmin(e: React.FormEvent) {
    e.preventDefault();
    await onAction(async () => {
      const res = await fetch('/api/admin/admins', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(adminForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal membuat akun admin baru');
      setCreatedCreds({
        name: data.user.name,
        username: data.user.username,
        email: data.user.email,
        password: data.generatedPassword,
      });
      setCopiedCreds(false);
      setAdminForm({
        name: '',
        username: '',
        email: '',
        password: '',
        region: 'Jakarta, Indonesia',
      });
      onFeedback('ok', `Akun Admin @${data.user.username} berhasil dibuat.`);
    });
  }

  function handleRandomizePassword() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
    let pwd = 'Nusa#';
    const arr = new Uint8Array(10);
    crypto.getRandomValues(arr);
    for (let i = 0; i < arr.length; i++) pwd += chars[arr[i] % chars.length];
    setAdminForm((prev) => ({ ...prev, password: pwd }));
  }

  async function copyCredentials() {
    if (!createdCreds) return;
    const text = `Admin NusaExport\nNama: ${createdCreds.name}\nUsername: ${createdCreds.username}\nEmail: ${createdCreds.email}\nPassword: ${createdCreds.password}\nLogin: https://nusaexport.vercel.app/login`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCreds(true);
      setTimeout(() => setCopiedCreds(false), 2500);
    } catch {
      onFeedback('err', 'Gagal menyalin otomatis. Silakan salin manual dari kotak kredensial.');
    }
  }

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
          <p className="text-xs text-ink-secondary">{t('Akun baru (butuh verifikasi)', 'New Accounts (Pending Review)')}</p>
          <p className="mt-2 text-2xl font-semibold text-caramel tabular-nums">{counts.newUsers}</p>
          <p className="mt-1 text-xs text-ink-muted">{t('Menunggu peninjauan Admin', 'Awaiting Admin review')}</p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-5">
          <p className="text-xs text-ink-secondary">{t('Akun terverifikasi', 'Verified Accounts')}</p>
          <p className="mt-2 text-2xl font-semibold text-accent tabular-nums">{counts.verifiedUsers}</p>
          <p className="mt-1 text-xs text-ink-muted">
            {t(`Dari ${nonAdminUsers.length} akun terdaftar`, `Out of ${nonAdminUsers.length} registered accounts`)}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-5">
          <p className="text-xs text-ink-secondary">{t('Produk etalase aktif', 'Active Catalog Listings')}</p>
          <p className="mt-2 text-2xl font-semibold text-ink tabular-nums">
            {state.processedBatches.filter((b) => b.status === 'READY').length}
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            {state.processedBatches.filter((b) => b.featured).length} {t('unggulan', 'featured')}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-5">
          <p className="text-xs text-ink-secondary">{t('Volume transaksi platform', 'Platform GMV')}</p>
          <p className="mt-2 text-2xl font-semibold text-ink tabular-nums">{formatUsd(counts.totalGmvUsd)}</p>
          <p className="mt-1 text-xs text-ink-muted">{state.purchaseOrders.length} {t('pesanan & PO', 'orders & POs')}</p>
        </div>
      </div>

      {/* TAB 1: Verifikasi Akun */}
      {tab === 'main' && (
        <section className="rounded-xl border border-border bg-surface p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-base font-semibold text-ink">{t('Kontrol Verifikasi Akun', 'Account Verification Control')}</h1>
              <p className="mt-0.5 text-xs text-ink-secondary">
                {t(
                  'Pilih mana akun baru yang layak diverifikasi, mana yang tetap baru, atau nonaktifkan akun bermasalah.',
                  'Approve new accounts for Verified badges, revert status, or suspend flagged accounts.'
                )}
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
                    ? t('Semua status', 'All statuses')
                    : st === 'NEW'
                    ? `${t('Baru', 'New')} (${counts.newUsers})`
                    : st === 'VERIFIED'
                    ? `${t('Terverifikasi', 'Verified')} (${counts.verifiedUsers})`
                    : `${t('Nonaktif', 'Suspended')} (${counts.suspendedUsers})`}
                </button>
              ))}

              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value as 'ALL' | Role)}
                className="rounded-lg border border-border bg-canvas px-2.5 py-1.5 text-xs text-ink focus:border-accent focus:outline-none"
              >
                <option value="ALL">{t('Semua peran', 'All roles')}</option>
                <option value="farmer">{t('Petani / Koperasi', 'Farmer / Co-op')}</option>
                <option value="exporter">{t('Pengekspor', 'Exporter')}</option>
                <option value="buyer">{t('Pembeli Global', 'Global Buyer')}</option>
              </select>
            </div>
          </div>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border text-ink-muted">
                  <th className="pb-2.5 font-medium">{t('Pengguna & Usaha', 'User & Organization')}</th>
                  <th className="pb-2.5 font-medium">{t('Peran', 'Role')}</th>
                  <th className="pb-2.5 font-medium">{t('Wilayah', 'Region')}</th>
                  <th className="pb-2.5 font-medium">Status</th>
                  <th className="pb-2.5 text-right font-medium">{t('Tindakan Admin', 'Admin Action')}</th>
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
                    <td className="py-3 text-ink-secondary">{roleLabel(u.role, lang)}</td>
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
                            <CheckCircle2 className="h-3.5 w-3.5" /> {t('Verifikasi', 'Verify')}
                          </button>
                        )}
                        {u.verificationStatus === 'VERIFIED' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => setUserStatus(u.id, 'NEW')}
                            className="inline-flex items-center gap-1 rounded-md border border-border bg-canvas px-2.5 py-1 text-xs text-ink-secondary hover:text-ink"
                          >
                            <ShieldAlert className="h-3.5 w-3.5" /> {t('Tandai Baru', 'Mark New')}
                          </button>
                        )}
                        {u.verificationStatus !== 'SUSPENDED' ? (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => setUserStatus(u.id, 'SUSPENDED')}
                            className="inline-flex items-center gap-1 rounded-md border border-[#e7cbc6] bg-[#f7ebe9] px-2.5 py-1 text-xs text-[#8a2f22] hover:opacity-90"
                          >
                            <Ban className="h-3.5 w-3.5" /> {t('Nonaktifkan', 'Suspend')}
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => setUserStatus(u.id, 'NEW')}
                            className="inline-flex items-center gap-1 rounded-md border border-border bg-canvas px-2.5 py-1 text-xs text-ink"
                          >
                            {t('Aktifkan', 'Reactivate')}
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
          <h1 className="text-base font-semibold text-ink">{t('Kurasi Katalog Marketplace Kopi', 'Coffee Marketplace Catalog Curation')}</h1>
          <p className="mt-1 text-xs text-ink-secondary">
            {t(
              'Tentukan batch mana yang mendapat lencana Terverifikasi Admin dan tampil sebagai Unggulan di etalase global.',
              'Control which coffee batches carry the Admin Verified badge or appear as Featured listings.'
            )}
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
                    <span className="text-xs font-medium text-ink-secondary">{b.processMethod}</span>
                    <StatusBadge status={b.status} />
                  </div>
                  <p className="mt-1 text-sm font-semibold text-ink">{b.variety} {b.region}</p>
                  <p className="text-xs text-ink-secondary">{b.processorName} · ★ {getProductStarRating(b, state.reviews).formatted}</p>
                  <p className="mt-1.5 font-mono text-xs text-ink tabular-nums">
                    {formatUsd(b.unitPriceUsd)}/kg · {t('Stok', 'Stock')} {formatKg(b.availableKg)}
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
                      {b.verifiedListing ? t('Terverifikasi', 'Verified') : t('Verifikasi', 'Verify')}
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
                      {b.featured ? t('Unggulan', 'Featured') : t('Jadikan Unggulan', 'Feature')}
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
          <h1 className="text-base font-semibold text-ink">{t('Monitoring Pesanan Borongan & Ekspor B2B', 'Global Wholesale & B2B Order Monitoring')}</h1>
          {state.purchaseOrders.length === 0 ? (
            <p className="mt-4 rounded-lg border border-dashed border-border bg-canvas p-6 text-center text-xs text-ink-secondary">
              {t('Belum ada pesanan borongan atau PO yang tercatat.', 'No wholesale orders or POs recorded yet.')}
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
                    {t('Pembeli:', 'Buyer:')} {po.buyerName} · {t('Tujuan', 'Dest.')} {po.destinationCountry} ({po.incoterms}) · {formatKg(po.allocatedKg)} ({po.allocations.length} {t('koperasi/petani', 'producers')})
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
                          {t('Lanjut tahap pengiriman →', 'Advance Shipment Stage →')}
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

      {/* TAB 4: Kelola & Generate Akun Admin */}
      {tab === 'admins' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <section className="rounded-xl border border-border bg-surface p-6 lg:col-span-5">
            <div className="flex items-center gap-2">
              <UserPlus className="h-4 w-4 text-accent" />
              <h1 className="text-base font-semibold text-ink">
                {t('Generate Akun Admin Baru', 'Generate New Admin Account')}
              </h1>
            </div>
            <p className="mt-1 text-xs text-ink-secondary">
              {t(
                'Akun admin baru langsung aktif dan dapat membuka Control Panel ini tanpa verifikasi email ulang.',
                'Generated admin accounts are immediately active and can access this Control Panel without email confirmation.'
              )}
            </p>

            <form onSubmit={handleGenerateAdmin} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-secondary">
                  {t('Nama lengkap admin', 'Admin full name')}
                  <span className="ml-0.5 font-bold text-[#b93222]">*</span>
                </label>
                <input
                  required
                  value={adminForm.name}
                  onChange={(e) => setAdminForm({ ...adminForm, name: e.target.value })}
                  placeholder={t('Contoh: Admin Operasional Bali', 'e.g., Operations Admin Bali')}
                  className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-ink-secondary">
                  {t('Username login', 'Login username')}
                  <span className="ml-0.5 font-bold text-[#b93222]">*</span>
                </label>
                <input
                  required
                  minLength={4}
                  value={adminForm.username}
                  onChange={(e) => setAdminForm({ ...adminForm, username: e.target.value })}
                  placeholder={t('Contoh: adminkopi_bali', 'e.g., adminkopi_bali')}
                  className="w-full rounded-lg border border-border bg-canvas px-3 py-2 font-mono text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-ink-secondary">
                  {t('Email (kosongkan untuk otomatis)', 'Email (blank for auto)')}
                </label>
                <input
                  type="email"
                  value={adminForm.email}
                  onChange={(e) => setAdminForm({ ...adminForm, email: e.target.value })}
                  placeholder={t('nama@nusaexport.id', 'name@nusaexport.id')}
                  className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <label className="text-xs font-medium text-ink-secondary">
                    {t('Password (kosongkan = acak otomatis)', 'Password (blank = auto-random)')}
                  </label>
                  <button
                    type="button"
                    onClick={handleRandomizePassword}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-accent hover:underline"
                  >
                    <KeyRound className="h-3 w-3" /> {t('Acak Password', 'Randomize')}
                  </button>
                </div>
                <input
                  type="text"
                  minLength={8}
                  value={adminForm.password}
                  onChange={(e) => setAdminForm({ ...adminForm, password: e.target.value })}
                  placeholder={t('Kosongkan untuk generate otomatis', 'Leave blank to auto-generate')}
                  className="w-full rounded-lg border border-border bg-canvas px-3 py-2 font-mono text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-ink-secondary">
                  {t('Kota / Wilayah tugas', 'Region / City')}
                </label>
                <input
                  value={adminForm.region}
                  onChange={(e) => setAdminForm({ ...adminForm, region: e.target.value })}
                  placeholder="Jakarta, Indonesia"
                  className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover disabled:opacity-50"
              >
                <UserPlus className="h-4 w-4" />
                {busy
                  ? t('Membuat akun admin...', 'Generating admin...')
                  : t('Generate Akun Admin', 'Generate Admin Account')}
              </button>
            </form>

            {createdCreds && (
              <div className="mt-5 rounded-xl border border-accent/35 bg-accent-soft p-4 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-bold text-accent">
                    {t('Kredensial Admin Baru (Tampil Sekali)', 'New Admin Credentials (Shown Once)')}
                  </p>
                  <button
                    type="button"
                    onClick={copyCredentials}
                    className="inline-flex items-center gap-1 rounded-md bg-accent px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-accent-hover"
                  >
                    {copiedCreds ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    {copiedCreds ? t('Tersalin', 'Copied') : t('Salin', 'Copy')}
                  </button>
                </div>
                <div className="mt-2.5 space-y-1 rounded-lg border border-border bg-surface p-3 font-mono text-[11px] text-ink">
                  <p><span className="text-ink-muted">Nama:</span> {createdCreds.name}</p>
                  <p><span className="text-ink-muted">Username:</span> <strong>{createdCreds.username}</strong></p>
                  <p><span className="text-ink-muted">Email:</span> {createdCreds.email}</p>
                  <p><span className="text-ink-muted">Password:</span> <strong className="text-[#8a2f22]">{createdCreds.password}</strong></p>
                </div>
                <p className="mt-2 text-[11px] text-ink-secondary">
                  {t(
                    'Simpan password ini sekarang. Demi keamanan, password disimpan terenkripsi dan tidak bisa ditampilkan ulang.',
                    'Save this password now. For security, passwords are stored hashed and cannot be retrieved again.'
                  )}
                </p>
              </div>
            )}
          </section>

          <section className="rounded-xl border border-border bg-surface p-6 lg:col-span-7">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-ink">
                  {t('Daftar Akun Admin Aktif', 'Admin Accounts Directory')}
                </h2>
                <p className="mt-0.5 text-xs text-ink-secondary">
                  {t(
                    `Total ${adminUsers.length} akun admin terdaftar. Admin utama (adminkopi123) terlindungi dari penonaktifan.`,
                    `${adminUsers.length} admin account(s) registered. Primary admin (adminkopi123) is protected.`
                  )}
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-2.5">
              {adminUsers.map((adm) => {
                const isPrimary = adm.id === 'usr-adm-1' || adm.username === 'adminkopi123';
                const isSelf = adm.id === state.currentUser?.id;
                return (
                  <div
                    key={adm.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-canvas p-4 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-ink">{adm.name}</p>
                        {isPrimary && (
                          <span className="rounded bg-roast px-2 py-0.5 font-mono text-[10px] font-semibold text-crema">
                            {t('Admin Utama', 'Primary')}
                          </span>
                        )}
                        {isSelf && (
                          <span className="rounded bg-accent-soft px-2 py-0.5 text-[10px] font-semibold text-accent">
                            {t('Anda', 'You')}
                          </span>
                        )}
                        <StatusBadge status={adm.verificationStatus} />
                      </div>
                      <p className="mt-1 font-mono text-[11px] text-ink-secondary">
                        @{adm.username} · {adm.email}
                      </p>
                      <p className="mt-0.5 text-[11px] text-ink-muted">
                        {adm.region} · {t('Dibuat', 'Created')} {adm.createdAt.slice(0, 10)}
                      </p>
                    </div>

                    {!isPrimary && !isSelf && (
                      <div className="flex items-center gap-2">
                        {adm.verificationStatus === 'SUSPENDED' ? (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => setUserStatus(adm.id, 'VERIFIED')}
                            className="inline-flex items-center gap-1 rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-accent-hover disabled:opacity-50"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> {t('Aktifkan', 'Reactivate')}
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => setUserStatus(adm.id, 'SUSPENDED')}
                            className="inline-flex items-center gap-1 rounded-md border border-[#e7cbc6] bg-[#f7ebe9] px-3 py-1.5 text-xs font-medium text-[#8a2f22] hover:bg-[#f2dedb] disabled:opacity-50"
                          >
                            <Ban className="h-3.5 w-3.5" /> {t('Nonaktifkan', 'Suspend')}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
