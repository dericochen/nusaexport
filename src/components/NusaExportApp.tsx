'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Factory,
  GitBranch,
  Layers,
  LogOut,
  RotateCcw,
  Send,
  Sprout,
  Truck,
  Users,
  X,
} from 'lucide-react';
import AuthGate from './AuthGate';
import ExporterWorkspace from './ExporterWorkspace';
import FarmerWorkspace from './FarmerWorkspace';
import SupplierWorkspace from './SupplierWorkspace';
import { AppState, roleLabel } from './ui';

export default function NusaExportApp() {
  const [state, setState] = useState<AppState | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<string>('main');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadState = useCallback(async () => {
    try {
      const res = await fetch('/api/state', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok) setState(data as AppState);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadState();
  }, [loadState]);

  async function runAction(fn: () => Promise<void>) {
    setBusy(true);
    setFeedback(null);
    try {
      await fn();
      await loadState();
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Terjadi kesalahan' });
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    await runAction(async () => {
      await fetch('/api/auth/logout', { method: 'POST' });
      setTab('main');
    });
  }

  async function handleQuickSwitch(userId: string) {
    await runAction(async () => {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ demoUserId: userId }),
      });
      if (!res.ok) throw new Error('Gagal beralih akun');
      setTab('main');
    });
  }

  async function handleReset() {
    await runAction(async () => {
      await fetch('/api/state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reset' }),
      });
      setFeedback({ type: 'ok', text: 'Data demo dikembalikan ke kondisi awal.' });
    });
  }

  if (loading || !state) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas text-sm text-ink-secondary">
        Memuat NusaExport...
      </div>
    );
  }

  if (!state.currentUser) {
    return <AuthGate users={state.users} onAuthenticated={loadState} />;
  }

  const user = state.currentUser;

  const navItems =
    user.role === 'exporter'
      ? [
          { id: 'main', label: 'Agen & Purchase Order', icon: Truck },
          {
            id: 'suppliers',
            label: 'Jaringan Supplier',
            icon: Users,
            badge: state.partnerships.filter(
              (p) => p.type === 'SUPPLIER_TO_EXPORTER' && p.targetId === user.id && p.status === 'PENDING'
            ).length,
          },
          { id: 'traceability', label: 'Rantai Keterlacakan', icon: GitBranch },
        ]
      : user.role === 'supplier'
      ? [
          {
            id: 'main',
            label: 'Gate 2 & Batch',
            icon: Factory,
            badge: state.purchaseOrders.filter(
              (po) =>
                po.status === 'AWAITING_SUPPLIERS' &&
                po.allocations.some((a) => a.supplierId === user.id && !a.approvedAt && !a.rejectedAt)
            ).length,
          },
          {
            id: 'farmers',
            label: 'Pengajuan & Pilih Petani',
            icon: Users,
            badge: state.partnerships.filter(
              (p) => p.type === 'FARMER_TO_SUPPLIER' && p.targetId === user.id && p.status === 'PENDING'
            ).length,
          },
          { id: 'exporters', label: 'Ajukan ke Pengekspor', icon: Send },
        ]
      : [
          { id: 'main', label: 'Lot Panen & Pendapatan', icon: Sprout },
          { id: 'apply', label: 'Ajukan ke Supplier', icon: Send },
        ];

  return (
    <div className="min-h-screen bg-canvas">
      {/* Top bar */}
      <header className="sticky top-0 z-20 border-b border-border bg-surface/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-6 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-white">
              <Layers className="h-4 w-4" strokeWidth={1.75} />
            </div>
            <div className="flex items-baseline gap-2.5">
              <span className="text-base font-semibold tracking-tight text-ink">NusaExport</span>
              <span className="rounded bg-surface-muted px-2 py-0.5 text-xs font-medium text-ink-secondary">
                {roleLabel(user.role)}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="hidden items-center gap-2 rounded-lg border border-border bg-canvas px-2.5 py-1.5 text-xs text-ink-secondary md:flex">
              <span className="font-mono tabular-nums">USD/IDR {state.fx.rate.toLocaleString('id-ID')}</span>
              <span className="text-ink-muted">·</span>
              <span className="font-mono text-ink-muted">
                {state.storageMode === 'supabase' ? 'Supabase' : 'Demo store'}
              </span>
            </div>

            <select
              aria-label="Ganti akun demo cepat"
              value={user.id}
              onChange={(e) => handleQuickSwitch(e.target.value)}
              className="rounded-lg border border-border bg-canvas px-2.5 py-1.5 text-xs font-medium text-ink focus:border-accent focus:outline-none"
            >
              {state.users.map((u) => (
                <option key={u.id} value={u.id}>
                  {roleLabel(u.role)} · {u.name} ({u.organization})
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleReset}
              disabled={busy}
              title="Reset data demo"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-ink-secondary hover:bg-surface-muted hover:text-ink"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={handleLogout}
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-ink-secondary hover:bg-surface-muted hover:text-ink"
            >
              <LogOut className="h-3.5 w-3.5" />
              Keluar
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-6 px-6 py-6 lg:grid-cols-12">
        {/* Sidebar */}
        <aside className="space-y-4 lg:col-span-3 xl:col-span-2">
          <div className="rounded-xl border border-border bg-surface p-4">
            <p className="text-sm font-semibold text-ink">{user.name}</p>
            <p className="mt-0.5 text-xs text-ink-secondary">{user.organization}</p>
            <p className="mt-1 font-mono text-[11px] text-ink-muted">{user.region}</p>
          </div>

          <nav className="space-y-1 rounded-xl border border-border bg-surface p-2">
            {navItems.map(({ id, label, icon: Icon, badge }) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors ${
                    active ? 'bg-accent-soft text-accent' : 'text-ink-secondary hover:bg-surface-muted hover:text-ink'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{label}</span>
                  </span>
                  {badge && badge > 0 ? (
                    <span className="rounded bg-accent px-1.5 py-0.5 font-mono text-[10px] leading-none text-white tabular-nums">
                      {badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main content */}
        <main className="lg:col-span-9 xl:col-span-10">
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

          {user.role === 'exporter' && (
            <ExporterWorkspace
              user={user}
              state={state}
              tab={tab}
              busy={busy}
              onAction={runAction}
              onFeedback={(type, text) => setFeedback({ type, text })}
              onQuickSwitchAccount={handleQuickSwitch}
            />
          )}

          {user.role === 'supplier' && (
            <SupplierWorkspace
              user={user}
              state={state}
              tab={tab}
              busy={busy}
              onAction={runAction}
              onFeedback={(type, text) => setFeedback({ type, text })}
            />
          )}

          {user.role === 'farmer' && (
            <FarmerWorkspace
              user={user}
              state={state}
              tab={tab}
              busy={busy}
              onAction={runAction}
              onFeedback={(type, text) => setFeedback({ type, text })}
            />
          )}
        </main>
      </div>
    </div>
  );
}
