'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  BarChart3,
  Bell,
  ClipboardList,
  Factory,
  GitBranch,
  Handshake,
  LogOut,
  MessageSquare,
  Settings2,
  ShieldCheck,
  ShoppingBag,
  Sprout,
  Store,
  TicketPercent,
  Truck,
  Users,
  X,
} from 'lucide-react';
import AdminWorkspace from './AdminWorkspace';
import BuyerWorkspace from './BuyerWorkspace';
import CoffeeBeanLogo from './CoffeeBeanLogo';
import ExporterWorkspace from './ExporterWorkspace';
import FarmerWorkspace from './FarmerWorkspace';
import { LanguageToggle, useLang } from './LanguageProvider';
import { BackToTopButton, HeaderDropdown } from './MotionPrimitives';
import ProfileSettingsPanel from './ProfileSettingsPanel';
import SupplierWorkspace from './SupplierWorkspace';
import {
  ChatTranslatePanel,
  PdfGuideButton,
  SupplyContractsPanel,
  VoucherManagerPanel,
} from './TradeExtrasPanels';
import { AppState, StatusBadge, roleLabel } from './ui';

export default function NusaExportApp() {
  const router = useRouter();
  const { lang, t } = useLang();
  const [state, setState] = useState<AppState | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<string>('main');
  const [chatCtx, setChatCtx] = useState<{ partnerId?: string; batchId?: string; draft?: string }>({});
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const prevLangRef = React.useRef<string | null>(null);

  // Sync navbar ID | EN toggle changes directly to the logged-in user's preferredLang in DB
  // so partner chat messages immediately translate into the newly selected language!
  useEffect(() => {
    const prev = prevLangRef.current;
    prevLangRef.current = lang;
    if (!prev || prev === lang || !state?.currentUser) return;
    if (state.currentUser.preferredLang === lang) return;
    fetch('/api/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ preferredLang: lang }),
    }).catch(() => {});
  }, [lang, state?.currentUser]);

  // Support deep links from Marketplace & Seller storefront, e.g. /dashboard?tab=chat&partnerId=...&batchId=...
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled || typeof window === 'undefined') return;
      const qs = new URLSearchParams(window.location.search);
      const qTab = qs.get('tab');
      const qPartner = qs.get('partnerId') || undefined;
      const qBatch = qs.get('batchId') || undefined;
      const qDraft = qs.get('draft') || undefined;
      if (qTab) setTab(qTab);
      if (qPartner || qBatch || qDraft) {
        setChatCtx({ partnerId: qPartner, batchId: qBatch, draft: qDraft });
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const loadState = useCallback(async () => {
    try {
      const res = await fetch('/api/state', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok) {
        if (data.needsEmailVerification) {
          router.replace(`/verify-pending?email=${encodeURIComponent(data.pendingEmail || '')}`);
          return;
        }
        if (!data.currentUser) {
          router.replace(data.suspended ? '/login?suspended=1' : '/login');
          return;
        }
        setState(data as AppState);
      }
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadState();
    // Auto-refresh live state every 15s when page is visible (realtime notifications, orders & chat counts)
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadState();
      }
    }, 15_000);
    return () => window.clearInterval(timer);
  }, [loadState]);

  async function markAllNotificationsRead() {
    await fetch('/api/notifications', { method: 'POST' });
    await loadState();
  }

  async function runAction(fn: () => Promise<void>) {
    setBusy(true);
    setFeedback(null);
    try {
      await fn();
      await loadState();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : t('Terjadi kesalahan', 'An error occurred'),
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    setBusy(true);
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/');
    router.refresh();
  }

  if (loading || !state || !state.currentUser) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas text-sm text-ink-secondary">
        {t('Memuat ruang kerja NusaExport...', 'Loading NusaExport workspace...')}
      </div>
    );
  }

  const user = state.currentUser;

  const navItems =
    user.role === 'admin'
      ? [
          {
            id: 'main',
            label: t('Verifikasi Akun', 'Account Verification'),
            icon: ShieldCheck,
            badge: state.users.filter((u) => u.role !== 'admin' && u.verificationStatus === 'NEW').length,
          },
          { id: 'listings', label: t('Kurasi Katalog', 'Catalog Curation'), icon: Store },
          { id: 'orders', label: t('Monitoring & Sengketa', 'Orders & Disputes'), icon: ClipboardList },
          {
            id: 'admins',
            label: t('Kelola Admin', 'Manage Admins'),
            icon: Users,
            badge: state.users.filter((u) => u.role === 'admin').length,
          },
        ]
      : user.role === 'exporter'
      ? [
          { id: 'main', label: t('Agen & Purchase Order', 'AI Agent & POs'), icon: Truck },
          {
            id: 'suppliers',
            label: t('Jaringan Petani / Koperasi', 'Producer Network'),
            icon: Users,
            badge: state.partnerships.filter(
              (p) => p.type === 'SUPPLIER_TO_EXPORTER' && p.targetId === user.id && p.status === 'PENDING'
            ).length,
          },
          { id: 'traceability', label: t('Rantai Keterlacakan', 'Traceability'), icon: GitBranch },
          {
            id: 'chat',
            label: t('Chat (Auto Translate)', 'Chat (Auto-Translate)'),
            icon: MessageSquare,
            badge: state.unreadChatCount || 0,
          },
          { id: 'profile', label: t('Profil & Rekening', 'Profile & Bank'), icon: Settings2 },
        ]
      : user.role === 'supplier' || user.role === 'farmer'
      ? [
          {
            id: 'main',
            label: t('Pesanan Masuk', 'Incoming Orders'),
            icon: ClipboardList,
            badge: state.purchaseOrders.filter(
              (po) =>
                po.status === 'AWAITING_SUPPLIERS' &&
                po.allocations.some((a) => a.supplierId === user.id && !a.approvedAt && !a.rejectedAt)
            ).length,
          },
          { id: 'products', label: t('Produk & Stok', 'Products & Stock'), icon: Factory },
          { id: 'analytics', label: t('Laporan Penjualan', 'Sales Report'), icon: BarChart3 },
          { id: 'harvest', label: t('Catatan Panen', 'Harvest Notes'), icon: Sprout },
          { id: 'vouchers', label: t('Voucher Diskon', 'Promo Vouchers'), icon: TicketPercent },
          {
            id: 'chat',
            label: t('Chat & NusaAI', 'Chat & NusaAI'),
            icon: MessageSquare,
            badge: state.unreadChatCount || 0,
          },
          { id: 'contracts', label: t('Langganan Pasokan', 'Supply Plans'), icon: Handshake },
          { id: 'profile', label: t('Profil Toko & NusaAI', 'Store & NusaAI'), icon: Settings2 },
        ]
      : [
          { id: 'main', label: t('Pesanan Saya', 'My Orders'), icon: ShoppingBag },
          {
            id: 'chat',
            label: t('Chat & NusaAI', 'Chat & NusaAI'),
            icon: MessageSquare,
            badge: state.unreadChatCount || 0,
          },
          { id: 'contracts', label: t('Langganan Pasokan', 'Supply Plans'), icon: Handshake },
          { id: 'profile', label: t('Akun & Alamat', 'Account & Addresses'), icon: Settings2 },
        ];

  const notifications = state.notifications || [];
  const unreadNotifCount = notifications.filter((n) => !n.readAt).length;

  return (
    <div className="min-h-screen overflow-x-clip bg-canvas">
      {/* Top bar */}
      <header className="sticky top-0 z-20 border-b border-[#1c1009] bg-roast/95 text-[#ffffff] backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-6 py-3">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2.5">
              <CoffeeBeanLogo className="h-8 w-8 shrink-0" />
              <span className="text-base font-semibold tracking-tight text-[#ffffff]">NusaExport</span>
            </Link>
            <span className="rounded bg-[#3a2214] px-2 py-0.5 text-xs font-medium text-crema">
              {roleLabel(user.role, lang)}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="hidden md:block">
                <HeaderDropdown
                  label={t('Navigasi', 'Menu')}
                  items={[
                    { href: '/', title: t('Beranda', 'Home'), desc: t('Kembali ke halaman utama NusaExport', 'Back to NusaExport homepage') },
                    { href: '/marketplace', title: t('Katalog Kopi', 'Coffee Catalog'), desc: t('Jelajahi kopi & cek ongkir global', 'Browse coffee & global shipping quotes') },
                  ]}
                />
            </div>

            <Link
              href="/marketplace"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#d99a4e]/45 bg-[#3a2214] px-3 py-1.5 text-xs font-medium text-crema transition-colors hover:border-caramel"
            >
              <Store className="h-3.5 w-3.5 text-caramel" />
              {t('Katalog Marketplace', 'Marketplace')}
            </Link>

            <LanguageToggle compact />

            {/* Live Notification Bell Dropdown (Shopee / Tokopedia style) */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label={t('Notifikasi', 'Notifications')}
                className="relative inline-flex items-center justify-center rounded-lg border border-[#d99a4e]/45 bg-[#3a2214] p-2 text-crema hover:border-caramel"
              >
                <Bell className="h-4 w-4" />
                {unreadNotifCount > 0 && (
                  <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#b93222] px-1 font-mono text-[10px] font-bold text-white">
                    {unreadNotifCount > 9 ? '9+' : unreadNotifCount}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-xl border border-border bg-surface p-3 text-ink shadow-2xl z-40">
                  <div className="flex items-center justify-between border-b border-border pb-2">
                    <p className="text-xs font-bold text-ink">
                      {t('Notifikasi Terbaru', 'Recent Notifications')} ({unreadNotifCount})
                    </p>
                    {unreadNotifCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="text-[11px] font-semibold text-accent hover:underline"
                      >
                        {t('Tandai dibaca', 'Mark all read')}
                      </button>
                    )}
                  </div>
                  <div className="mt-2 max-h-72 space-y-1.5 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="py-6 text-center text-xs text-ink-muted">
                        {t('Belum ada notifikasi baru.', 'No notifications yet.')}
                      </p>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            setNotifOpen(false);
                            if (n.href?.includes('tab=chat')) {
                              const qs = n.href.includes('?') ? new URLSearchParams(n.href.split('?')[1]) : null;
                              const pid = qs?.get('partnerId') || undefined;
                              if (pid) setChatCtx((prev) => ({ ...prev, partnerId: pid }));
                              setTab('chat');
                            } else if (n.href?.includes('tab=contracts')) setTab('contracts');
                            else if (n.href?.startsWith('/product/')) router.push(n.href);
                            else setTab('main');
                          }}
                          className={`block w-full rounded-lg border p-2.5 text-left text-xs transition hover:border-caramel ${
                            n.readAt ? 'border-border bg-canvas' : 'border-caramel/50 bg-[#fdf6e7]'
                          }`}
                        >
                          <p className="font-semibold text-ink">{n.title}</p>
                          <p className="mt-0.5 text-[11px] text-ink-secondary line-clamp-2">{n.body}</p>
                          <p className="mt-1 font-mono text-[10px] text-ink-muted">
                            {new Date(n.createdAt).toLocaleString(lang === 'en' ? 'en-US' : 'id-ID')}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="hidden items-center gap-2 rounded-lg border border-[#d99a4e]/35 bg-[#2f1b0f] px-2.5 py-1.5 text-xs text-[#f0c674] md:flex">
              <span className="font-mono tabular-nums">USD/IDR {state.fx.rate.toLocaleString('id-ID')}</span>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#d99a4e]/45 bg-[#3a2214] px-3 py-1.5 text-xs font-medium text-[#e3f7eb] hover:border-caramel"
            >
              <LogOut className="h-3.5 w-3.5" />
              {t('Keluar', 'Sign Out')}
            </button>
          </div>
        </div>
      </header>
      <div className="batik-band" aria-hidden="true" />

      <div className="motif-batik-kawung mx-auto grid max-w-[1440px] grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12">
        {/* Sidebar */}
        <aside className="min-w-0 space-y-4 lg:col-span-3 xl:col-span-2">
          <div className="rounded-xl border border-border bg-surface p-4">
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm font-semibold text-ink">{user.name}</p>
            </div>
            <p className="mt-0.5 text-xs text-ink-secondary">{user.organization}</p>
            <p className="mt-1 font-mono text-[11px] text-ink-muted">@{user.username}</p>
            <div className="mt-2.5 flex flex-col gap-2">
              <StatusBadge status={user.verificationStatus} />
              {user.role !== 'admin' && (
                <PdfGuideButton
                  role={user.role === 'supplier' || user.role === 'farmer' ? 'seller' : 'buyer'}
                />
              )}
            </div>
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
        <main className="min-w-0 lg:col-span-9 xl:col-span-10">
          {state.storageMode === 'local' && (
            <div className="mb-4 rounded-xl border border-[#e6d5b8] bg-[#f7efe0] px-4 py-2.5 text-xs text-[#5c3318]">
              <strong>{t('Mode penyimpanan sementara:', 'Temporary storage mode:')}</strong>{' '}
              {t(
                'Variabel lingkungan database Supabase belum terhubung di server ini. Pada deployment serverless, akun baru dapat hilang saat instance restart hingga Supabase dihubungkan.',
                'Supabase database environment variables are not connected on this server. On serverless deployments, new accounts may reset on instance restart until Supabase is connected.'
              )}
            </div>
          )}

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

          {tab === 'profile' && user.role !== 'admin' ? (
            <div key="profile" className="animate-fade-rise">
            <ProfileSettingsPanel
              user={user}
              busy={busy}
              onAction={runAction}
              onRefresh={loadState}
              onFeedback={(type, text) => setFeedback({ type, text })}
            />
            </div>
          ) : tab === 'vouchers' ? (
            <div key="vouchers" className="animate-fade-rise">
              <VoucherManagerPanel onFeedback={(type, text) => setFeedback({ type, text })} />
            </div>
          ) : tab === 'chat' ? (
            <div key="chat" className="animate-fade-rise">
              <ChatTranslatePanel
                state={state}
                initialPartnerId={chatCtx.partnerId}
                initialBatchId={chatCtx.batchId}
                initialDraft={chatCtx.draft}
                onFeedback={(type, text) => setFeedback({ type, text })}
              />
            </div>
          ) : tab === 'contracts' ? (
            <div key="contracts" className="animate-fade-rise">
              <SupplyContractsPanel
                state={state}
                onChanged={loadState}
                onFeedback={(type, text) => setFeedback({ type, text })}
              />
            </div>
          ) : (
            <div key={tab} className="animate-fade-rise">
              {user.role === 'admin' && (
                <AdminWorkspace
                  state={state}
                  tab={tab}
                  busy={busy}
                  onAction={runAction}
                  onFeedback={(type, text) => setFeedback({ type, text })}
                />
              )}

              {user.role === 'exporter' && (
                <ExporterWorkspace
                  user={user}
                  state={state}
                  tab={tab}
                  busy={busy}
                  onAction={runAction}
                  onFeedback={(type, text) => setFeedback({ type, text })}
                />
              )}

              {(user.role === 'supplier' || user.role === 'farmer') && tab !== 'harvest' && (
                <SupplierWorkspace
                  user={user}
                  state={state}
                  tab={tab}
                  busy={busy}
                  onAction={runAction}
                  onFeedback={(type, text) => setFeedback({ type, text })}
                />
              )}

              {(user.role === 'supplier' || user.role === 'farmer') && tab === 'harvest' && (
                <FarmerWorkspace
                  user={user}
                  state={state}
                  busy={busy}
                  onAction={runAction}
                  onFeedback={(type, text) => setFeedback({ type, text })}
                />
              )}

              {user.role === 'buyer' && (
                <BuyerWorkspace
                  user={user}
                  state={state}
                  busy={busy}
                  onAction={runAction}
                  onOpenAddresses={() => setTab('profile')}
                  onFeedback={(type, text) => setFeedback({ type, text })}
                />
              )}
            </div>
          )}
        </main>
      </div>
      <BackToTopButton />
    </div>
  );
}
