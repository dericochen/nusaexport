'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Archive, BarChart3, Check, CheckCircle2, Download, ExternalLink, ImagePlus, MessageSquare, Pencil, Printer, Send, Ship, Star, Trash2, UserPlus, X } from 'lucide-react';
import { getProductStarRating } from '@/lib/ai-labels';
import type { ProcessMethod, ProcessedBatch, PublicUser } from '@/lib/types';
import { useLang } from './LanguageProvider';
import OrderTimeline from './OrderTimeline';
import { SellerPaymentActionPanel } from './TradeExtrasPanels';
import { AppState, StatusBadge, formatIdr, formatKg, formatUsd } from './ui';

const PRESET_IMAGES = [
  { label: 'Mill / Green Bean', url: '/images/slide-mill.jpg' },
  { label: 'Kebun Petik Merah', url: '/images/slide-harvest.jpg' },
  { label: 'Ekspor / Karung', url: '/images/slide-export.jpg' },
];

interface Props {
  user: PublicUser;
  state: AppState;
  tab: string;
  busy: boolean;
  onAction: (fn: () => Promise<void>) => Promise<void>;
  onFeedback: (type: 'ok' | 'err', text: string) => void;
}

export default function SupplierWorkspace({ user, state, tab, busy, onAction, onFeedback }: Props) {
  const { lang, t } = useLang();
  const [shipmentFilter, setShipmentFilter] = useState<'ALL' | 'PAY' | 'TO_SHIP' | 'IN_TRANSIT' | 'DONE'>('ALL');
  const farmerPartnerships = state.partnerships.filter(
    (p) => p.type === 'FARMER_TO_SUPPLIER' && p.targetId === user.id
  );
  const approvedFarmerIds = new Set(
    farmerPartnerships.filter((p) => p.status === 'APPROVED').map((p) => p.applicantId)
  );
  const pendingFarmerApps = farmerPartnerships.filter((p) => p.status === 'PENDING');

  const partnerAvailableLots = state.harvestLots.filter(
    (l) => l.status === 'AVAILABLE' && (l.farmerId === user.id || approvedFarmerIds.has(l.farmerId))
  );
  const myBatches = state.processedBatches.filter((b) => b.supplierId === user.id);

  // POs where this supplier has an allocation
  const myOrders = state.purchaseOrders.filter((po) =>
    po.allocations.some((a) => a.supplierId === user.id)
  );
  const pendingGate2 = myOrders.filter(
    (po) =>
      po.status === 'AWAITING_SUPPLIERS' &&
      po.allocations.some((a) => a.supplierId === user.id && !a.approvedAt && !a.rejectedAt)
  );

  const exporterPartnerships = state.partnerships.filter(
    (p) => p.type === 'SUPPLIER_TO_EXPORTER' && p.applicantId === user.id
  );
  const exporters = state.users.filter((u) => u.role === 'exporter');
  const unpartneredFarmers = state.users.filter(
    (u) =>
      u.role === 'farmer' &&
      !farmerPartnerships.some((p) => p.applicantId === u.id && p.status !== 'REJECTED')
  );

  const [selectedLotIds, setSelectedLotIds] = useState<string[]>([]);
  const [editingBatchId, setEditingBatchId] = useState<string | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [trackingDrafts, setTrackingDrafts] = useState<
    Record<string, { trackingNumber: string; vesselName: string; containerNumber: string }>
  >({});
  const [batchForm, setBatchForm] = useState({
    processMethod: 'Washed' as ProcessMethod,
    cuppingScore: '85.8',
    unitPriceUsd: '8.75',
    availableKg: '500',
    samplePriceUsd: '18',
    minOrderKg: '25',
    tier1MinKg: '100',
    tier1Pct: '6',
    tier2MinKg: '500',
    tier2Pct: '12',
    tastingNotes: '',
    screenSize: 'Screen 16-18',
    defectGrade: 'Grade 1',
    certificateName: '',
    imageUrl: '/images/slide-mill.jpg',
  });

  const activeShipments = myOrders.filter((po) =>
    ['APPROVED_READY', 'EXPORTED'].includes(po.status)
  );
  const filteredShipments = activeShipments.filter((po) => {
    if (shipmentFilter === 'ALL') return true;
    if (shipmentFilter === 'PAY') return po.paymentStatus === 'WAITING_SELLER_CHECK' || po.paymentStatus === 'UNPAID';
    if (shipmentFilter === 'TO_SHIP') return po.shipmentStage === 'PENDING' || po.shipmentStage === 'PREPARING' || po.shipmentStage === 'CUSTOMS_CLEARANCE';
    if (shipmentFilter === 'IN_TRANSIT') return po.shipmentStage === 'IN_TRANSIT';
    return po.shipmentStage === 'DELIVERED';
  });

  const [applyExporterId, setApplyExporterId] = useState(exporters[0]?.id || '');
  const [exporterPitch, setExporterPitch] = useState(
    'Mengajukan kemitraan suplai batch green bean siap ekspor dengan ketertelusuran petani lengkap.'
  );
  const [exporterRate, setExporterRate] = useState('USD 8.65/kg FOB');

  function toggleLot(id: string) {
    setSelectedLotIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function handleDecideFarmer(id: string, decision: 'approve' | 'reject') {
    await onAction(async () => {
      const res = await fetch(`/api/partnerships/${id}/decide`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memproses pengajuan petani');
      onFeedback('ok', decision === 'approve' ? 'Petani disetujui masuk ke jaringan pasokan Anda.' : 'Pengajuan petani ditolak.');
    });
  }

  async function handleSelectFarmer(farmerId: string) {
    await onAction(async () => {
      const res = await fetch('/api/partnerships', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          counterpartyId: farmerId,
          pitch: `Dipilih langsung sebagai petani mitra oleh ${user.organization}.`,
          proposedRate: 'Sesuai harga kebun lot',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memilih petani');
      onFeedback('ok', 'Petani ditambahkan ke jaringan mitra Anda.');
    });
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/') || file.size > 6_000_000) {
      onFeedback('err', 'Pilih file gambar (JPG/PNG/WebP) maksimal 6 MB.');
      return;
    }
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('Gagal membaca gambar'));
        reader.onload = () => {
          const img = new Image();
          img.onerror = () => reject(new Error('Format gambar tidak didukung'));
          img.onload = () => {
            // Auto center-crop & normalize to fixed 16:9 (960x540) so product cards never clip/stretch
            const targetW = 960;
            const targetH = 540;
            const targetRatio = targetW / targetH;
            const srcRatio = img.width / img.height;
            let sx = 0;
            let sy = 0;
            let sw = img.width;
            let sh = img.height;
            if (srcRatio > targetRatio) {
              sw = img.height * targetRatio;
              sx = (img.width - sw) / 2;
            } else {
              sh = img.width / targetRatio;
              sy = (img.height - sh) / 2;
            }
            const canvas = document.createElement('canvas');
            canvas.width = targetW;
            canvas.height = targetH;
            const ctx = canvas.getContext('2d');
            if (!ctx) return reject(new Error('Canvas tidak tersedia'));
            ctx.fillStyle = '#2e1a10';
            ctx.fillRect(0, 0, targetW, targetH);
            ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);
            resolve(canvas.toDataURL('image/jpeg', 0.84));
          };
          img.src = String(reader.result);
        };
        reader.readAsDataURL(file);
      });
      setBatchForm((prev) => ({ ...prev, imageUrl: dataUrl }));
      onFeedback('ok', 'Foto berhasil dipotong otomatis ke rasio seragam 16:9 (960×540).');
    } catch (err) {
      onFeedback('err', err instanceof Error ? err.message : 'Gagal memproses foto.');
    }
  }

  function startEditBatch(b: ProcessedBatch) {
    setEditingBatchId(b.id);
    setBatchForm((prev) => ({
      ...prev,
      processMethod: b.processMethod,
      cuppingScore: String(b.cuppingScore),
      unitPriceUsd: String(b.unitPriceUsd),
      availableKg: String(b.availableKg),
      samplePriceUsd: String(b.samplePriceUsd ?? Math.max(12, Math.round(b.unitPriceUsd * 2.2))),
      minOrderKg: String(b.minOrderKg),
      tastingNotes: b.tastingNotes || '',
      screenSize: b.screenSize || '',
      defectGrade: b.defectGrade || '',
      certificateName: b.certificateName || '',
      imageUrl: b.imageUrl || '/images/slide-mill.jpg',
    }));
  }

  async function handleToggleArchive(b: ProcessedBatch) {
    await onAction(async () => {
      const res = await fetch(`/api/batch/${b.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ archived: !b.archived }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memperbarui status arsip');
      onFeedback(
        'ok',
        data.batch.archived
          ? t(`Produk ${b.code} diarsipkan (disembunyikan dari katalog).`, `Listing ${b.code} archived (hidden from catalog).`)
          : t(`Produk ${b.code} diaktifkan kembali di katalog.`, `Listing ${b.code} restored to live catalog.`)
      );
    });
  }

  async function handleReplyReview(orderId: string, reviewId: string) {
    const reply = (replyDrafts[reviewId] || '').trim();
    if (reply.length < 3) {
      onFeedback('err', t('Tuliskan balasan minimal 3 karakter.', 'Reply must be at least 3 characters.'));
      return;
    }
    await onAction(async () => {
      const res = await fetch(`/api/orders/${orderId}/review`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reviewId, sellerReply: reply }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Gagal mengirim balasan');
      setReplyDrafts((prev) => ({ ...prev, [reviewId]: '' }));
      onFeedback('ok', t('Balasan ulasan berhasil dipublikasikan di halaman produk.', 'Seller reply published on product page.'));
    });
  }

  function handleExportSalesCsv() {
    const headers = ['PO Number', 'Date', 'Buyer', 'Destination', 'Variety', 'Kg', 'Total USD', 'Total IDR', 'Status', 'Payment', 'Shipment'];
    const rows = myOrders.map((o) => [
      o.poNumber,
      o.createdAt.slice(0, 10),
      `"${(o.buyerName || '').replace(/"/g, '""')}"`,
      `"${o.destinationCountry}"`,
      o.variety,
      o.allocatedKg,
      o.totalUsd.toFixed(2),
      Math.round(o.totalIdr),
      o.status,
      o.paymentStatus || 'UNPAID',
      o.shipmentStage,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nusaexport-sales-${user.username}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handlePrintShippingLabel(po: (typeof myOrders)[number]) {
    const addr = po.shippingAddress;
    const html = `<!doctype html><html><head><title>Shipping Label ${po.poNumber}</title><style>body{font-family:Arial,sans-serif;padding:24px;color:#111} .box{border:2px solid #111;padding:18px;max-width:520px;margin:auto} h1{margin:0 0 6px;font-size:18px} .mono{font-family:monospace;font-weight:bold} hr{border:none;border-top:1px dashed #666;margin:12px 0}</style></head><body><div class="box"><h1>NUSAEXPORT SHIPPING LABEL</h1><div class="mono">${po.poNumber} · HS ${po.hsCode}</div><hr/><strong>PENGIRIM / SHIPPER:</strong><br/>${user.organization || user.name}<br/>${user.region}<hr/><strong>PENERIMA / CONSIGNEE:</strong><br/>${addr ? `${addr.recipientName} (${addr.phone})<br/>${addr.streetAddress}${addr.addressDetail ? ` (${addr.addressDetail})` : ''}<br/>${addr.district ? `${addr.district}, ` : ''}${addr.city}${addr.province ? `, ${addr.province}` : ''} ${addr.postalCode}<br/><strong>${addr.country || po.destinationCountry}</strong>` : po.destinationCountry}<hr/><strong>MUATAN / CARGO:</strong><br/>${po.variety} — ${po.allocatedKg} kg (${po.incoterms})<br/>Rute: ${po.logisticsBreakdown ? `${po.logisticsBreakdown.originPort} → ${po.logisticsBreakdown.destinationPort} (${po.logisticsBreakdown.carrierLabel})` : po.destinationCountry}<br/>Resi/AWB: <span class="mono">${po.shipmentMeta?.trackingNumber || 'BELUM DIISI'}</span>${po.buyerNote ? `<hr/><strong>CATATAN BUYER:</strong> ${po.buyerNote}` : ''}</div><script>window.onload=()=>window.print();</script></body></html>`;
    const w = window.open('', '_blank', 'width=640,height=760');
    if (w) {
      w.document.write(html);
      w.document.close();
    }
  }

  async function handleCreateBatch(e: React.FormEvent) {
    e.preventDefault();
    await onAction(async () => {
      const isEdit = Boolean(editingBatchId);
      const res = await fetch(isEdit ? `/api/batch/${editingBatchId}` : '/api/batch', {
        method: isEdit ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          processMethod: batchForm.processMethod,
          cuppingScore: Number(batchForm.cuppingScore),
          unitPriceUsd: Number(batchForm.unitPriceUsd),
          ...(isEdit ? { availableKg: Number(batchForm.availableKg) } : {}),
          samplePriceUsd: Number(batchForm.samplePriceUsd),
          minOrderKg: Number(batchForm.minOrderKg),
          tier1MinKg: Number(batchForm.tier1MinKg),
          tier1Pct: Number(batchForm.tier1Pct),
          tier2MinKg: Number(batchForm.tier2MinKg),
          tier2Pct: Number(batchForm.tier2Pct),
          tastingNotes: batchForm.tastingNotes,
          screenSize: batchForm.screenSize,
          defectGrade: batchForm.defectGrade,
          certificateName: batchForm.certificateName,
          imageUrl: batchForm.imageUrl,
          ...(isEdit ? {} : { harvestLotIds: selectedLotIds }),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan batch');
      setSelectedLotIds([]);
      setEditingBatchId(null);
      onFeedback(
        'ok',
        isEdit
          ? `Batch ${data.batch.code} berhasil diperbarui.`
          : `Batch ${data.batch.code} (${formatKg(data.batch.readyKg)}) siap ditawarkan di katalog & pengekspor.`
      );
    });
  }

  async function handleDeleteBatch(b: ProcessedBatch) {
    if (!window.confirm(`Hapus batch ${b.code}? Lot panen terkait akan kembali Tersedia.`)) return;
    await onAction(async () => {
      const res = await fetch(`/api/batch/${b.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menghapus batch');
      onFeedback('ok', `Batch ${b.code} dihapus.`);
      if (editingBatchId === b.id) setEditingBatchId(null);
    });
  }

  async function handleSaveTracking(orderId: string) {
    const draft = trackingDrafts[orderId];
    if (!draft) return;
    await onAction(async () => {
      const res = await fetch(`/api/orders/${orderId}/track`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'update_tracking', shipmentMeta: draft }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan data pelacakan');
      onFeedback('ok', data.order.note);
    });
  }

  async function handleGate2(orderId: string, decision: 'approve' | 'reject') {
    await onAction(async () => {
      const res = await fetch(`/api/orders/${orderId}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memproses Gate 2');
      onFeedback('ok', data.order.note);
    });
  }

  async function handleAdvanceShipment(orderId: string) {
    await onAction(async () => {
      const res = await fetch(`/api/orders/${orderId}/track`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'advance_shipment' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memperbarui status pengiriman');
      onFeedback('ok', data.order.note);
    });
  }

  async function handleApplyExporter(e: React.FormEvent) {
    e.preventDefault();
    await onAction(async () => {
      const res = await fetch('/api/partnerships', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          counterpartyId: applyExporterId,
          pitch: exporterPitch,
          proposedRate: exporterRate,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengajukan diri ke pengekspor');
      onFeedback('ok', 'Pengajuan kemitraan terkirim ke Pengekspor.');
    });
  }

  if (tab === 'analytics') {
    const validOrders = myOrders.filter((o) => o.status !== 'CANCELLED' && o.status !== 'REJECTED');
    const totalGmvUsd = validOrders.reduce((s, o) => s + o.totalUsd, 0);
    const totalGmvIdr = validOrders.reduce((s, o) => s + o.totalIdr, 0);
    const totalKgSold = validOrders.reduce((s, o) => s + o.allocatedKg, 0);
    const completedOrders = validOrders.filter((o) => o.shipmentStage === 'DELIVERED').length;
    const myReviews = (state.reviews || []).filter((r) => r.sellerId === user.id);
    const avgStar =
      myReviews.length > 0
        ? (myReviews.reduce((s, r) => s + r.rating, 0) / myReviews.length).toFixed(1)
        : '—';

    const byProduct = myBatches.map((b) => {
      const kg = validOrders
        .flatMap((o) => o.allocations)
        .filter((a) => a.batchId === b.id)
        .reduce((s, a) => s + a.allocatedKg, 0);
      const rev = validOrders
        .flatMap((o) => o.allocations)
        .filter((a) => a.batchId === b.id)
        .reduce((s, a) => s + a.allocatedKg * a.unitPriceUsd, 0);
      return { code: b.code, label: `${b.variety} ${b.region}`, kg, rev };
    }).sort((a, b) => b.rev - a.rev);
    const maxRev = Math.max(1, ...byProduct.map((x) => x.rev));

    return (
      <div className="space-y-6">
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-roast p-5 text-[#fffdf8]">
          <div>
            <p className="flex items-center gap-1.5 font-mono text-xs text-caramel">
              <BarChart3 className="h-4 w-4" /> {t('Analitik Performa Toko', 'Seller Performance Analytics')}
            </p>
            <h1 className="mt-1 text-lg font-bold">{user.organization || user.name}</h1>
          </div>
          <button
            type="button"
            onClick={handleExportSalesCsv}
            className="inline-flex items-center gap-1.5 rounded-lg bg-caramel px-4 py-2 text-xs font-bold text-roast hover:bg-crema"
          >
            <Download className="h-3.5 w-3.5" /> {t('Unduh Laporan Penjualan (CSV)', 'Export Sales Report (CSV)')}
          </button>
        </section>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-xl border border-border bg-surface p-4">
            <p className="text-[11px] text-ink-muted">{t('Total Penjualan', 'Total Sales')}</p>
            <p className="mt-1 font-mono text-xl font-extrabold text-ink">{formatIdr(totalGmvIdr)}</p>
            <p className="font-mono text-[11px] text-ink-secondary">{formatUsd(totalGmvUsd)}</p>
          </div>
          <div className="rounded-xl border border-border bg-surface p-4">
            <p className="text-[11px] text-ink-muted">{t('Total Volume Terjual', 'Total Coffee Sold')}</p>
            <p className="mt-1 font-mono text-xl font-extrabold text-accent">{formatKg(totalKgSold)}</p>
            <p className="text-[11px] text-ink-secondary">{validOrders.length} {t('pesanan aktif/selesai', 'active/completed POs')}</p>
          </div>
          <div className="rounded-xl border border-border bg-surface p-4">
            <p className="text-[11px] text-ink-muted">{t('Pesanan Tuntas', 'Completed Orders')}</p>
            <p className="mt-1 font-mono text-xl font-extrabold text-ink">{completedOrders}</p>
            <p className="text-[11px] text-ink-secondary">{myBatches.filter((b) => !b.archived).length} {t('produk tayang', 'live listings')}</p>
          </div>
          <div className="rounded-xl border border-border bg-surface p-4">
            <p className="text-[11px] text-ink-muted">{t('Rating Toko', 'Store Rating')}</p>
            <p className="mt-1 flex items-center gap-1 font-mono text-xl font-extrabold text-[#8a5512]">
              <Star className="h-4 w-4 fill-caramel text-caramel" /> {avgStar}
            </p>
            <p className="text-[11px] text-ink-secondary">{myReviews.length} {t('ulasan pembeli', 'buyer reviews')}</p>
          </div>
        </div>

        {/* Revenue per Listing Bar Chart */}
        <section className="rounded-xl border border-border bg-surface p-6">
          <h2 className="text-base font-semibold text-ink">{t('Pendapatan per Produk Kopi', 'Revenue by Coffee Listing')}</h2>
          <div className="mt-4 space-y-3">
            {byProduct.slice(0, 8).map((item) => (
              <div key={item.code} className="space-y-1 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-medium text-ink">{item.label}</span>
                  <span className="shrink-0 font-mono text-ink-secondary">
                    {formatKg(item.kg)} · <strong>{formatUsd(item.rev)}</strong>
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-canvas">
                  <div
                    className="h-full rounded-full bg-accent transition-all"
                    style={{ width: `${Math.max(item.rev > 0 ? 6 : 0, Math.round((item.rev / maxRev) * 100))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Shopee-style Seller Review Management & Reply Panel */}
        <section className="rounded-xl border border-border bg-surface p-6">
          <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
            <MessageSquare className="h-4 w-4 text-accent" />
            {t(`Ulasan Pembeli & Balas Ulasan (${myReviews.length})`, `Buyer Reviews & Seller Replies (${myReviews.length})`)}
          </h2>
          {myReviews.length === 0 ? (
            <p className="mt-3 rounded-lg bg-canvas p-4 text-xs text-ink-secondary">
              {t('Belum ada ulasan dari pembeli.', 'No buyer reviews yet.')}
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {myReviews.map((r) => (
                <div key={r.id} className="rounded-xl border border-border bg-canvas p-4 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold text-ink">
                      {r.buyerName} · <span className="text-caramel">{'★'.repeat(r.rating)}</span>
                    </p>
                    <Link href={`/product/${r.batchId}`} className="font-mono text-[11px] text-accent hover:underline">
                      {t('Lihat Produk →', 'View Product →')}
                    </Link>
                  </div>
                  <p className="mt-1.5 text-ink-secondary">{r.comment}</p>
                  {r.sellerReply ? (
                    <div className="mt-2.5 rounded-lg border-l-2 border-accent bg-surface px-3 py-2">
                      <p className="text-[11px] font-bold text-accent">{t('Balasan Anda:', 'Your Reply:')}</p>
                      <p className="mt-0.5 text-ink-secondary">{r.sellerReply}</p>
                    </div>
                  ) : (
                    <div className="mt-2.5 flex gap-2">
                      <input
                        value={replyDrafts[r.id] || ''}
                        onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [r.id]: e.target.value }))}
                        placeholder={t('Tulis balasan profesional untuk pembeli...', 'Write a professional reply to this buyer...')}
                        className="flex-1 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleReplyReview(r.orderId, r.id)}
                        className="rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
                      >
                        {t('Balas', 'Reply')}
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    );
  }

  if (tab === 'farmers') {
    return (
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <section className="rounded-xl border border-border bg-surface p-6">
            <div className="flex items-center justify-between">
              <h1 className="text-base font-semibold text-ink">{t('Pengajuan masuk dari Petani', 'Incoming Farmer Applications')}</h1>
              <span className="font-mono text-xs text-ink-muted">{pendingFarmerApps.length} {t('menunggu', 'pending')}</span>
            </div>
            {pendingFarmerApps.length === 0 ? (
              <p className="mt-4 rounded-lg border border-dashed border-border bg-canvas p-5 text-center text-xs text-ink-secondary">
                {t('Tidak ada pengajuan petani baru saat ini.', 'No pending farmer applications right now.')}
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {pendingFarmerApps.map((p) => {
                  const farmer = state.users.find((u) => u.id === p.applicantId);
                  return (
                    <div key={p.id} className="rounded-lg border border-border bg-canvas p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-medium text-ink">{farmer?.name}</p>
                          <p className="text-xs text-ink-secondary">{farmer?.organization} · {farmer?.region}</p>
                        </div>
                        <span className="font-mono text-xs text-ink">{p.proposedRate}</span>
                      </div>
                      <p className="mt-2 text-xs text-ink-secondary">{p.pitch}</p>
                      <div className="mt-3 flex justify-end gap-2">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleDecideFarmer(p.id, 'reject')}
                          className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-3 py-1.5 text-xs text-ink-secondary hover:text-ink"
                        >
                          <X className="h-3.5 w-3.5" /> {t('Tolak', 'Reject')}
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleDecideFarmer(p.id, 'approve')}
                          className="inline-flex items-center gap-1 rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-accent-hover"
                        >
                          <Check className="h-3.5 w-3.5" /> {t('Terima jadi mitra', 'Approve Partner')}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="rounded-xl border border-border bg-surface p-6">
            <h2 className="text-base font-semibold text-ink">{t('Petani mitra aktif', 'Active Partner Farmers')} ({approvedFarmerIds.size})</h2>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {Array.from(approvedFarmerIds).map((fid) => {
                const f = state.users.find((u) => u.id === fid);
                const availKg = state.harvestLots
                  .filter((l) => l.farmerId === fid && l.status === 'AVAILABLE')
                  .reduce((s, l) => s + l.weightKg, 0);
                if (!f) return null;
                return (
                  <div key={fid} className="rounded-lg border border-border bg-canvas p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium text-ink">{f.name}</p>
                      <StatusBadge status="APPROVED" />
                    </div>
                    <p className="mt-0.5 text-xs text-ink-secondary">{f.organization}</p>
                    <p className="mt-1.5 font-mono text-xs text-ink-muted">
                      {t('Lot tersedia:', 'Available lots:')} {formatKg(availKg)}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        <div className="lg:col-span-5">
          <section className="rounded-xl border border-border bg-surface p-6">
            <h2 className="text-base font-semibold text-ink">{t('Pilih petani tambahan', 'Add Partner Farmers')}</h2>
            <p className="mt-1 text-xs text-ink-secondary">
              {t('Tambahkan beberapa petani langsung ke jaringan pasokan mill Anda.', 'Add registered farmers directly to your mill supply network.')}
            </p>
            <div className="mt-4 space-y-2.5">
              {unpartneredFarmers.length === 0 ? (
                <p className="rounded-lg bg-canvas p-4 text-xs text-ink-secondary">
                  {t('Seluruh petani terdaftar sudah terhubung dengan akun Anda.', 'All registered farmers are already connected to your account.')}
                </p>
              ) : (
                unpartneredFarmers.map((f) => (
                  <div key={f.id} className="flex items-center justify-between gap-3 rounded-lg border border-border bg-canvas p-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink">{f.name}</p>
                      <p className="truncate text-xs text-ink-secondary">{f.region}</p>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleSelectFarmer(f.id)}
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

  if (tab === 'exporters') {
    return (
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <section className="rounded-xl border border-border bg-surface p-6">
            <h1 className="text-base font-semibold text-ink">{t('Ajukan diri ke Pengekspor', 'Apply to Exporters')}</h1>
            <p className="mt-1 text-xs text-ink-secondary">
              {t(
                'Setelah disetujui Pengekspor, batch siap ekspor Anda otomatis masuk radar agen pengadaan mereka.',
                'Once approved by an Exporter, your export-ready batches automatically enter their AI procurement network.'
              )}
            </p>
            <form onSubmit={handleApplyExporter} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs text-ink-secondary">{t('Pengekspor tujuan', 'Target Exporter')}</label>
                <select
                  value={applyExporterId}
                  onChange={(e) => setApplyExporterId(e.target.value)}
                  className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm focus:border-accent focus:outline-none"
                >
                  {exporters.map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      {ex.organization} ({ex.region})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-ink-secondary">{t('Indikasi harga FOB', 'Indicative FOB price')}</label>
                <input
                  value={exporterRate}
                  onChange={(e) => setExporterRate(e.target.value)}
                  className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-sm focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-ink-secondary">{t('Profil kualitas & kapasitas', 'Quality & capacity profile')}</label>
                <textarea
                  rows={3}
                  value={exporterPitch}
                  onChange={(e) => setExporterPitch(e.target.value)}
                  className="w-full resize-none rounded-lg border border-border bg-canvas px-3 py-2 text-sm focus:border-accent focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" /> {t('Ajukan kemitraan', 'Submit Application')}
              </button>
            </form>
          </section>
        </div>

        <div className="lg:col-span-7">
          <section className="rounded-xl border border-border bg-surface p-6">
            <h2 className="text-base font-semibold text-ink">{t('Status kemitraan Pengekspor', 'Exporter Partnership Status')}</h2>
            <div className="mt-4 space-y-3">
              {exporterPartnerships.length === 0 ? (
                <p className="rounded-lg border border-dashed border-border bg-canvas p-5 text-center text-xs text-ink-secondary">
                  {t('Belum ada pengajuan ke Pengekspor.', 'No exporter applications sent yet.')}
                </p>
              ) : (
                exporterPartnerships.map((p) => {
                  const ex = state.users.find((u) => u.id === p.targetId);
                  return (
                    <div key={p.id} className="rounded-lg border border-border bg-canvas p-4">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-medium text-ink">{ex?.organization}</p>
                          <p className="text-xs text-ink-muted">{ex?.name} · {ex?.region}</p>
                        </div>
                        <StatusBadge status={p.status} />
                      </div>
                      <p className="mt-2 text-xs text-ink-secondary">{p.pitch}</p>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        </div>
      </div>
    );
  }

  if (tab === 'products') {
    const fxRate = state.fx.rate || 16250;
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-roast px-5 py-4 text-[#fffdf8]">
          <div>
            <p className="font-mono text-[11px] text-caramel">{t('Kelola Etalase Toko', 'Manage Store Catalog')}</p>
            <p className="text-base font-semibold">{user.organization || user.name}</p>
          </div>
          <Link
            href={`/seller/${user.id}`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-caramel px-3.5 py-2 text-xs font-semibold text-roast hover:bg-crema"
          >
            {t('Lihat Halaman Toko Saya', 'Preview My Storefront')} <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <section className="rounded-xl border border-border bg-surface p-6">
              <h2 className="text-base font-semibold text-ink">
                {t('Daftar Produk Kopi Anda', 'Your Active Coffee Listings')} ({myBatches.length})
              </h2>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-border text-ink-muted">
                      <th className="pb-2.5 font-medium">{t('Produk Kopi', 'Coffee Product')}</th>
                      <th className="pb-2.5 text-right font-medium">{t('Rating', 'Rating')}</th>
                      <th className="pb-2.5 text-right font-medium">{t('Stok', 'Stock')}</th>
                      <th className="pb-2.5 text-right font-medium">{t('Harga /kg', 'Price /kg')}</th>
                      <th className="pb-2.5 text-right font-medium">Status</th>
                      <th className="pb-2.5 text-right font-medium">{t('Aksi', 'Action')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {myBatches.map((b) => {
                      const starInfo = getProductStarRating(b, state.reviews);
                      return (
                        <tr key={b.id}>
                          <td className="py-3">
                            <p className="font-semibold text-ink">{b.variety} {b.region}</p>
                            <p className="text-[11px] text-ink-secondary">{b.processMethod} · Min. {b.minOrderKg} kg</p>
                          </td>
                          <td className="py-3 text-right font-mono tabular-nums">
                            <span className="inline-flex items-center gap-1 font-semibold text-ink">
                              <Star className="h-3 w-3 fill-caramel text-caramel" />
                              {starInfo.formatted}
                            </span>
                          </td>
                          <td className="py-3 text-right font-mono tabular-nums">{formatKg(b.availableKg)}</td>
                          <td className="py-3 text-right font-mono tabular-nums">
                            <p className="font-semibold text-ink">{formatIdr(b.unitPriceUsd * fxRate)}</p>
                            <p className="text-[10px] text-ink-muted">{formatUsd(b.unitPriceUsd)}</p>
                          </td>
                          <td className="py-3 text-right">
                            {b.archived ? (
                              <span className="rounded border border-border bg-surface-muted px-2 py-0.5 text-[10px] font-semibold text-ink-muted">
                                {t('Diarsipkan', 'Archived')}
                              </span>
                            ) : (
                              <StatusBadge status={b.status} />
                            )}
                          </td>
                          <td className="py-3 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                title={b.archived ? t('Aktifkan kembali', 'Unarchive') : t('Arsipkan sementara', 'Archive / Pause')}
                                disabled={busy}
                                onClick={() => handleToggleArchive(b)}
                                className="rounded p-1 text-ink-muted hover:bg-surface-muted hover:text-ink"
                              >
                                <Archive className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                aria-label={t('Ubah produk', 'Edit product')}
                                onClick={() => startEditBatch(b)}
                                className="rounded p-1 text-ink-muted hover:bg-surface-muted hover:text-ink"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                aria-label={t('Hapus produk', 'Delete product')}
                                disabled={busy}
                                onClick={() => handleDeleteBatch(b)}
                                className="rounded p-1 text-ink-muted hover:bg-[#f7ebe9] hover:text-[#8a2f22]"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          <div className="lg:col-span-5">
            <section className="rounded-xl border border-border bg-surface p-6">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-ink">
                  {editingBatchId
                    ? t('Ubah Detail Produk Kopi', 'Edit Coffee Listing')
                    : t('Tambah Produk Kopi ke Etalase', 'Publish New Coffee Product')}
                </h2>
                {editingBatchId && (
                  <button
                    type="button"
                    onClick={() => setEditingBatchId(null)}
                    className="text-xs text-ink-muted hover:text-ink"
                  >
                    {t('Batal ubah', 'Cancel edit')}
                  </button>
                )}
              </div>
              <p className="mt-1 text-xs text-ink-secondary">
                {editingBatchId
                  ? t('Perbarui harga, stok, harga sampel, catatan rasa, atau foto produk.', 'Update price, stock, sample rate, tasting notes, or cover photo.')
                  : t('Pilih stok hasil panen yang ingin Anda tampilkan di katalog marketplace.', 'Select recorded harvest stock to publish onto the coffee marketplace.')}
              </p>
              <form onSubmit={handleCreateBatch} className="mt-4 space-y-4">
                {!editingBatchId && (
                <div className="space-y-2">
                  {partnerAvailableLots.length === 0 ? (
                    <p className="rounded-lg bg-canvas p-3 text-xs text-ink-secondary">
                      {t(
                        'Belum ada catatan panen tersedia. Tambahkan dulu di menu Catatan Panen.',
                        'No harvest stock recorded yet. Add one first in Harvest Notes.'
                      )}
                    </p>
                  ) : (
                    partnerAvailableLots.map((lot) => {
                      const checked = selectedLotIds.includes(lot.id);
                      return (
                        <label
                          key={lot.id}
                          className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-xs ${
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
                              <p className="font-medium text-ink">{lot.variety} · {lot.region}</p>
                              <p className="text-ink-secondary">{lot.farmerName} · {formatIdr(lot.farmGateIdrPerKg)}/kg</p>
                            </div>
                          </div>
                          <span className="font-mono text-ink tabular-nums">{formatKg(lot.weightKg)}</span>
                        </label>
                      );
                    })
                  )}
                </div>
                )}

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="mb-1 block text-xs text-ink-secondary">{t('Proses Pengolahan', 'Process')}</label>
                    <select
                      value={batchForm.processMethod}
                      onChange={(e) => setBatchForm({ ...batchForm, processMethod: e.target.value as ProcessMethod })}
                      className="w-full rounded-lg border border-border bg-canvas px-2.5 py-2 text-xs focus:border-accent focus:outline-none"
                    >
                      <option value="Washed">Washed</option>
                      <option value="Wet-Hulled">Wet-Hulled</option>
                      <option value="Natural">Natural</option>
                      <option value="Honey">Honey</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-ink-secondary">{t('Harga Jual (USD/kg)', 'Price (USD/kg)')}</label>
                    <input
                      type="number"
                      step="0.05"
                      value={batchForm.unitPriceUsd}
                      onChange={(e) => setBatchForm({ ...batchForm, unitPriceUsd: e.target.value })}
                      className="w-full rounded-lg border border-border bg-canvas px-2.5 py-2 text-xs tabular-nums focus:border-accent focus:outline-none"
                    />
                    {Number(batchForm.unitPriceUsd) > 0 && (
                      <p className="mt-0.5 font-mono text-[10px] text-ink-muted">
                        ≈ {formatIdr(Number(batchForm.unitPriceUsd) * fxRate)}/kg
                      </p>
                    )}
                  </div>
                  {editingBatchId && (
                    <div className="col-span-2">
                      <label className="mb-1 block text-xs text-ink-secondary">
                        {t('Stok Tersedia (kg)', 'Available Stock (kg)')}
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={100000}
                        value={batchForm.availableKg}
                        onChange={(e) => setBatchForm({ ...batchForm, availableKg: e.target.value })}
                        className="w-full rounded-lg border border-border bg-canvas px-2.5 py-2 text-xs tabular-nums focus:border-accent focus:outline-none"
                      />
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2.5 rounded-lg border border-border bg-canvas p-3">
                  <div>
                    <label className="mb-1 block text-[11px] text-ink-secondary">{t('Min. Beli (kg)', 'Min. Order')}</label>
                    <input
                      type="number"
                      min={10}
                      value={batchForm.minOrderKg}
                      onChange={(e) => setBatchForm({ ...batchForm, minOrderKg: e.target.value })}
                      className="w-full rounded-md border border-border bg-surface px-2 py-1.5 text-xs tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-ink-secondary">{t('Grosir 1 (%)', 'Bulk 1 (%)')} ≥{batchForm.tier1MinKg}kg</label>
                    <input
                      type="number"
                      min={0}
                      max={30}
                      value={batchForm.tier1Pct}
                      onChange={(e) => setBatchForm({ ...batchForm, tier1Pct: e.target.value })}
                      className="w-full rounded-md border border-border bg-surface px-2 py-1.5 text-xs tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-ink-secondary">{t('Grosir 2 (%)', 'Bulk 2 (%)')} ≥{batchForm.tier2MinKg}kg</label>
                    <input
                      type="number"
                      min={0}
                      max={35}
                      value={batchForm.tier2Pct}
                      onChange={(e) => setBatchForm({ ...batchForm, tier2Pct: e.target.value })}
                      className="w-full rounded-md border border-border bg-surface px-2 py-1.5 text-xs tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="mb-1 block text-[11px] text-ink-secondary">{t('Harga Sampel 1 kg (USD)', '1 kg Sample Price (USD)')}</label>
                    <input
                      type="number"
                      min={5}
                      value={batchForm.samplePriceUsd}
                      onChange={(e) => setBatchForm({ ...batchForm, samplePriceUsd: e.target.value })}
                      className="w-full rounded-lg border border-border bg-canvas px-2.5 py-1.5 text-xs tabular-nums focus:border-caramel focus:outline-none"
                    />
                    {Number(batchForm.samplePriceUsd) > 0 && (
                      <p className="mt-0.5 font-mono text-[10px] text-ink-muted">
                        ≈ {formatIdr(Number(batchForm.samplePriceUsd) * fxRate)}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-ink-secondary">{t('Ukuran Biji / Mutu', 'Bean Size / Grade')}</label>
                    <input
                      value={batchForm.screenSize}
                      onChange={(e) => setBatchForm({ ...batchForm, screenSize: e.target.value })}
                      placeholder="Grade 1 / Biji Besar"
                      className="w-full rounded-lg border border-border bg-canvas px-2.5 py-1.5 text-xs focus:border-caramel focus:outline-none"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="mb-1 block text-[11px] text-ink-secondary">{t('Catatan Rasa & Aroma', 'Flavor & Aroma Notes')}</label>
                    <input
                      value={batchForm.tastingNotes}
                      onChange={(e) => setBatchForm({ ...batchForm, tastingNotes: e.target.value })}
                      placeholder={t('Contoh: Cokelat hitam, gula aren, jeruk segar', 'e.g., Dark chocolate, brown sugar, bright citrus')}
                      className="w-full rounded-lg border border-border bg-canvas px-2.5 py-1.5 text-xs focus:border-caramel focus:outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-[11px] text-ink-secondary">{t('Foto Produk Etalase', 'Product Cover Photo')}</label>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {PRESET_IMAGES.map((img) => (
                      <button
                        key={img.url}
                        type="button"
                        onClick={() => setBatchForm({ ...batchForm, imageUrl: img.url })}
                        className={`rounded-md border px-2 py-1 text-[11px] ${
                          batchForm.imageUrl === img.url
                            ? 'border-accent bg-accent-soft text-accent'
                            : 'border-border bg-canvas text-ink-secondary'
                        }`}
                      >
                        {lang === 'en'
                          ? img.url.includes('harvest')
                            ? 'Red Cherry Farm'
                            : img.url.includes('export')
                            ? 'Export Bags'
                            : 'Mill / Green Bean'
                          : img.label}
                      </button>
                    ))}
                    <label className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-dashed border-border bg-canvas px-2 py-1 text-[11px] text-ink-secondary hover:border-caramel">
                      <ImagePlus className="h-3 w-3" /> {t('Unggah foto', 'Upload photo')}
                      <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                    </label>
                  </div>
                  <div className="relative aspect-[16/9] w-full overflow-hidden rounded-lg border border-border bg-[#2e1a10]">
                    <img
                      src={batchForm.imageUrl || '/images/slide-mill.jpg'}
                      alt={t('Pratinjau foto etalase', 'Listing photo preview')}
                      width={960}
                      height={540}
                      className="block h-full w-full object-cover object-center"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={busy || (!editingBatchId && selectedLotIds.length === 0)}
                  className="w-full rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover disabled:opacity-50"
                >
                  {editingBatchId ? t('Simpan Perubahan Produk', 'Save Product Changes') : t('Tayangkan Produk Kopi', 'Publish Coffee Product')}
                </button>
              </form>
            </section>
          </div>
        </div>
      </div>
    );
  }

  // Default Seller Homepage (tab === 'main'): Incoming Orders & Active Fulfillment FIRST!
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-roast px-5 py-4 text-[#fffdf8]">
        <div>
          <p className="font-mono text-[11px] text-caramel">{t('Pesanan Masuk Toko', 'Store Incoming Orders')}</p>
          <p className="text-base font-semibold">{user.organization || user.name}</p>
        </div>
        <Link
          href={`/seller/${user.id}`}
          className="inline-flex items-center gap-1.5 rounded-lg bg-caramel px-3.5 py-2 text-xs font-semibold text-roast hover:bg-crema"
        >
          {t('Lihat Toko Saya', 'Preview My Storefront')} <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="space-y-6">
        <section className="rounded-xl border border-border bg-surface p-6">
          <div className="flex items-center justify-between">
            <h1 className="text-base font-semibold text-ink">
              {t('Pesanan Baru Menunggu Konfirmasi Stok Anda', 'New Orders Awaiting Your Stock Confirmation')}
            </h1>
            <span className="font-mono text-xs text-ink-muted">{pendingGate2.length} {t('pesanan', 'orders')}</span>
          </div>
          {pendingGate2.length === 0 ? (
            <p className="mt-4 rounded-lg border border-dashed border-border bg-canvas p-5 text-center text-xs text-ink-secondary">
              {t(
                `Belum ada pesanan baru untuk ${user.organization} yang menunggu konfirmasi stok saat ini.`,
                `No new orders for ${user.organization} awaiting stock confirmation right now.`
              )}
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {pendingGate2.map((po) => {
                const myAlloc = po.allocations.find((a) => a.supplierId === user.id);
                return (
                  <div key={po.id} className="rounded-lg border border-border bg-canvas p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-sm font-medium text-ink">{po.poNumber}</span>
                      <StatusBadge status={po.status} />
                    </div>
                    <p className="mt-1 text-xs text-ink-secondary">
                      {t('Pembeli:', 'Buyer:')} <strong>{po.exporterName}</strong> ({t('Tujuan', 'Dest.')} {po.destinationCountry}) · {po.variety}{' '}
                      <span className="font-mono font-medium text-ink">{formatKg(myAlloc?.allocatedKg || 0)}</span>
                    </p>
                    {po.buyerNote && (
                      <p className="mt-1.5 rounded bg-[#fdf8f0] px-2.5 py-1 text-[11px] text-[#5c3318]">
                        <strong>{t('Catatan Pembeli:', 'Buyer Note:')}</strong> {po.buyerNote}
                      </p>
                    )}
                    <div className="mt-3 flex justify-end gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleGate2(po.id, 'reject')}
                        className="rounded-md border border-border bg-surface px-3 py-1.5 text-xs text-ink-secondary hover:text-ink"
                      >
                        {t('Tolak Pesanan', 'Reject Order')}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleGate2(po.id, 'approve')}
                        className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-accent-hover"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> {t('Konfirmasi Stok Siap', 'Confirm Stock Ready')}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-border bg-surface p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-ink">{t('Pesanan Berjalan & Pengiriman', 'Active Orders & Shipping')}</h2>
            <span className="font-mono text-xs text-ink-muted">{activeShipments.length} {t('pesanan', 'orders')}</span>
          </div>
          {activeShipments.length > 0 && (
            <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
              {(
                [
                  { id: 'ALL', label: t('Semua', 'All') },
                  { id: 'PAY', label: t('Cek Transfer', 'Check Payment') },
                  { id: 'TO_SHIP', label: t('Perlu Dikirim', 'To Ship') },
                  { id: 'IN_TRANSIT', label: t('Dikirim', 'In Transit') },
                  { id: 'DONE', label: t('Selesai', 'Delivered') },
                ] as const
              ).map((tb) => (
                <button
                  key={tb.id}
                  type="button"
                  onClick={() => setShipmentFilter(tb.id)}
                  className={`shrink-0 rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
                    shipmentFilter === tb.id
                      ? 'border-accent bg-accent text-white'
                      : 'border-border bg-canvas text-ink-secondary hover:border-caramel'
                  }`}
                >
                  {tb.label}
                </button>
              ))}
            </div>
          )}
          {filteredShipments.length === 0 ? (
            <p className="mt-4 rounded-lg border border-dashed border-border bg-canvas p-4 text-center text-xs text-ink-secondary">
              {t(
                'Belum ada pesanan di tahap ini. Setelah stok dikonfirmasi, cek bukti transfer dan update pengiriman di sini.',
                'No orders in this stage yet. Once stock is confirmed, verify transfer proof and update shipping here.'
              )}
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {filteredShipments.map((po) => (
                <div key={po.id} className="rounded-lg border border-border bg-canvas p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-sm font-medium text-ink">{po.poNumber}</span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <StatusBadge status={po.paymentStatus || 'UNPAID'} />
                      <StatusBadge status={po.shipmentStage || 'PREPARING'} />
                    </div>
                  </div>
                  <p className="mt-1 text-xs text-ink-secondary">
                    {t('Tujuan', 'Destination')} {po.destinationCountry} · {formatKg(po.allocatedKg)} · {formatIdr(po.totalIdr)} ({formatUsd(po.totalUsd)})
                  </p>
                  {po.shippingAddress && (
                    <p className="mt-0.5 text-[11px] text-ink-secondary">
                      {t('Alamat:', 'Address:')} {po.shippingAddress.recipientName} ({po.shippingAddress.phone}) — {po.shippingAddress.streetAddress}{po.shippingAddress.addressDetail ? ` (${po.shippingAddress.addressDetail})` : ''}, {po.shippingAddress.city} {po.shippingAddress.postalCode}
                    </p>
                  )}
                  {po.buyerNote && (
                    <p className="mt-1 rounded bg-[#fdf8f0] px-2 py-1 text-[11px] text-[#5c3318]">
                      <strong>{t('Catatan Pembeli:', 'Buyer Note:')}</strong> {po.buyerNote}
                    </p>
                  )}

                  <div className="mt-3 grid grid-cols-1 gap-2 rounded-lg border border-border bg-surface p-3 sm:grid-cols-3">
                    <input
                      placeholder={t('Nomor Resi / Pengiriman', 'Tracking Number')}
                      value={trackingDrafts[po.id]?.trackingNumber ?? po.shipmentMeta?.trackingNumber ?? ''}
                      onChange={(e) =>
                        setTrackingDrafts((prev) => ({
                          ...prev,
                          [po.id]: {
                            trackingNumber: e.target.value,
                            vesselName: prev[po.id]?.vesselName ?? po.shipmentMeta?.vesselName ?? '',
                            containerNumber: prev[po.id]?.containerNumber ?? po.shipmentMeta?.containerNumber ?? '',
                          },
                        }))
                      }
                      className="rounded border border-border bg-canvas px-2.5 py-1.5 font-mono text-[11px] focus:border-caramel focus:outline-none"
                    />
                    <input
                      placeholder={t('Nama Ekspedisi / Kapal', 'Courier / Vessel Name')}
                      value={trackingDrafts[po.id]?.vesselName ?? po.shipmentMeta?.vesselName ?? ''}
                      onChange={(e) =>
                        setTrackingDrafts((prev) => ({
                          ...prev,
                          [po.id]: {
                            trackingNumber: prev[po.id]?.trackingNumber ?? po.shipmentMeta?.trackingNumber ?? '',
                            vesselName: e.target.value,
                            containerNumber: prev[po.id]?.containerNumber ?? po.shipmentMeta?.containerNumber ?? '',
                          },
                        }))
                      }
                      className="rounded border border-border bg-canvas px-2.5 py-1.5 text-[11px] focus:border-caramel focus:outline-none"
                    />
                    <input
                      placeholder={t('Nomor Kontainer / Koli', 'Container / Package #')}
                      value={trackingDrafts[po.id]?.containerNumber ?? po.shipmentMeta?.containerNumber ?? ''}
                      onChange={(e) =>
                        setTrackingDrafts((prev) => ({
                          ...prev,
                          [po.id]: {
                            trackingNumber: prev[po.id]?.trackingNumber ?? po.shipmentMeta?.trackingNumber ?? '',
                            vesselName: prev[po.id]?.vesselName ?? po.shipmentMeta?.vesselName ?? '',
                            containerNumber: e.target.value,
                          },
                        }))
                      }
                      className="rounded border border-border bg-canvas px-2.5 py-1.5 font-mono text-[11px] focus:border-caramel focus:outline-none"
                    />
                  </div>

                  <SellerPaymentActionPanel
                    order={po}
                    onChanged={() => onAction(async () => {})}
                    onFeedback={onFeedback}
                  />

                  <OrderTimeline order={po} />

                  <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => handlePrintShippingLabel(po)}
                      className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:border-caramel"
                    >
                      <Printer className="h-3.5 w-3.5" /> {t('Cetak Label Kirim', 'Print Label')}
                    </button>
                    <button
                      type="button"
                      disabled={busy || !trackingDrafts[po.id]}
                      onClick={() => handleSaveTracking(po.id)}
                      className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:border-caramel disabled:opacity-50"
                    >
                      <Ship className="h-3.5 w-3.5" /> {t('Simpan Resi', 'Save Tracking')}
                    </button>
                    {po.shipmentStage === 'IN_TRANSIT' ? (
                      <span className="rounded-md bg-accent-soft px-2.5 py-1.5 text-[11px] font-medium text-accent">
                        {t('Menunggu Pembeli klik "Pesanan Diterima"', 'Awaiting Buyer "Order Received"')}
                      </span>
                    ) : po.shipmentStage !== 'DELIVERED' ? (
                      <button
                        type="button"
                        disabled={busy || po.paymentStatus !== 'VERIFIED'}
                        title={
                          po.paymentStatus !== 'VERIFIED'
                            ? t('Verifikasi Dana Masuk terlebih dahulu sebelum mengirim', 'Verify payment first before shipping')
                            : undefined
                        }
                        onClick={() => handleAdvanceShipment(po.id)}
                        className="rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-accent-hover disabled:opacity-50"
                      >
                        {po.paymentStatus !== 'VERIFIED'
                          ? t('Verifikasi Bayar Dahulu', 'Verify Payment First')
                          : t('Lanjut Tahap Pengiriman →', 'Advance Shipping Stage →')}
                      </button>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
