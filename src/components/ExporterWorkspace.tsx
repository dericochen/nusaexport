'use client';

import React, { useMemo, useState } from 'react';
import { Check, CreditCard, Download, MapPin, Play, ShieldCheck, UserPlus, X } from 'lucide-react';
import type { PublicUser } from '@/lib/types';
import { useLang } from './LanguageProvider';
import OrderTimeline from './OrderTimeline';
import { AppState, StatusBadge, formatIdr, formatKg, formatUsd } from './ui';

interface Props {
  user: PublicUser;
  state: AppState;
  tab: string;
  busy: boolean;
  onAction: (fn: () => Promise<void>) => Promise<void>;
  onFeedback: (type: 'ok' | 'err', text: string) => void;
}

const QUICK_GOALS = [
  'Siapkan 2.2 ton Arabika cupping >= 85 CIF Jerman',
  'Cari 1.5 ton Arabika Gayo cupping >= 85 CIF Jerman',
  'Pengadaan 2.5 ton Robusta Lampung FOB Amerika',
];

export default function ExporterWorkspace({
  user,
  state,
  tab,
  busy,
  onAction,
  onFeedback,
}: Props) {
  const { lang, t } = useLang();
  const quickGoals =
    lang === 'en'
      ? [
          'Source 2.2 ton Arabica cupping >= 85 CIF Germany',
          'Find 1.5 ton Gayo Arabica cupping >= 85 CIF Germany',
          'Procure 2.5 ton Lampung Robusta FOB USA',
        ]
      : QUICK_GOALS;
  const supplierPartnerships = state.partnerships.filter(
    (p) => p.type === 'SUPPLIER_TO_EXPORTER' && p.targetId === user.id
  );
  const approvedSuppliers = useMemo(() => {
    const ids = new Set(supplierPartnerships.filter((p) => p.status === 'APPROVED').map((p) => p.applicantId));
    return state.users.filter((u) => ids.has(u.id));
  }, [supplierPartnerships, state.users]);

  const pendingSupplierApps = supplierPartnerships.filter((p) => p.status === 'PENDING');
  const unpartneredSuppliers = state.users.filter(
    (u) =>
      (u.role === 'supplier' || u.role === 'farmer') &&
      !supplierPartnerships.some((p) => p.applicantId === u.id && p.status !== 'REJECTED')
  );

  const [selectedSupplierIds, setSelectedSupplierIds] = useState<string[]>(() =>
    approvedSuppliers.map((s) => s.id)
  );
  // Derive effective selection so newly approved partners remain synced without effect setState
  const effectiveSelectedSupplierIds = useMemo(() => {
    const valid = new Set(approvedSuppliers.map((s) => s.id));
    const kept = selectedSupplierIds.filter((id) => valid.has(id));
    return kept.length > 0 ? kept : approvedSuppliers.map((s) => s.id);
  }, [selectedSupplierIds, approvedSuppliers]);
  const [goal, setGoal] = useState(QUICK_GOALS[0]);

  const myOrders = state.purchaseOrders.filter((po) => po.exporterId === user.id);
  const myRuns = state.agentRuns.filter((r) => r.exporterId === user.id);
  const latestRun = myRuns[0] || null;

  function toggleSupplier(id: string) {
    setSelectedSupplierIds((prev) => {
      const base = prev.length > 0 ? prev : effectiveSelectedSupplierIds;
      return base.includes(id) ? base.filter((x) => x !== id) : [...base, id];
    });
  }

  async function handleRunAgent(e: React.FormEvent) {
    e.preventDefault();
    await onAction(async () => {
      const scope = effectiveSelectedSupplierIds;
      const res = await fetch('/api/agent/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ goal, selectedSupplierIds: scope }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Agen gagal dijalankan');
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
      if (!res.ok) throw new Error(data.error || 'Gagal memproses persetujuan pesanan');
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
      if (!res.ok) throw new Error(data.error || 'Gagal mengonfirmasi pembayaran');
      onFeedback('ok', data.order.note);
    });
  }

  async function handleDecideSupplier(id: string, decision: 'approve' | 'reject') {
    await onAction(async () => {
      const res = await fetch(`/api/partnerships/${id}/decide`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memproses pengajuan supplier');
      onFeedback('ok', decision === 'approve' ? 'Supplier disetujui masuk ke jaringan pengadaan Anda.' : 'Pengajuan supplier ditolak.');
    });
  }

  async function handleSelectSupplier(supplierId: string) {
    await onAction(async () => {
      const res = await fetch('/api/partnerships', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          counterpartyId: supplierId,
          pitch: `Dipilih langsung sebagai supplier mitra oleh ${user.organization}.`,
          proposedRate: 'Sesuai daftar batch FOB',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memilih supplier');
      onFeedback('ok', 'Supplier ditambahkan ke jaringan pengadaan Anda.');
    });
  }

  if (tab === 'suppliers') {
    return (
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <section className="rounded-xl border border-border bg-surface p-6">
            <div className="flex items-center justify-between">
              <h1 className="text-base font-semibold text-ink">{t('Pengajuan masuk dari Petani / Koperasi', 'Incoming Producer Applications')}</h1>
              <span className="font-mono text-xs text-ink-muted">{pendingSupplierApps.length} {t('menunggu', 'pending')}</span>
            </div>
            {pendingSupplierApps.length === 0 ? (
              <p className="mt-4 rounded-lg border border-dashed border-border bg-canvas p-5 text-center text-xs text-ink-secondary">
                {t('Tidak ada pengajuan petani atau koperasi yang menunggu saat ini.', 'No pending producer applications right now.')}
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {pendingSupplierApps.map((p) => {
                  const sup = state.users.find((u) => u.id === p.applicantId);
                  return (
                    <div key={p.id} className="rounded-lg border border-border bg-canvas p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-medium text-ink">{sup?.organization}</p>
                          <p className="text-xs text-ink-secondary">{sup?.name} · {sup?.region}</p>
                        </div>
                        <span className="font-mono text-xs text-ink">{p.proposedRate}</span>
                      </div>
                      <p className="mt-2 text-xs text-ink-secondary">{p.pitch}</p>
                      <div className="mt-3 flex justify-end gap-2">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleDecideSupplier(p.id, 'reject')}
                          className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-3 py-1.5 text-xs text-ink-secondary hover:text-ink"
                        >
                          <X className="h-3.5 w-3.5" /> {t('Tolak', 'Reject')}
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleDecideSupplier(p.id, 'approve')}
                          className="inline-flex items-center gap-1 rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-accent-hover"
                        >
                          <Check className="h-3.5 w-3.5" /> {t('Terima Mitra', 'Approve Partner')}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="rounded-xl border border-border bg-surface p-6">
            <h2 className="text-base font-semibold text-ink">{t('Petani & Koperasi mitra aktif', 'Active Partner Producers')} ({approvedSuppliers.length})</h2>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {approvedSuppliers.map((sup) => {
                const readyKg = state.processedBatches
                  .filter((b) => b.supplierId === sup.id && b.status === 'READY')
                  .reduce((s, b) => s + b.availableKg, 0);
                return (
                  <div key={sup.id} className="rounded-lg border border-border bg-canvas p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium text-ink">{sup.organization}</p>
                      <StatusBadge status="APPROVED" />
                    </div>
                    <p className="mt-0.5 text-xs text-ink-secondary">{sup.region}</p>
                    <p className="mt-1.5 font-mono text-xs text-ink-muted">{t('Stok siap:', 'Ready stock:')} {formatKg(readyKg)}</p>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        <div className="lg:col-span-5">
          <section className="rounded-xl border border-border bg-surface p-6">
            <h2 className="text-base font-semibold text-ink">{t('Pilih petani / koperasi tambahan', 'Add Producers to Network')}</h2>
            <p className="mt-1 text-xs text-ink-secondary">
              {t(
                'Pengekspor bisa memilih beberapa petani atau koperasi sekaligus untuk memenuhi kapasitas kontainer.',
                'Select multiple farmers or cooperatives at once to fulfill container volumes.'
              )}
            </p>
            <div className="mt-4 space-y-2.5">
              {unpartneredSuppliers.length === 0 ? (
                <p className="rounded-lg bg-canvas p-4 text-xs text-ink-secondary">
                  {t('Semua petani dan koperasi terdaftar sudah berada di daftar mitra.', 'All registered producers are already in your partner list.')}
                </p>
              ) : (
                unpartneredSuppliers.map((sup) => (
                  <div key={sup.id} className="flex items-center justify-between gap-3 rounded-lg border border-border bg-canvas p-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink">{sup.organization}</p>
                      <p className="truncate text-xs text-ink-secondary">{sup.region}</p>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleSelectSupplier(sup.id)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-ink hover:border-accent"
                    >
                      <UserPlus className="h-3.5 w-3.5" /> {t('Pilih', 'Select')}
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

  if (tab === 'traceability') {
    const approvedIds = new Set(approvedSuppliers.map((s) => s.id));
    const batches = state.processedBatches.filter((b) => approvedIds.has(b.supplierId));
    return (
      <section className="rounded-xl border border-border bg-surface p-6">
        <h1 className="text-base font-semibold text-ink">{t('Rantai keterlacakan Petani & Koperasi → Pengekspor', 'Farm-to-Exporter Traceability Chain')}</h1>
        <p className="mt-1 text-xs text-ink-secondary">
          {t(
            'Setiap batch terhubung langsung ke lot kebun petani lengkap dengan koordinat GPS dan status EUDR.',
            'Every export batch traces directly back to origin harvest lots with GPS coordinates and EUDR verification.'
          )}
        </p>
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          {batches.map((batch) => (
            <div key={batch.id} className="rounded-xl border border-border bg-canvas p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-medium text-ink">{batch.code}</span>
                <StatusBadge status={batch.status} />
              </div>
              <p className="mt-1 text-sm font-medium text-ink">{batch.processorName}</p>
              <p className="text-xs text-ink-secondary">
                {batch.variety} {batch.processMethod} · Cupping {batch.cuppingScore} · {t('Tersedia', 'Available')} {formatKg(batch.availableKg)}
              </p>
              <div className="mt-3 space-y-2 border-l-2 border-accent/40 pl-3.5">
                {batch.links.map((link) => {
                  const lot = state.harvestLots.find((h) => h.id === link.harvestLotId);
                  if (!lot) return null;
                  return (
                    <div key={lot.id} className="flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <p className="truncate text-ink">
                          <span className="font-mono">{lot.code}</span> · {lot.farmerName}
                        </p>
                        <p className="truncate text-[11px] text-ink-muted">{lot.cooperative}</p>
                      </div>
                      <span className="flex shrink-0 items-center gap-1 font-mono text-[11px] text-ink-muted tabular-nums">
                        <MapPin className="h-3 w-3" />
                        {lot.latitude.toFixed(2)},{lot.longitude.toFixed(2)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="space-y-6 lg:col-span-7">
        {/* Multi-Supplier Selector + Agent Console */}
        <section className="rounded-xl border border-border bg-surface p-6">
          <h1 className="text-base font-semibold text-ink">{t('Agen pengadaan lintas petani & koperasi', 'Multi-Producer AI Procurement Agent')}</h1>
          <p className="mt-1 text-xs text-ink-secondary">
            {t(
              'Pilih beberapa petani/koperasi mitra, tulis target volume/tujuan, lalu agen akan membagi alokasi, memverifikasi EUDR kebun, dan berhenti di Gate 1.',
              'Select partner producers, enter your volume/destination goal, and the agent splits allocations, verifies EUDR origin, and pauses at Gate 1.'
            )}
          </p>

          <div className="mt-4">
            <p className="mb-2 text-xs font-medium text-ink-secondary">{t('Petani / Koperasi sumber yang dipilih:', 'Selected source producers:')}</p>
            {approvedSuppliers.length === 0 ? (
              <p className="rounded-lg bg-canvas p-3 text-xs text-ink-secondary">
                {t('Belum ada mitra aktif. Terima atau pilih mitra di menu Jaringan Petani / Koperasi.', 'No active partners yet. Approve or add producers in Producer Network.')}
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {approvedSuppliers.map((sup) => {
                  const active = effectiveSelectedSupplierIds.includes(sup.id);
                  const readyKg = state.processedBatches
                    .filter((b) => b.supplierId === sup.id && b.status === 'READY')
                    .reduce((s, b) => s + b.availableKg, 0);
                  return (
                    <button
                      key={sup.id}
                      type="button"
                      onClick={() => toggleSupplier(sup.id)}
                      className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs transition-colors ${
                        active
                          ? 'border-accent bg-accent-soft text-accent'
                          : 'border-border bg-canvas text-ink-secondary hover:text-ink'
                      }`}
                    >
                      <span className="font-medium">{sup.organization}</span>
                      <span className="font-mono text-[11px] opacity-80 tabular-nums">{formatKg(readyKg)}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <form onSubmit={handleRunAgent} className="mt-4 space-y-3">
            <textarea
              rows={2}
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              className="w-full resize-none rounded-lg border border-border bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {quickGoals.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setGoal(q)}
                    className="rounded-md border border-border bg-surface-muted px-2.5 py-1 text-xs text-ink-secondary hover:text-ink"
                  >
                    {q.split(' ').slice(0, 4).join(' ')}
                  </button>
                ))}
              </div>
              <button
                type="submit"
                disabled={busy || approvedSuppliers.length === 0}
                className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover disabled:opacity-50"
              >
                <Play className="h-3.5 w-3.5" />
                {busy ? t('Memproses...', 'Processing...') : t('Jalankan agen', 'Run Agent')}
              </button>
            </div>
          </form>
        </section>

        {/* Purchase Orders + Multi-Supplier Gate Progress */}
        <section className="rounded-xl border border-border bg-surface p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-ink">{t('Purchase Order & Persetujuan Lintas Pihak', 'Purchase Orders & Dual-Gate Approvals')}</h2>
            <span className="font-mono text-xs text-ink-muted">{myOrders.length} PO</span>
          </div>

          {myOrders.length === 0 ? (
            <p className="mt-4 rounded-lg border border-dashed border-border bg-canvas p-6 text-center text-xs text-ink-secondary">
              {t(
                'Belum ada PO. Jalankan agen di atas untuk menyusun alokasi lintas petani/koperasi.',
                'No POs yet. Run the procurement agent above to build a multi-producer order.'
              )}
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {myOrders.map((po) => (
                <div key={po.id} className="rounded-lg border border-border bg-canvas p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-medium text-ink">{po.poNumber}</span>
                      <StatusBadge status={po.status} />
                      {['APPROVED_READY', 'EXPORTED'].includes(po.status) && (
                        <>
                          <StatusBadge status={po.escrowStatus || 'UNPAID'} />
                          <StatusBadge status={po.shipmentStage || 'PREPARING'} />
                        </>
                      )}
                    </div>
                    <span className="font-mono text-sm font-medium text-ink tabular-nums">
                      {formatUsd(po.totalUsd)}
                    </span>
                  </div>

                  <div className="mt-2 grid grid-cols-2 gap-2 text-xs text-ink-secondary sm:grid-cols-4">
                    <span>{po.variety} · {formatKg(po.allocatedKg)}</span>
                    <span>{po.incoterms} {po.destinationCountry} · HS {po.hsCode}</span>
                    <span className="tabular-nums">{formatUsd(po.unitPriceUsd)}/kg</span>
                    <span className="tabular-nums">{formatIdr(po.totalIdr)}</span>
                  </div>

                  {/* Per-supplier allocation breakdown */}
                  <div className="mt-3 space-y-1.5 rounded-lg border border-border bg-surface p-3">
                    <p className="text-[11px] font-medium text-ink-muted">{t('Alokasi & Gate 2 per Petani / Koperasi:', 'Allocation & Gate 2 per Producer:')}</p>
                    {po.allocations.map((alloc) => (
                      <div key={alloc.batchId} className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="text-ink">
                          {alloc.supplierName}{' '}
                          <span className="font-mono text-ink-muted">({alloc.batchCode} · {formatKg(alloc.allocatedKg)})</span>
                        </span>
                        <div className="flex items-center gap-2">
                          <StatusBadge
                            status={alloc.approvedAt ? 'APPROVED' : alloc.rejectedAt ? 'REJECTED' : 'PENDING'}
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <OrderTimeline order={po} />

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-2 text-xs text-ink-muted">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      <span>{po.complianceStatus}</span>
                      {po.sha256Hash && <span className="font-mono">SHA256:{po.sha256Hash.slice(0, 10)}</span>}
                    </div>

                    <div className="flex items-center gap-2">
                      {po.status === 'AWAITING_EXPORTER' && (
                        <>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleGate1(po.id, 'reject')}
                            className="rounded-md border border-border bg-surface px-3 py-1.5 text-xs text-ink-secondary hover:text-ink"
                          >
                            {t('Tolak', 'Reject')}
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleGate1(po.id, 'approve')}
                            className="inline-flex items-center gap-1 rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-accent-hover"
                          >
                            <Check className="h-3.5 w-3.5" /> {t('Setujui Pesanan', 'Approve Order')}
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
                            <CreditCard className="h-3.5 w-3.5" /> {t('Konfirmasi Pembayaran', 'Confirm Payment')}
                          </button>
                        )}
                      {['APPROVED_READY', 'EXPORTED'].includes(po.status) && (
                        <a
                          href={`/api/orders/${po.id}/export`}
                          className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-accent-hover"
                        >
                          <Download className="h-3.5 w-3.5" /> {t('Unduh Export Pack PDF', 'Download Export Pack PDF')}
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Right: Tool Calling Execution Trace */}
      <div className="lg:col-span-5">
        <section className="rounded-xl border border-border bg-surface p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-ink">{t('Jejak eksekusi agen (Tool Calls)', 'Agent Execution Trace (Tool Calls)')}</h2>
            {latestRun && <StatusBadge status={latestRun.status} />}
          </div>
          {!latestRun ? (
            <p className="mt-4 text-xs text-ink-secondary">
              {t('Jalankan agen untuk melihat pemecahan tugas dan pemanggilan alat secara real-time.', 'Run the agent to inspect real-time task decomposition and tool calls.')}
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              <p className="rounded-lg bg-surface-muted px-3 py-2 text-xs text-ink-secondary">{latestRun.goal}</p>
              <ol className="relative space-y-3 border-l border-border pl-4">
                {latestRun.steps.map((s) => (
                  <li key={`${latestRun.id}-${s.step}`} className="relative">
                    <span
                      className={`absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-surface ${
                        s.status === 'DONE'
                          ? 'bg-accent'
                          : s.status === 'WAITING_APPROVAL'
                          ? 'bg-[#c58a24]'
                          : 'bg-[#b34030]'
                      }`}
                    />
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-medium text-ink">{s.tool}</span>
                      <span className="font-mono text-[11px] text-ink-muted tabular-nums">{s.durationMs} ms</span>
                    </div>
                    <p className="mt-0.5 text-xs text-ink-secondary">{s.summary}</p>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
