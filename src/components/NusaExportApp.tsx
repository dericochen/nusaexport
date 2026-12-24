'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Download,
  Factory,
  FileText,
  Layers,
  MapPin,
  Play,
  RotateCcw,
  ShieldCheck,
  Sprout,
  Truck,
  X,
} from 'lucide-react';
import {
  AgentRun,
  CoffeeVariety,
  FxRate,
  HarvestLot,
  ProcessMethod,
  ProcessedBatch,
  PurchaseOrder,
  Role,
} from '@/lib/types';

interface AppState {
  harvestLots: HarvestLot[];
  processedBatches: ProcessedBatch[];
  purchaseOrders: PurchaseOrder[];
  agentRuns: AgentRun[];
  fx: FxRate;
  storageMode: 'supabase' | 'local';
}

const ROLE_TABS: { id: Role; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'exporter', label: 'Pengekspor', icon: Truck },
  { id: 'processor', label: 'Pengelola', icon: Factory },
  { id: 'farmer', label: 'Petani', icon: Sprout },
];

const QUICK_GOALS = [
  'Siapkan 1.5 ton Arabika Gayo cupping >= 85 CIF Jerman',
  'Cari 900 kg Arabika Toraja FOB Jepang',
  'Pengadaan 2.5 ton Robusta Lampung FOB Amerika',
];

function formatKg(val: number) {
  return `${val.toLocaleString('id-ID')} kg`;
}

function formatUsd(val: number) {
  return `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatIdr(val: number) {
  return `Rp${Math.round(val).toLocaleString('id-ID')}`;
}

function StatusLabel({ status }: { status: string }) {
  const map: Record<string, { label: string; cls: string }> = {
    AVAILABLE: { label: 'Tersedia', cls: 'bg-accent-soft text-accent border-accent/20' },
    BATCHED: { label: 'Dibatch', cls: 'bg-surface-muted text-ink-secondary border-border' },
    LOCKED: { label: 'Terkunci PO', cls: 'bg-[#f5efe4] text-[#7a5216] border-[#e6d5b8]' },
    READY: { label: 'Siap ekspor', cls: 'bg-accent-soft text-accent border-accent/20' },
    RESERVED: { label: 'Direservasi', cls: 'bg-[#f5efe4] text-[#7a5216] border-[#e6d5b8]' },
    EXPORTED: { label: 'Terekspor', cls: 'bg-surface-muted text-ink border-border' },
    AWAITING_EXPORTER: { label: 'Menunggu Gate 1', cls: 'bg-[#f5efe4] text-[#7a5216] border-[#e6d5b8]' },
    AWAITING_PROCESSOR: { label: 'Menunggu Gate 2', cls: 'bg-[#e8eff5] text-[#224b6b] border-[#c8d8e6]' },
    APPROVED_READY: { label: 'Disetujui', cls: 'bg-accent-soft text-accent border-accent/20' },
    REJECTED: { label: 'Ditolak', cls: 'bg-[#f7ebe9] text-[#8a2f22] border-[#e7cbc6]' },
    WAITING_APPROVAL: { label: 'Menunggu persetujuan', cls: 'bg-[#f5efe4] text-[#7a5216] border-[#e6d5b8]' },
    COMPLETED: { label: 'Selesai', cls: 'bg-accent-soft text-accent border-accent/20' },
    DONE: { label: 'Selesai', cls: 'bg-accent-soft text-accent border-accent/20' },
    FAILED: { label: 'Gagal', cls: 'bg-[#f7ebe9] text-[#8a2f22] border-[#e7cbc6]' },
  };
  const info = map[status] || { label: status, cls: 'bg-surface-muted text-ink-secondary border-border' };
  return (
    <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${info.cls}`}>
      {info.label}
    </span>
  );
}

export default function NusaExportApp() {
  const [role, setRole] = useState<Role>('exporter');
  const [state, setState] = useState<AppState | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Exporter agent input
  const [goal, setGoal] = useState(QUICK_GOALS[0]);

  // Farmer harvest form
  const [farmerForm, setFarmerForm] = useState({
    farmerName: 'Pak Hendri Gayo',
    cooperative: 'Koperasi Gayo Mandiri',
    region: 'Aceh Tengah, Gayo',
    variety: 'Arabika' as CoffeeVariety,
    weightKg: '1000',
    moisturePct: '11.6',
    farmGateIdrPerKg: '99000',
    latitude: '4.6352',
    longitude: '96.8491',
    eudrVerified: true,
  });

  // Processor batch form
  const [selectedLotIds, setSelectedLotIds] = useState<string[]>([]);
  const [batchForm, setBatchForm] = useState({
    processorName: 'Gayo Highland Mill',
    processMethod: 'Washed' as ProcessMethod,
    cuppingScore: '85.8',
    unitPriceUsd: '8.75',
  });

  const loadState = useCallback(async () => {
    try {
      const res = await fetch('/api/state', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memuat data');
      setState(data as AppState);
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Gagal memuat data' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadState();
  }, [loadState]);

  const metrics = useMemo(() => {
    if (!state) return null;
    const farmerKg = state.harvestLots.reduce((s, l) => s + l.weightKg, 0);
    const readyBatchKg = state.processedBatches
      .filter((b) => b.status === 'READY')
      .reduce((s, b) => s + b.availableKg, 0);
    const pendingGates = state.purchaseOrders.filter((o) =>
      ['AWAITING_EXPORTER', 'AWAITING_PROCESSOR'].includes(o.status)
    ).length;
    const totalPoUsd = state.purchaseOrders
      .filter((o) => ['APPROVED_READY', 'EXPORTED'].includes(o.status))
      .reduce((s, o) => s + o.totalUsd, 0);
    return { farmerKg, readyBatchKg, pendingGates, totalPoUsd };
  }, [state]);

  async function handleRunAgent(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/agent/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ goal }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Agen gagal dijalankan');
      setFeedback({
        type: data.run.status === 'FAILED' ? 'err' : 'ok',
        text: data.run.summary,
      });
      await loadState();
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Kesalahan agen' });
    } finally {
      setBusy(false);
    }
  }

  async function handleApprove(orderId: string, actor: 'exporter' | 'processor', decision: 'approve' | 'reject') {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/orders/${orderId}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ actor, decision }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memperbarui status PO');
      setFeedback({ type: 'ok', text: data.order.note });
      await loadState();
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Gagal memproses persetujuan' });
    } finally {
      setBusy(false);
    }
  }

  async function handleAddHarvest(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/harvest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...farmerForm,
          weightKg: Number(farmerForm.weightKg),
          moisturePct: Number(farmerForm.moisturePct),
          farmGateIdrPerKg: Number(farmerForm.farmGateIdrPerKg),
          latitude: Number(farmerForm.latitude),
          longitude: Number(farmerForm.longitude),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan lot panen');
      setFeedback({ type: 'ok', text: `Lot panen ${data.lot.code} tercatat dan siap dibatch pengelola.` });
      await loadState();
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Gagal menyimpan lot' });
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateBatch(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...batchForm,
          cuppingScore: Number(batchForm.cuppingScore),
          unitPriceUsd: Number(batchForm.unitPriceUsd),
          lotIds: selectedLotIds,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal membuat batch');
      setSelectedLotIds([]);
      setFeedback({ type: 'ok', text: `Batch ${data.batch.code} (${formatKg(data.batch.readyKg)}) siap ditawarkan ke pengekspor.` });
      await loadState();
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Gagal membuat batch' });
    } finally {
      setBusy(false);
    }
  }

  async function handleReset() {
    setBusy(true);
    setFeedback(null);
    try {
      await fetch('/api/state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reset' }),
      });
      setSelectedLotIds([]);
      await loadState();
      setFeedback({ type: 'ok', text: 'Data demo dikembalikan ke kondisi awal.' });
    } finally {
      setBusy(false);
    }
  }

  function toggleLot(id: string) {
    setSelectedLotIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  const availableLots = state?.harvestLots.filter((l) => l.status === 'AVAILABLE') || [];
  const latestRun = state?.agentRuns[0] || null;
  const waitingProcessorOrders = state?.purchaseOrders.filter((o) => o.status === 'AWAITING_PROCESSOR') || [];

  return (
    <div className="min-h-screen bg-canvas">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 border-b border-border bg-surface/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-4 px-6 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-white">
              <Layers className="h-4 w-4" strokeWidth={1.75} />
            </div>
            <div className="flex items-baseline gap-2.5">
              <span className="text-base font-semibold tracking-tight text-ink">NusaExport</span>
              <span className="hidden text-xs text-ink-muted sm:inline">
                Rantai pasok kopi B2B · Petani, Pengelola, Pengekspor
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {state && (
              <div className="hidden items-center gap-2 rounded-lg border border-border bg-canvas px-2.5 py-1.5 text-xs text-ink-secondary md:flex">
                <span className="font-mono tabular-nums">
                  USD/IDR {state.fx.rate.toLocaleString('id-ID')}
                </span>
                <span className="text-ink-muted">·</span>
                <span className="font-mono text-ink-muted">
                  {state.storageMode === 'supabase' ? 'Supabase' : 'Demo store'}
                </span>
              </div>
            )}

            <nav className="flex items-center rounded-lg border border-border bg-surface-muted p-0.5" aria-label="Pilih peran">
              {ROLE_TABS.map(({ id, label, icon: Icon }) => {
                const active = role === id;
                const badgeCount = id === 'processor' ? waitingProcessorOrders.length : 0;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setRole(id)}
                    className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                      active
                        ? 'bg-surface text-ink shadow-xs'
                        : 'text-ink-secondary hover:text-ink'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{label}</span>
                    {badgeCount > 0 && (
                      <span className="ml-0.5 rounded bg-accent px-1.5 py-0.5 font-mono text-[10px] leading-none text-white tabular-nums">
                        {badgeCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <button
              type="button"
              onClick={handleReset}
              disabled={busy}
              title="Reset data demo"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1360px] px-6 py-6">
        {/* Feedback banner */}
        {feedback && (
          <div
            className={`mb-5 flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
              feedback.type === 'ok'
                ? 'border-accent/25 bg-accent-soft text-accent'
                : 'border-[#e7cbc6] bg-[#f7ebe9] text-[#8a2f22]'
            }`}
          >
            <span>{feedback.text}</span>
            <button type="button" onClick={() => setFeedback(null)} className="opacity-70 hover:opacity-100">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Compact KPI row */}
        {metrics && (
          <section className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="rounded-xl border border-border bg-surface p-5">
              <p className="text-xs text-ink-secondary">Pasokan tercatat petani</p>
              <p className="mt-2 text-2xl font-semibold tracking-tight text-ink tabular-nums">
                {formatKg(metrics.farmerKg)}
              </p>
              <p className="mt-1 text-xs text-ink-muted">{state?.harvestLots.length} lot panen</p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-5">
              <p className="text-xs text-ink-secondary">Batch siap ekspor</p>
              <p className="mt-2 text-2xl font-semibold tracking-tight text-ink tabular-nums">
                {formatKg(metrics.readyBatchKg)}
              </p>
              <p className="mt-1 text-xs text-ink-muted">{state?.processedBatches.length} batch pengelola</p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-5">
              <p className="text-xs text-ink-secondary">Menunggu persetujuan manusia</p>
              <p className="mt-2 text-2xl font-semibold tracking-tight text-ink tabular-nums">
                {metrics.pendingGates}
              </p>
              <p className="mt-1 text-xs text-ink-muted">Gate 1 dan Gate 2</p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-5">
              <p className="text-xs text-ink-secondary">Nilai PO disetujui</p>
              <p className="mt-2 text-2xl font-semibold tracking-tight text-accent tabular-nums">
                {formatUsd(metrics.totalPoUsd)}
              </p>
              <p className="mt-1 text-xs text-ink-muted">Siap atau sudah diekspor</p>
            </div>
          </section>
        )}

        {loading || !state ? (
          <div className="rounded-xl border border-border bg-surface p-12 text-center text-sm text-ink-secondary">
            Memuat ledger NusaExport...
          </div>
        ) : (
          <>
            {/* EXPORTER VIEW (PRIMARY CUSTOMER) */}
            {role === 'exporter' && (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                {/* Left: Agent Console + Purchase Orders */}
                <div className="space-y-6 lg:col-span-7">
                  <section className="rounded-xl border border-border bg-surface p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h1 className="text-lg font-semibold text-ink">Agen pengadaan dan kesiapan ekspor</h1>
                        <p className="mt-1 text-sm text-ink-secondary">
                          Masukkan target pengadaan. Agen akan memecah tugas, memanggil alat inventori, FX, dan regulasi, lalu berhenti di Gate 1 sebelum stok dikunci.
                        </p>
                      </div>
                    </div>

                    <form onSubmit={handleRunAgent} className="mt-4 space-y-3">
                      <textarea
                        rows={2}
                        value={goal}
                        onChange={(e) => setGoal(e.target.value)}
                        placeholder="Contoh: Siapkan 1.5 ton Arabika Gayo cupping >= 85 CIF Jerman"
                        className="w-full resize-none rounded-lg border border-border bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap gap-1.5">
                          {QUICK_GOALS.map((q) => (
                            <button
                              key={q}
                              type="button"
                              onClick={() => setGoal(q)}
                              className="rounded-md border border-border bg-surface-muted px-2.5 py-1 text-xs text-ink-secondary transition-colors hover:text-ink"
                            >
                              {q.split(' ').slice(0, 4).join(' ')}
                            </button>
                          ))}
                        </div>
                        <button
                          type="submit"
                          disabled={busy}
                          className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-50"
                        >
                          <Play className="h-3.5 w-3.5" />
                          {busy ? 'Memproses...' : 'Jalankan agen'}
                        </button>
                      </div>
                    </form>
                  </section>

                  {/* Purchase Orders & Human-in-the-Loop Gate 1 */}
                  <section className="rounded-xl border border-border bg-surface p-6">
                    <div className="flex items-center justify-between">
                      <h2 className="text-base font-semibold text-ink">Purchase order dan Gate 1</h2>
                      <span className="font-mono text-xs text-ink-muted tabular-nums">
                        {state.purchaseOrders.length} PO
                      </span>
                    </div>

                    {state.purchaseOrders.length === 0 ? (
                      <div className="mt-4 rounded-lg border border-dashed border-border bg-canvas p-6 text-center text-sm text-ink-secondary">
                        Belum ada PO. Jalankan agen di atas untuk membuat draf PO dan memeriksa kepatuhan ekspor.
                      </div>
                    ) : (
                      <div className="mt-4 space-y-3">
                        {state.purchaseOrders.map((po) => (
                          <div key={po.id} className="rounded-lg border border-border bg-canvas p-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2.5">
                                <span className="font-mono text-sm font-medium text-ink">{po.poNumber}</span>
                                <StatusLabel status={po.status} />
                              </div>
                              <span className="font-mono text-sm font-medium text-ink tabular-nums">
                                {formatUsd(po.totalUsd)}
                              </span>
                            </div>

                            <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-ink-secondary sm:grid-cols-4">
                              <span>{po.variety} · {formatKg(po.allocatedKg)}</span>
                              <span>{po.incoterms} {po.destinationCountry} · HS {po.hsCode}</span>
                              <span className="tabular-nums">{formatUsd(po.unitPriceUsd)}/kg</span>
                              <span className="tabular-nums">{formatIdr(po.totalIdr)}</span>
                            </div>

                            <p className="mt-2 text-xs text-ink-secondary">{po.note}</p>

                            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                              <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                                <ShieldCheck className="h-3.5 w-3.5" />
                                <span>{po.complianceStatus}</span>
                                {po.sha256Hash && (
                                  <span className="font-mono">SHA256:{po.sha256Hash.slice(0, 10)}</span>
                                )}
                              </div>

                              <div className="flex items-center gap-2">
                                {po.status === 'AWAITING_EXPORTER' && (
                                  <>
                                    <button
                                      type="button"
                                      disabled={busy}
                                      onClick={() => handleApprove(po.id, 'exporter', 'reject')}
                                      className="rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-ink-secondary hover:text-ink"
                                    >
                                      Tolak
                                    </button>
                                    <button
                                      type="button"
                                      disabled={busy}
                                      onClick={() => handleApprove(po.id, 'exporter', 'approve')}
                                      className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-accent-hover"
                                    >
                                      <Check className="h-3.5 w-3.5" />
                                      Setujui Gate 1
                                    </button>
                                  </>
                                )}
                                {po.status === 'AWAITING_PROCESSOR' && (
                                  <button
                                    type="button"
                                    onClick={() => setRole('processor')}
                                    className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface-muted"
                                  >
                                    Lanjut ke Pengelola
                                    <ArrowRight className="h-3.5 w-3.5" />
                                  </button>
                                )}
                                {['APPROVED_READY', 'EXPORTED'].includes(po.status) && (
                                  <a
                                    href={`/api/orders/${po.id}/export`}
                                    className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-accent-hover"
                                  >
                                    <Download className="h-3.5 w-3.5" />
                                    Unduh Export Pack PDF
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

                {/* Right: Tool Calling Execution Trace + Traceability Chain */}
                <div className="space-y-6 lg:col-span-5">
                  <section className="rounded-xl border border-border bg-surface p-6">
                    <div className="flex items-center justify-between">
                      <h2 className="text-base font-semibold text-ink">Jejak eksekusi agen</h2>
                      {latestRun && <StatusLabel status={latestRun.status} />}
                    </div>

                    {!latestRun ? (
                      <p className="mt-4 text-sm text-ink-secondary">
                        Setiap pemanggilan alat (<span className="font-mono text-xs">tool call</span>) akan tercatat di sini secara transparan.
                      </p>
                    ) : (
                      <div className="mt-4 space-y-3">
                        <p className="rounded-lg bg-surface-muted px-3 py-2 text-xs text-ink-secondary">
                          {latestRun.goal}
                        </p>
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
                                <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                                  {s.durationMs} ms
                                </span>
                              </div>
                              <p className="mt-0.5 text-xs text-ink-secondary">{s.summary}</p>
                            </li>
                          ))}
                        </ol>
                      </div>
                    )}
                  </section>

                  <section className="rounded-xl border border-border bg-surface p-6">
                    <h2 className="text-base font-semibold text-ink">Rantai keterlacakan aktif</h2>
                    <div className="mt-4 space-y-3">
                      {state.processedBatches.map((batch) => (
                        <div key={batch.id} className="rounded-lg border border-border p-3.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs font-medium text-ink">{batch.code}</span>
                            <StatusLabel status={batch.status} />
                          </div>
                          <p className="mt-1 text-xs text-ink-secondary">
                            {batch.processorName} · {batch.variety} {batch.processMethod} · Cupping {batch.cuppingScore}
                          </p>
                          <div className="mt-2 flex items-center justify-between text-xs text-ink-muted tabular-nums">
                            <span>Tersedia {formatKg(batch.availableKg)}</span>
                            <span>{formatUsd(batch.unitPriceUsd)}/kg</span>
                          </div>
                          <div className="mt-2.5 space-y-1 border-l border-border pl-3">
                            {batch.links.map((link) => {
                              const lot = state.harvestLots.find((h) => h.id === link.harvestLotId);
                              if (!lot) return null;
                              return (
                                <div key={lot.id} className="flex items-center justify-between gap-2 text-[11px] text-ink-secondary">
                                  <span className="truncate">
                                    <span className="font-mono text-ink">{lot.code}</span> · {lot.farmerName}
                                  </span>
                                  <span className="flex items-center gap-1 font-mono text-ink-muted tabular-nums">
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
                </div>
              </div>
            )}

            {/* PROCESSOR VIEW (PENGELOLA / KOPERASI) */}
            {role === 'processor' && (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="space-y-6 lg:col-span-7">
                  <section className="rounded-xl border border-border bg-surface p-6">
                    <h1 className="text-lg font-semibold text-ink">Gate 2 · Konfirmasi stok fisik PO</h1>
                    <p className="mt-1 text-sm text-ink-secondary">
                      PO yang sudah disetujui Pengekspor wajib dikonfirmasi Pengelola sebelum stok petani dikunci dan Export Pack PDF dibuka.
                    </p>

                    {waitingProcessorOrders.length === 0 ? (
                      <div className="mt-4 rounded-lg border border-dashed border-border bg-canvas p-6 text-center text-sm text-ink-secondary">
                        Tidak ada PO menunggu konfirmasi Pengelola saat ini.
                      </div>
                    ) : (
                      <div className="mt-4 space-y-3">
                        {waitingProcessorOrders.map((po) => (
                          <div key={po.id} className="rounded-lg border border-border bg-canvas p-4">
                            <div className="flex items-center justify-between">
                              <span className="font-mono text-sm font-medium text-ink">{po.poNumber}</span>
                              <StatusLabel status={po.status} />
                            </div>
                            <p className="mt-1 text-xs text-ink-secondary">
                              {po.buyerName} · {po.variety} {formatKg(po.allocatedKg)} · {formatUsd(po.totalUsd)}
                            </p>
                            <div className="mt-3 flex justify-end gap-2">
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleApprove(po.id, 'processor', 'reject')}
                                className="rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-ink-secondary hover:text-ink"
                              >
                                Tahan stok
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleApprove(po.id, 'processor', 'approve')}
                                className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-accent-hover"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Konfirmasi & Kunci Lot
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>

                  <section className="rounded-xl border border-border bg-surface p-6">
                    <h2 className="text-base font-semibold text-ink">Daftar batch pengelola</h2>
                    <div className="mt-4 overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead>
                          <tr className="border-b border-border text-xs text-ink-muted">
                            <th className="pb-2.5 font-medium">Kode</th>
                            <th className="pb-2.5 font-medium">Varietas</th>
                            <th className="pb-2.5 font-medium">Proses</th>
                            <th className="pb-2.5 text-right font-medium">Cupping</th>
                            <th className="pb-2.5 text-right font-medium">Tersedia</th>
                            <th className="pb-2.5 text-right font-medium">Harga/kg</th>
                            <th className="pb-2.5 text-right font-medium">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border text-xs">
                          {state.processedBatches.map((b) => (
                            <tr key={b.id}>
                              <td className="py-3 font-mono text-ink">{b.code}</td>
                              <td className="py-3 text-ink">{b.variety}</td>
                              <td className="py-3 text-ink-secondary">{b.processMethod}</td>
                              <td className="py-3 text-right font-mono tabular-nums">{b.cuppingScore}</td>
                              <td className="py-3 text-right font-mono tabular-nums">{formatKg(b.availableKg)}</td>
                              <td className="py-3 text-right font-mono tabular-nums">{formatUsd(b.unitPriceUsd)}</td>
                              <td className="py-3 text-right">
                                <StatusLabel status={b.status} />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                </div>

                <div className="lg:col-span-5">
                  <section className="rounded-xl border border-border bg-surface p-6">
                    <h2 className="text-base font-semibold text-ink">Buat batch dari lot petani</h2>
                    <p className="mt-1 text-xs text-ink-secondary">
                      Pilih lot panen berstatus tersedia dengan varietas yang sama. Rendemen green bean dihitung otomatis 85%.
                    </p>

                    <form onSubmit={handleCreateBatch} className="mt-4 space-y-4">
                      <div className="space-y-2">
                        {availableLots.length === 0 ? (
                          <p className="rounded-lg bg-canvas p-3 text-xs text-ink-secondary">
                            Semua lot petani sudah dibatch. Tambahkan lot baru dari tab Petani.
                          </p>
                        ) : (
                          availableLots.map((lot) => {
                            const checked = selectedLotIds.includes(lot.id);
                            return (
                              <label
                                key={lot.id}
                                className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-xs transition-colors ${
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
                                    <p className="text-ink-secondary">{lot.farmerName} · {lot.region}</p>
                                  </div>
                                </div>
                                <span className="font-mono text-ink tabular-nums">{formatKg(lot.weightKg)}</span>
                              </label>
                            );
                          })
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="mb-1 block text-xs text-ink-secondary">Nama mill / pengelola</label>
                          <input
                            value={batchForm.processorName}
                            onChange={(e) => setBatchForm({ ...batchForm, processorName: e.target.value })}
                            className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm focus:border-accent focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs text-ink-secondary">Metode proses</label>
                          <select
                            value={batchForm.processMethod}
                            onChange={(e) => setBatchForm({ ...batchForm, processMethod: e.target.value as ProcessMethod })}
                            className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm focus:border-accent focus:outline-none"
                          >
                            <option value="Washed">Washed</option>
                            <option value="Wet-Hulled">Wet-Hulled</option>
                            <option value="Natural">Natural</option>
                            <option value="Honey">Honey</option>
                          </select>
                        </div>
                        <div>
                          <label className="mb-1 block text-xs text-ink-secondary">Cupping score</label>
                          <input
                            type="number"
                            step="0.1"
                            value={batchForm.cuppingScore}
                            onChange={(e) => setBatchForm({ ...batchForm, cuppingScore: e.target.value })}
                            className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm tabular-nums focus:border-accent focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs text-ink-secondary">Harga FOB (USD/kg)</label>
                          <input
                            type="number"
                            step="0.05"
                            value={batchForm.unitPriceUsd}
                            onChange={(e) => setBatchForm({ ...batchForm, unitPriceUsd: e.target.value })}
                            className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm tabular-nums focus:border-accent focus:outline-none"
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={busy || selectedLotIds.length === 0}
                        className="w-full rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-50"
                      >
                        Rilis batch siap ekspor
                      </button>
                    </form>
                  </section>
                </div>
              </div>
            )}

            {/* FARMER VIEW (PETANI) */}
            {role === 'farmer' && (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <section className="rounded-xl border border-border bg-surface p-6">
                    <h1 className="text-lg font-semibold text-ink">Catat hasil panen baru</h1>
                    <p className="mt-1 text-xs text-ink-secondary">
                      Koordinat kebun digunakan agen ekspor untuk memverifikasi kesiapan regulasi EUDR.
                    </p>

                    <form onSubmit={handleAddHarvest} className="mt-4 space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div className="col-span-2">
                          <label className="mb-1 block text-xs text-ink-secondary">Nama petani</label>
                          <input
                            value={farmerForm.farmerName}
                            onChange={(e) => setFarmerForm({ ...farmerForm, farmerName: e.target.value })}
                            className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm focus:border-accent focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs text-ink-secondary">Koperasi</label>
                          <input
                            value={farmerForm.cooperative}
                            onChange={(e) => setFarmerForm({ ...farmerForm, cooperative: e.target.value })}
                            className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm focus:border-accent focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs text-ink-secondary">Wilayah kebun</label>
                          <input
                            value={farmerForm.region}
                            onChange={(e) => setFarmerForm({ ...farmerForm, region: e.target.value })}
                            className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm focus:border-accent focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs text-ink-secondary">Varietas</label>
                          <select
                            value={farmerForm.variety}
                            onChange={(e) => setFarmerForm({ ...farmerForm, variety: e.target.value as CoffeeVariety })}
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
                            value={farmerForm.weightKg}
                            onChange={(e) => setFarmerForm({ ...farmerForm, weightKg: e.target.value })}
                            className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm tabular-nums focus:border-accent focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs text-ink-secondary">Kadar air (%)</label>
                          <input
                            type="number"
                            step="0.1"
                            value={farmerForm.moisturePct}
                            onChange={(e) => setFarmerForm({ ...farmerForm, moisturePct: e.target.value })}
                            className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm tabular-nums focus:border-accent focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs text-ink-secondary">Harga (Rp/kg)</label>
                          <input
                            type="number"
                            value={farmerForm.farmGateIdrPerKg}
                            onChange={(e) => setFarmerForm({ ...farmerForm, farmGateIdrPerKg: e.target.value })}
                            className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm tabular-nums focus:border-accent focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs text-ink-secondary">Latitude</label>
                          <input
                            type="number"
                            step="0.0001"
                            value={farmerForm.latitude}
                            onChange={(e) => setFarmerForm({ ...farmerForm, latitude: e.target.value })}
                            className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm font-mono tabular-nums focus:border-accent focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs text-ink-secondary">Longitude</label>
                          <input
                            type="number"
                            step="0.0001"
                            value={farmerForm.longitude}
                            onChange={(e) => setFarmerForm({ ...farmerForm, longitude: e.target.value })}
                            className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm font-mono tabular-nums focus:border-accent focus:outline-none"
                          />
                        </div>
                      </div>

                      <label className="flex items-center gap-2 text-xs text-ink-secondary">
                        <input
                          type="checkbox"
                          checked={farmerForm.eudrVerified}
                          onChange={(e) => setFarmerForm({ ...farmerForm, eudrVerified: e.target.checked })}
                          className="accent-accent"
                        />
                        <span>Bukti lahan bebas deforestasi (EUDR) tersedia</span>
                      </label>

                      <button
                        type="submit"
                        disabled={busy}
                        className="w-full rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-50"
                      >
                        Simpan lot panen
                      </button>
                    </form>
                  </section>
                </div>

                <div className="lg:col-span-7">
                  <section className="rounded-xl border border-border bg-surface p-6">
                    <div className="flex items-center justify-between">
                      <h2 className="text-base font-semibold text-ink">Buku panen dan status keterlacakan</h2>
                      <span className="font-mono text-xs text-ink-muted tabular-nums">
                        {state.harvestLots.length} lot
                      </span>
                    </div>

                    <div className="mt-4 overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead>
                          <tr className="border-b border-border text-xs text-ink-muted">
                            <th className="pb-2.5 font-medium">Lot</th>
                            <th className="pb-2.5 font-medium">Petani</th>
                            <th className="pb-2.5 font-medium">Varietas</th>
                            <th className="pb-2.5 text-right font-medium">Berat</th>
                            <th className="pb-2.5 text-right font-medium">Harga/kg</th>
                            <th className="pb-2.5 text-right font-medium">EUDR</th>
                            <th className="pb-2.5 text-right font-medium">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border text-xs">
                          {state.harvestLots.map((lot) => (
                            <tr key={lot.id}>
                              <td className="py-3 font-mono text-ink">{lot.code}</td>
                              <td className="py-3">
                                <p className="text-ink">{lot.farmerName}</p>
                                <p className="text-[11px] text-ink-muted">{lot.region}</p>
                              </td>
                              <td className="py-3 text-ink-secondary">{lot.variety}</td>
                              <td className="py-3 text-right font-mono tabular-nums">{formatKg(lot.weightKg)}</td>
                              <td className="py-3 text-right font-mono tabular-nums">{formatIdr(lot.farmGateIdrPerKg)}</td>
                              <td className="py-3 text-right">
                                <span className={lot.eudrVerified ? 'text-accent' : 'text-ink-muted'}>
                                  {lot.eudrVerified ? 'Ya' : 'Belum'}
                                </span>
                              </td>
                              <td className="py-3 text-right">
                                <StatusLabel status={lot.status} />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      <footer className="mt-10 border-t border-border bg-surface">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-2 px-6 py-4 text-xs text-ink-muted">
          <div className="flex items-center gap-2">
            <FileText className="h-3.5 w-3.5" />
            <span>NusaExport · Data sintetis untuk demonstrasi Tech League 2026</span>
          </div>
          <span>Agen otonom dengan gerbang persetujuan manusia (Gate 1 dan Gate 2)</span>
        </div>
      </footer>
    </div>
  );
}
