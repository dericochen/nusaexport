'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileDown,
  Handshake,
  Languages,
  MessageSquare,
  Send,
  ShieldAlert,
  Star,
  TicketPercent,
  Trash2,
  Upload,
} from 'lucide-react';
import type { ChatMessage, PurchaseOrder, SupplyContract, Voucher } from '@/lib/types';
import { AppState, formatIdr, formatUsd, StatusBadge } from './ui';

async function compressProofImage(file: File): Promise<string> {
  if (!file.type.startsWith('image/') || file.size > 8_000_000) {
    throw new Error('Pilih file gambar (JPG/PNG/WebP) maksimal 8 MB.');
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak valid.'));
      img.onload = () => {
        const maxW = 900;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas tidak tersedia.'));
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function PdfGuideButton({ role }: { role: 'buyer' | 'seller' }) {
  return (
    <a
      href={`/api/guides/${role}`}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-1.5 rounded-lg border border-caramel/50 bg-[#f2e4d0] px-3 py-1.5 text-xs font-semibold text-[#3f210e] hover:bg-[#e7d0ab]"
    >
      <FileDown className="h-3.5 w-3.5" />
      Panduan {role === 'seller' ? 'Seller' : 'Buyer'} (PDF)
    </a>
  );
}

/** Buyer actions inside each PO: bank transfer upload, cancel (before packing), refund request, and star review */
export function BuyerOrderExtras({
  order,
  state,
  onChanged,
  onFeedback,
}: {
  order: PurchaseOrder;
  state: AppState;
  onChanged: () => Promise<void>;
  onFeedback: (t: 'ok' | 'err', m: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [senderName, setSenderName] = useState(state.currentUser?.name || '');
  const [proofImg, setProofImg] = useState<string>('');
  const [showRefund, setShowRefund] = useState(false);
  const [refundReason, setRefundReason] = useState('');
  const [refundProof, setRefundProof] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const primarySellerId = order.allocations[0]?.supplierId;
  const seller = state.users.find((u) => u.id === primarySellerId);
  const canCancel =
    order.shipmentStage === 'PENDING' &&
    (order.paymentStatus || 'UNPAID') === 'UNPAID' &&
    order.status !== 'CANCELLED' &&
    order.status !== 'REJECTED';

  async function submitTransferProof(e: React.FormEvent) {
    e.preventDefault();
    if (!proofImg) return onFeedback('err', 'Unggah foto bukti transfer terlebih dahulu.');
    setBusy(true);
    try {
      const res = await fetch(`/api/orders/${order.id}/payment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'SUBMIT_PROOF', proofImage: proofImg, senderName }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Gagal mengirim bukti transfer');
      onFeedback('ok', 'Bukti transfer tersimpan & dapat dilihat Seller serta Admin.');
      setProofImg('');
      await onChanged();
    } catch (err) {
      onFeedback('err', err instanceof Error ? err.message : 'Gagal');
    } finally {
      setBusy(false);
    }
  }

  async function handleCancel() {
    setBusy(true);
    try {
      const res = await fetch(`/api/orders/${order.id}/cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: 'Dibatalkan oleh Buyer sebelum packing' }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Gagal membatalkan pesanan');
      onFeedback('ok', 'Pesanan berhasil dibatalkan dan stok dikembalikan.');
      await onChanged();
    } catch (err) {
      onFeedback('err', err instanceof Error ? err.message : 'Gagal');
    } finally {
      setBusy(false);
    }
  }

  async function handleRefund(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch(`/api/orders/${order.id}/payment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'REQUEST_REFUND', reason: refundReason, mutationProofImage: refundProof }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Gagal mengajukan refund');
      onFeedback('ok', 'Pengajuan refund dikirim ke Admin beserta bukti.');
      setShowRefund(false);
      await onChanged();
    } catch (err) {
      onFeedback('err', err instanceof Error ? err.message : 'Gagal');
    } finally {
      setBusy(false);
    }
  }

  async function handleReview(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch(`/api/orders/${order.id}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating, comment, batchId: order.allocations[0]?.batchId }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Gagal mengirim ulasan');
      onFeedback('ok', 'Terima kasih! Ulasan Anda sudah tampil di detail produk.');
      setComment('');
      await onChanged();
    } catch (err) {
      onFeedback('err', err instanceof Error ? err.message : 'Gagal');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-3 space-y-3 border-t border-border pt-3 text-xs">
      <p className="hidden" aria-hidden="true">{seller?.id || ''}</p>
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge status={order.paymentStatus || 'UNPAID'} />
        {order.voucherCode && (
          <span className="rounded bg-[#f2e4d0] px-2 py-0.5 font-mono text-[10px] font-bold text-[#5c3318]">
            Voucher {order.voucherCode} (-{formatUsd(order.voucherDiscountUsd || 0)})
          </span>
        )}
        {order.contractId && (
          <span className="rounded bg-accent-soft px-2 py-0.5 font-mono text-[10px] font-bold text-accent">
            Harga Kontrak Terkunci
          </span>
        )}
      </div>

      {/* Gate payment behind buyer review (Gate 1) AND seller stock confirmation (Gate 2) */}
      {order.status === 'AWAITING_EXPORTER' && (
        <div className="rounded-xl border border-caramel/35 bg-[#fdf6e7] px-3 py-2 text-[11px] text-[#5c3318]">
          <strong>Langkah selanjutnya:</strong> periksa alamat lengkap, pelabuhan/kurir tujuan, dan estimasi biaya di atas.
          Formulir pembayaran baru dibuka setelah pesanan dan stok penjual dikonfirmasi.
        </div>
      )}
      {order.status === 'AWAITING_SUPPLIERS' && (
        <div className="rounded-xl border border-border bg-surface px-3 py-2 text-[11px] text-ink-secondary">
          Menunggu penjual mengonfirmasi ketersediaan stok. Formulir transfer bank akan muncul otomatis setelah stok disetujui.
        </div>
      )}

      {/* Bank Transfer Instructions & Upload Proof (only after order & seller stock are confirmed) */}
      {['APPROVED_READY', 'EXPORTED'].includes(order.status) && !order.paymentProof && (
        <form onSubmit={submitTransferProof} className="space-y-2 rounded-xl border border-caramel/40 bg-[#fdf6e7] p-3">
          <p className="font-bold text-[#3f210e]">
            Pembayaran Transfer Bank · Total {formatIdr(order.totalIdr)} ({formatUsd(order.totalUsd)})
          </p>
          <p className="text-[11px] text-[#5c3318]">
            {order.allocations.length > 1
              ? `Pesanan lintas ${order.allocations.length} penjual — transfer sesuai alokasi rekening masing-masing Seller atau konsolidasi:`
              : 'Rekening Seller:'}
          </p>
          <div className="space-y-1 text-[11px] text-[#5c3318]">
            {Array.from(new Set(order.allocations.map((a) => a.supplierId))).map((sid) => {
              const s = state.users.find((u) => u.id === sid);
              const subUsd = order.allocations
                .filter((a) => a.supplierId === sid)
                .reduce((sum, a) => sum + a.unitPriceUsd * a.allocatedKg, 0);
              return (
                <div key={sid} className="rounded bg-white/80 px-2.5 py-1.5">
                  <strong>{s?.organization || order.allocations.find((a) => a.supplierId === sid)?.supplierName}</strong>
                  {' — '}
                  {s?.bankName || 'BCA'} · <strong className="font-mono">{s?.bankAccountNo || '(menunggu Seller isi rekening)'}</strong>{' '}
                  a.n. <strong>{s?.bankAccountName || s?.organization || 'Seller'}</strong> ({formatUsd(subUsd)})
                </div>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={senderName}
              onChange={(e) => setSenderName(e.target.value)}
              placeholder="Nama pengirim di rekening"
              className="flex-1 min-w-[160px] rounded-lg border border-border bg-white px-2.5 py-1.5 text-xs"
            />
            <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-dashed border-caramel bg-white px-3 py-1.5 text-[11px] font-semibold text-[#5c3318]">
              <Upload className="h-3.5 w-3.5" />
              {proofImg ? 'Bukti siap ✓' : 'Unggah bukti TF'}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  try {
                    setProofImg(await compressProofImage(f));
                  } catch (err) {
                    onFeedback('err', err instanceof Error ? err.message : 'Gagal baca gambar');
                  }
                }}
              />
            </label>
            <button
              type="submit"
              disabled={busy || !proofImg}
              className="rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
            >
              Kirim Bukti Transfer
            </button>
          </div>
        </form>
      )}

      {order.paymentProof && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-surface p-2.5">
          <img
            src={order.paymentProof.proofImage}
            alt="Bukti Transfer"
            className="h-14 w-20 rounded-md border border-border object-cover"
          />
          <div className="text-[11px]">
            <p className="font-bold text-ink">Bukti Transfer Terkirim ({order.paymentProof.bankName})</p>
            <p className="font-mono text-ink-muted">
              Waktu sistem: {new Date(order.paymentProof.paidAt).toLocaleString('id-ID')}
            </p>
            {order.dispute?.adminNote && (
              <p className="mt-0.5 text-[#5c3318]">Keputusan Admin: {order.dispute.adminNote}</p>
            )}
          </div>
        </div>
      )}

      {/* Cancel / Refund controls */}
      <div className="flex flex-wrap items-center gap-2">
        {canCancel ? (
          <button
            type="button"
            disabled={busy}
            onClick={handleCancel}
            className="rounded-lg border border-[#e7cbc6] bg-[#f7ebe9] px-3 py-1.5 text-[11px] font-semibold text-[#8a2f22] hover:bg-[#f2dedb]"
          >
            Batalkan Pesanan
          </button>
        ) : order.status !== 'CANCELLED' && order.status !== 'REJECTED' ? (
          <span className="text-[11px] text-ink-muted">
            Pembatalan terkunci karena Seller sudah mulai packing/pengiriman.
          </span>
        ) : null}

        {order.paymentProof && order.status !== 'CANCELLED' && order.paymentStatus !== 'REFUND_REQUESTED' && (
          <button
            type="button"
            onClick={() => setShowRefund((v) => !v)}
            className="rounded-lg border border-border bg-surface px-3 py-1.5 text-[11px] font-semibold text-ink-secondary hover:border-caramel"
          >
            Ajukan Refund
          </button>
        )}
      </div>

      {showRefund && (
        <form onSubmit={handleRefund} className="space-y-2 rounded-xl border border-[#e7cbc6] bg-[#f9ebe9] p-3">
          <p className="font-bold text-[#8a2f22]">Form Pengajuan Refund (Wajib Bukti ke Admin)</p>
          <textarea
            required
            rows={2}
            value={refundReason}
            onChange={(e) => setRefundReason(e.target.value)}
            placeholder="Jelaskan alasan refund..."
            className="w-full rounded-lg border border-border bg-white px-2.5 py-1.5 text-xs"
          />
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-dashed border-[#9b2c20] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#8a2f22]">
              <Upload className="h-3.5 w-3.5" />
              {refundProof ? 'Foto bukti siap ✓' : 'Unggah bukti foto/mutasi'}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  try {
                    setRefundProof(await compressProofImage(f));
                  } catch (err) {
                    onFeedback('err', err instanceof Error ? err.message : 'Gagal baca gambar');
                  }
                }}
              />
            </label>
            <button
              type="submit"
              disabled={busy || !refundProof}
              className="rounded-lg bg-[#9b2c20] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
            >
              Kirim Refund ke Admin
            </button>
          </div>
        </form>
      )}

      {/* Review form after DELIVERED */}
      {order.shipmentStage === 'DELIVERED' && !order.reviewedAt && (
        <form onSubmit={handleReview} className="space-y-2 rounded-xl border border-accent/30 bg-accent-soft/60 p-3">
          <p className="flex items-center gap-1.5 font-bold text-accent">
            <Star className="h-3.5 w-3.5 fill-caramel text-caramel" /> Beri Ulasan &amp; Rating Produk
          </p>
          <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setRating(n)}
                className={`text-lg ${n <= rating ? 'text-caramel' : 'text-border'}`}
              >
                ★
              </button>
            ))}
          </div>
          <input
            required
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Ceritakan kualitas biji kopi & kecepatan pengiriman..."
            className="w-full rounded-lg border border-border bg-white px-2.5 py-1.5 text-xs"
          />
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-white"
          >
            Kirim Ulasan
          </button>
        </form>
      )}
    </div>
  );
}

/** Seller verification + mandatory mutation-proof dispute form */
export function SellerPaymentActionPanel({
  order,
  onChanged,
  onFeedback,
}: {
  order: PurchaseOrder;
  onChanged: () => Promise<void>;
  onFeedback: (t: 'ok' | 'err', m: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [openDispute, setOpenDispute] = useState(false);
  const [reason, setReason] = useState('');
  const [mutationImg, setMutationImg] = useState('');

  if (!order.paymentProof) {
    return (
      <p className="mt-2 rounded-lg bg-canvas px-3 py-1.5 text-[11px] text-ink-muted">
        Menunggu Buyer mengunggah bukti transfer.
      </p>
    );
  }

  const paidDate = new Date(order.paymentProof.paidAt);

  async function verifyReceived() {
    setBusy(true);
    try {
      const res = await fetch(`/api/orders/${order.id}/payment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'VERIFY_RECEIVED' }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Gagal');
      onFeedback('ok', 'Dana transfer dikonfirmasi masuk.');
      await onChanged();
    } catch (err) {
      onFeedback('err', err instanceof Error ? err.message : 'Gagal');
    } finally {
      setBusy(false);
    }
  }

  async function submitDispute(e: React.FormEvent) {
    e.preventDefault();
    if (!mutationImg) {
      return onFeedback('err', 'Wajib unggah bukti mutasi rekening bank sebelum melapor ke Admin.');
    }
    setBusy(true);
    try {
      const res = await fetch(`/api/orders/${order.id}/payment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'DISPUTE_NOT_RECEIVED', reason, mutationProofImage: mutationImg }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Gagal');
      onFeedback('ok', 'Laporan & bukti mutasi rekening berhasil dikirim ke Admin untuk diperiksa.');
      setOpenDispute(false);
      await onChanged();
    } catch (err) {
      onFeedback('err', err instanceof Error ? err.message : 'Gagal');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-3 space-y-2 rounded-xl border border-caramel/40 bg-[#fdf6e7] p-3 text-xs">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <img
            src={order.paymentProof.proofImage}
            alt="Bukti TF Buyer"
            className="h-14 w-20 rounded border border-border object-cover"
          />
          <div>
            <p className="font-bold text-ink">Bukti Transfer dari {order.paymentProof.senderName || order.buyerName}</p>
            <p className="font-mono text-[11px] text-ink-secondary">
              {formatIdr(order.paymentProof.amountIdr)} · {paidDate.toLocaleDateString('id-ID')} {paidDate.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
            </p>
            <div className="mt-1">
              <StatusBadge status={order.paymentStatus || 'WAITING_SELLER_CHECK'} />
            </div>
          </div>
        </div>
        {order.paymentStatus === 'WAITING_SELLER_CHECK' && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={verifyReceived}
              className="rounded-lg bg-accent px-3 py-1.5 text-[11px] font-semibold text-white"
            >
              Dana Masuk ✓
            </button>
            <button
              type="button"
              onClick={() => setOpenDispute((v) => !v)}
              className="rounded-lg border border-[#9b2c20] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#9b2c20]"
            >
              Dana Belum Masuk (Wajib Bukti)
            </button>
          </div>
        )}
      </div>

      {openDispute && (
        <form onSubmit={submitDispute} className="space-y-2 border-t border-caramel/40 pt-2.5">
          <p className="flex items-center gap-1.5 font-bold text-[#8a2f22]">
            <ShieldAlert className="h-4 w-4" /> Form Sanggahan Dana Belum Masuk (Otomatis ke Admin)
          </p>
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div className="rounded bg-white px-2.5 py-1.5">
              <span className="text-ink-muted">Tanggal TX (otomatis sistem): </span>
              <span className="font-mono font-bold">{paidDate.toISOString().slice(0, 10)}</span>
            </div>
            <div className="rounded bg-white px-2.5 py-1.5">
              <span className="text-ink-muted">Jam TX (otomatis sistem): </span>
              <span className="font-mono font-bold">{paidDate.toISOString().slice(11, 16)} UTC</span>
            </div>
          </div>
          <textarea
            required
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Jelaskan hasil pengecekan mutasi rekening Anda..."
            className="w-full rounded-lg border border-border bg-white px-2.5 py-1.5 text-xs"
          />
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-dashed border-[#9b2c20] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#9b2c20]">
              <Upload className="h-3.5 w-3.5" />
              {mutationImg ? 'Mutasi rekening siap ✓' : 'Unggah Bukti Mutasi Rekening'}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  try {
                    setMutationImg(await compressProofImage(f));
                  } catch (err) {
                    onFeedback('err', err instanceof Error ? err.message : 'Gagal');
                  }
                }}
              />
            </label>
            <button
              type="submit"
              disabled={busy || !mutationImg}
              className="rounded-lg bg-[#9b2c20] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
            >
              Kirim ke Admin
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

/** Admin side-by-side dispute & refund resolution panel */
export function AdminDisputePanel({
  state,
  onChanged,
  onFeedback,
}: {
  state: AppState;
  onChanged: () => Promise<void>;
  onFeedback: (t: 'ok' | 'err', m: string) => void;
}) {
  const [note, setNote] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const disputes = state.purchaseOrders.filter(
    (o) => o.dispute && o.dispute.status === 'OPEN'
  );

  async function resolve(orderId: string, action: 'ADMIN_APPROVE_PAYMENT' | 'ADMIN_RESOLVE_REFUND') {
    setBusy(true);
    try {
      const res = await fetch(`/api/orders/${orderId}/payment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, adminNote: note[orderId] || '' }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Gagal');
      onFeedback('ok', action === 'ADMIN_APPROVE_PAYMENT' ? 'Pembayaran dinyatakan sah.' : 'Refund disetujui.');
      await onChanged();
    } catch (err) {
      onFeedback('err', err instanceof Error ? err.message : 'Gagal');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-xl border border-border bg-surface p-6">
      <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
        <AlertTriangle className="h-4 w-4 text-[#9b2c20]" /> Pusat Pemeriksaan Bukti Transfer &amp; Refund ({disputes.length})
      </h2>
      {disputes.length === 0 ? (
        <p className="mt-3 rounded-lg bg-canvas p-4 text-xs text-ink-secondary">
          Tidak ada sengketa pembayaran atau pengajuan refund terbuka.
        </p>
      ) : (
        <div className="mt-4 space-y-4">
          {disputes.map((o) => (
            <div key={o.id} className="rounded-xl border border-[#e7cbc6] bg-[#fdf6f5] p-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-mono font-bold text-ink">
                  {o.poNumber} · {o.buyerName} ↔ {o.allocations[0]?.supplierName}
                </p>
                <StatusBadge status={o.paymentStatus || 'DISPUTED_NOT_RECEIVED'} />
              </div>
              <p className="mt-1 text-ink-secondary">
                Pelapor: <strong>{o.dispute?.raisedByName}</strong> ({o.dispute?.raisedByRole}) · Tx:{' '}
                <span className="font-mono">{o.dispute?.transactionDate} {o.dispute?.transactionTime}</span>
              </p>
              <p className="mt-1 font-medium text-[#7f2016]">Alasan: {o.dispute?.reason}</p>

              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-border bg-white p-2">
                  <p className="mb-1 text-[10px] font-bold uppercase text-ink-muted">Bukti Transfer Buyer</p>
                  {o.paymentProof?.proofImage && (
                    <img src={o.paymentProof.proofImage} alt="Bukti Buyer" className="h-40 w-full rounded object-contain bg-canvas" />
                  )}
                </div>
                <div className="rounded-lg border border-border bg-white p-2">
                  <p className="mb-1 text-[10px] font-bold uppercase text-ink-muted">Bukti Mutasi / Foto Pelapor</p>
                  {o.dispute?.mutationProofImage && (
                    <img src={o.dispute.mutationProofImage} alt="Bukti Mutasi" className="h-40 w-full rounded object-contain bg-canvas" />
                  )}
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <input
                  value={note[o.id] || ''}
                  onChange={(e) => setNote({ ...note, [o.id]: e.target.value })}
                  placeholder="Catatan keputusan Admin..."
                  className="flex-1 min-w-[180px] rounded-lg border border-border bg-white px-2.5 py-1.5 text-xs"
                />
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => resolve(o.id, 'ADMIN_APPROVE_PAYMENT')}
                  className="rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Transfer Sah (Lanjut Kirim)
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => resolve(o.id, 'ADMIN_RESOLVE_REFUND')}
                  className="rounded-lg bg-[#9b2c20] px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Setujui Refund Buyer
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

/** Seller negotiation voucher generator with concurrent-use protection */
export function VoucherManagerPanel({
  onFeedback,
}: {
  onFeedback: (t: 'ok' | 'err', m: string) => void;
}) {
  const [vouchers, setVouchers] = useState<Voucher[]>([]);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    code: '',
    description: '',
    discountType: 'PERCENT' as 'PERCENT' | 'FIXED_USD',
    discountValue: '10',
    minQtyKg: '25',
    maxUses: '1',
    maxUsers: '1',
    expiresInDays: '14',
  });

  const load = useCallback(async () => {
    const res = await fetch('/api/vouchers', { cache: 'no-store' });
    if (res.ok) {
      const d = await res.json();
      setVouchers(d.vouchers || []);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/vouchers', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => {
        if (!cancelled && d) setVouchers(d.vouchers || []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  async function createVoucher(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch('/api/vouchers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: form.code,
          description: form.description,
          discountType: form.discountType,
          discountValue: Number(form.discountValue),
          minQtyKg: Number(form.minQtyKg),
          maxUses: Number(form.maxUses),
          maxUsers: Number(form.maxUsers),
          expiresInDays: Number(form.expiresInDays),
        }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Gagal membuat voucher');
      onFeedback('ok', `Voucher ${d.voucher.code} berhasil dibuat (anti-bentrok checkout bersamaan).`);
      setForm({ ...form, code: '', description: '' });
      await load();
    } catch (err) {
      onFeedback('err', err instanceof Error ? err.message : 'Gagal');
    } finally {
      setBusy(false);
    }
  }

  async function del(id: string) {
    await fetch(`/api/vouchers?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    await load();
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <form onSubmit={createVoucher} className="space-y-3 rounded-xl border border-border bg-surface p-6 lg:col-span-5">
        <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
          <TicketPercent className="h-4 w-4 text-accent" /> Buat Voucher Nego Buyer
        </h2>
        <p className="text-xs text-ink-secondary">
          Jika diset 1× pakai dan 2 pembeli checkout bersamaan, sistem otomatis menolak salah satunya.
        </p>
        <input
          required
          value={form.code}
          onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
          placeholder="Kode voucher (cth: NEGO-LUKAS1)"
          className="w-full rounded-lg border border-border bg-canvas px-3 py-2 font-mono text-xs uppercase"
        />
        <input
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          placeholder="Keterangan singkat (opsional)"
          className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-xs"
        />
        <div className="grid grid-cols-2 gap-2">
          <select
            value={form.discountType}
            onChange={(e) => setForm({ ...form, discountType: e.target.value as 'PERCENT' | 'FIXED_USD' })}
            className="rounded-lg border border-border bg-canvas px-2.5 py-2 text-xs"
          >
            <option value="PERCENT">Persen (%)</option>
            <option value="FIXED_USD">Potongan Tetap ($ USD)</option>
          </select>
          <input
            type="number"
            step="0.5"
            required
            value={form.discountValue}
            onChange={(e) => setForm({ ...form, discountValue: e.target.value })}
            placeholder="Nilai diskon"
            className="rounded-lg border border-border bg-canvas px-2.5 py-2 font-mono text-xs"
          />
          <div>
            <label className="text-[10px] text-ink-muted">Maks. pemakaian</label>
            <input
              type="number"
              min={1}
              value={form.maxUses}
              onChange={(e) => setForm({ ...form, maxUses: e.target.value })}
              className="w-full rounded-lg border border-border bg-canvas px-2.5 py-1.5 font-mono text-xs"
            />
          </div>
          <div>
            <label className="text-[10px] text-ink-muted">Maks. user unik</label>
            <input
              type="number"
              min={1}
              value={form.maxUsers}
              onChange={(e) => setForm({ ...form, maxUsers: e.target.value })}
              className="w-full rounded-lg border border-border bg-canvas px-2.5 py-1.5 font-mono text-xs"
            />
          </div>
          <div>
            <label className="text-[10px] text-ink-muted">Min. berat (kg)</label>
            <input
              type="number"
              min={1}
              value={form.minQtyKg}
              onChange={(e) => setForm({ ...form, minQtyKg: e.target.value })}
              className="w-full rounded-lg border border-border bg-canvas px-2.5 py-1.5 font-mono text-xs"
            />
          </div>
          <div>
            <label className="text-[10px] text-ink-muted">Masa berlaku (hari)</label>
            <input
              type="number"
              min={1}
              value={form.expiresInDays}
              onChange={(e) => setForm({ ...form, expiresInDays: e.target.value })}
              className="w-full rounded-lg border border-border bg-canvas px-2.5 py-1.5 font-mono text-xs"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-lg bg-accent py-2 text-xs font-semibold text-white"
        >
          Terbitkan Voucher
        </button>
      </form>

      <div className="space-y-3 rounded-xl border border-border bg-surface p-6 lg:col-span-7">
        <h3 className="text-base font-semibold text-ink">Voucher Aktif ({vouchers.length})</h3>
        {vouchers.length === 0 ? (
          <p className="rounded-lg bg-canvas p-4 text-xs text-ink-secondary">Belum ada voucher dibuat.</p>
        ) : (
          vouchers.map((v) => (
            <div key={v.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-canvas p-3 text-xs">
              <div>
                <p className="font-mono font-bold text-ink">
                  {v.code}{' '}
                  <span className="text-accent">
                    ({v.discountType === 'PERCENT' ? `-${v.discountValue}%` : `-${formatUsd(v.discountValue)}`})
                  </span>
                </p>
                <p className="text-[11px] text-ink-secondary">
                  Terpakai {v.usedCount}/{v.maxUses} · Maks. {v.maxUsers} user · Min. {v.minQtyKg || 1} kg
                </p>
              </div>
              <button type="button" onClick={() => del(v.id)} className="text-ink-muted hover:text-[#9b2c20]">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

/** Buyer <-> Seller Chat with automatic AI language detection & translation */
export function ChatTranslatePanel({
  state,
  initialPartnerId,
  initialBatchId,
  initialDraft,
  onFeedback,
}: {
  state: AppState;
  initialPartnerId?: string;
  initialBatchId?: string;
  initialDraft?: string;
  onFeedback: (t: 'ok' | 'err', m: string) => void;
}) {
  const me = state.currentUser;
  const isSeller = me?.role === 'supplier' || me?.role === 'farmer';
  const [threads, setThreads] = useState<
    Array<{ partnerId: string; partnerName: string; partnerOrg: string; lastMessage: string; lastAt: string; count: number }>
  >([]);
  const [threadsLoaded, setThreadsLoaded] = useState(false);
  const [partnerId, setPartnerId] = useState(initialPartnerId || '');
  const [attachedBatchId, setAttachedBatchId] = useState<string | undefined>(initialBatchId);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState(initialDraft || '');
  const [busy, setBusy] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);

  const attachedBatch = attachedBatchId
    ? state.processedBatches.find((b) => b.id === attachedBatchId) || null
    : null;
  const quickQuestions = isSeller
    ? ['Stok siap kirim minggu ini.', 'Untuk order grosir tersedia diskon tambahan.', 'Silakan ajukan kontrak harga tetap jika rutin.']
    : ['Halo, apakah stok ini masih tersedia?', 'Bisa nego harga untuk pembelian grosir?', 'Estimasi kirim ke alamat saya berapa hari?'];

  // Only show users who already have real chat messages, plus an active deep-link target if opened from Marketplace/Store/Order.
  const visibleThreads = React.useMemo(() => {
    const list = [...threads];
    if (initialPartnerId && !list.some((th) => th.partnerId === initialPartnerId)) {
      const targetUser = state.users.find((u) => u.id === initialPartnerId);
      if (targetUser) {
        list.unshift({
          partnerId: targetUser.id,
          partnerName: targetUser.name,
          partnerOrg: targetUser.organization || targetUser.name,
          lastMessage: 'Percakapan baru',
          lastAt: '',
          count: 0,
        });
      }
    }
    return list;
  }, [threads, initialPartnerId, state.users]);

  const loadThreadsAndMsgs = useCallback(async (activeId?: string) => {
    const qs = activeId ? `?partnerId=${encodeURIComponent(activeId)}` : '';
    const res = await fetch(`/api/chat${qs}`, { cache: 'no-store' });
    if (res.ok) {
      const d = await res.json();
      setThreads(d.threads || []);
      if (activeId) {
        setMessages(d.messages || []);
      } else {
        setMessages([]);
      }
    }
    setThreadsLoaded(true);
  }, []);

  useEffect(() => {
    if (!initialPartnerId) return;
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      setPartnerId(initialPartnerId);
      if (initialBatchId) setAttachedBatchId(initialBatchId);
      if (initialDraft) setText(initialDraft);
    });
    return () => {
      cancelled = true;
    };
  }, [initialPartnerId, initialBatchId, initialDraft]);

  useEffect(() => {
    let cancelled = false;
    const qs = partnerId ? `?partnerId=${encodeURIComponent(partnerId)}` : '';
    fetch(`/api/chat${qs}`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => {
        if (cancelled || !d) return;
        const serverThreads = (d.threads || []) as typeof threads;
        setThreads(serverThreads);
        if (partnerId) {
          setMessages(d.messages || []);
        } else if (serverThreads.length > 0) {
          setPartnerId(serverThreads[0].partnerId);
        } else {
          setMessages([]);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setThreadsLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, [partnerId]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim() || !partnerId) return;
    setBusy(true);
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ recipientId: partnerId, text, batchId: attachedBatchId }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Gagal mengirim pesan');
      setText('');
      await loadThreadsAndMsgs(partnerId);
    } catch (err) {
      onFeedback('err', err instanceof Error ? err.message : 'Gagal');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-xl border border-border bg-surface p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
            <MessageSquare className="h-4 w-4 text-accent" /> Chat &amp; Terjemahan AI Otomatis
          </h2>
          <p className="text-xs text-ink-secondary">
            AI otomatis mendeteksi bahasa (Jerman, Jepang, Inggris, dll.) lalu menerjemahkan ke bahasa akun penerima ({me?.preferredLang === 'en' ? 'English' : 'Indonesia'}).
          </p>
        </div>
        {visibleThreads.length > 0 && (
          <button
            type="button"
            onClick={() => setShowOriginal((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-border bg-canvas px-3 py-1.5 text-[11px] font-semibold"
          >
            <Languages className="h-3.5 w-3.5 text-caramel" />
            {showOriginal ? 'Tampilkan Terjemahan' : 'Tampilkan Asli'}
          </button>
        )}
      </div>

      {!threadsLoaded ? (
        <div className="mt-4 rounded-xl border border-border bg-canvas p-8 text-center text-xs text-ink-muted">
          Memuat percakapan...
        </div>
      ) : visibleThreads.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-border bg-canvas p-10 text-center">
          <MessageSquare className="mx-auto h-7 w-7 text-ink-muted" />
          <p className="mt-2 text-sm font-semibold text-ink">Belum ada percakapan</p>
          <p className="mx-auto mt-1 max-w-md text-xs text-ink-secondary">
            {isSeller
              ? 'Daftar chat akan muncul otomatis saat ada pembeli yang mengirim pesan dari produk atau toko Anda.'
              : 'Seperti di Shopee & TikTok Shop, mulai chat langsung dari halaman produk atau toko penjual di Katalog.'}
          </p>
          {!isSeller && (
            <a
              href="/marketplace"
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-white hover:bg-accent-hover"
            >
              Buka Katalog Kopi →
            </a>
          )}
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="space-y-1.5 lg:col-span-4">
            {visibleThreads.map((th) => (
              <button
                key={th.partnerId}
                type="button"
                onClick={() => setPartnerId(th.partnerId)}
                className={`block w-full rounded-lg border px-3 py-2 text-left text-xs ${
                  partnerId === th.partnerId ? 'border-accent bg-accent-soft font-bold' : 'border-border bg-canvas'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate">{th.partnerOrg || th.partnerName}</p>
                  {th.count > 0 && (
                    <span className="shrink-0 rounded bg-surface px-1.5 py-0.5 font-mono text-[10px] font-normal text-ink-muted">
                      {th.count}
                    </span>
                  )}
                </div>
                <p className="truncate text-[10px] font-normal text-ink-muted">{th.lastMessage}</p>
              </button>
            ))}
          </div>

          <div className="flex flex-col rounded-xl border border-border bg-canvas lg:col-span-8">
            <div className="h-64 space-y-2.5 overflow-y-auto p-4">
              {attachedBatch && (
                <div className="mb-2 flex items-center justify-between gap-3 rounded-xl border border-caramel/40 bg-[#fdf6e7] p-2.5 text-xs">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <img
                      src={attachedBatch.imageUrl || '/images/slide-mill.jpg'}
                      alt={attachedBatch.region}
                      className="h-11 w-11 shrink-0 rounded-lg object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-bold text-[#1c1009]">
                        {attachedBatch.variety} {attachedBatch.region}
                      </p>
                      <p className="text-[11px] text-[#5c3318]">
                        {formatUsd(attachedBatch.unitPriceUsd)}/kg · Stok {attachedBatch.availableKg.toLocaleString('id-ID')} kg
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAttachedBatchId(undefined)}
                    className="shrink-0 text-[11px] font-semibold text-ink-muted hover:text-ink"
                  >
                    Tutup
                  </button>
                </div>
              )}
              {messages.length === 0 ? (
                <p className="py-6 text-center text-xs text-ink-muted">
                  Tulis pesan pertama Anda untuk memulai percakapan.
                </p>
              ) : (
                messages.map((m) => {
                  const mine = m.senderId === me?.id;
                  const display =
                    !showOriginal && !mine && m.translatedText ? m.translatedText : m.originalText;
                  return (
                    <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-[82%] rounded-xl px-3.5 py-2 text-xs ${
                          mine ? 'bg-accent text-white' : 'border border-border bg-surface text-ink'
                        }`}
                      >
                        <p className="font-medium">{display}</p>
                        <p className={`mt-1 font-mono text-[10px] ${mine ? 'text-white/75' : 'text-ink-muted'}`}>
                          {m.senderName} · {m.detectedLang.toUpperCase()}
                          {!mine && m.translatedText && m.translatedText !== m.originalText
                            ? ` → ${(m.translatedToLang || 'id').toUpperCase()} (${m.translationEngine})`
                            : ''}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
            <div className="flex flex-wrap gap-1.5 border-t border-border/70 bg-surface/60 px-3 py-2">
              {quickQuestions.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setText(q)}
                  className="rounded-full border border-border bg-surface px-2.5 py-1 text-[11px] text-ink-secondary hover:border-caramel hover:text-ink"
                >
                  {q}
                </button>
              ))}
            </div>
            <form onSubmit={send} className="flex gap-2 border-t border-border p-3">
              <input
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Tulis pesan (bahasa apa saja, otomatis diterjemahkan)..."
                className="flex-1 rounded-lg border border-border bg-surface px-3 py-2 text-xs focus:border-accent focus:outline-none"
              />
              <button
                type="submit"
                disabled={busy || !text.trim()}
                className="inline-flex items-center gap-1 rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" /> Kirim
              </button>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

/** Annual Fixed-Price Supply Contracts (dual approval by BOTH Buyer & Seller) */
export function SupplyContractsPanel({
  state,
  onChanged,
  onFeedback,
}: {
  state: AppState;
  onChanged: () => Promise<void>;
  onFeedback: (t: 'ok' | 'err', m: string) => void;
}) {
  const me = state.currentUser;
  const isSeller = me?.role === 'supplier' || me?.role === 'farmer';
  const [contracts, setContracts] = useState<SupplyContract[]>(state.contracts || []);
  const [busy, setBusy] = useState(false);
  const myBatches = isSeller
    ? state.processedBatches.filter((b) => b.supplierId === me?.id)
    : state.processedBatches.filter((b) => b.status === 'READY');
  const buyers = state.users.filter((u) => u.role === 'buyer' || u.role === 'exporter');

  const [form, setForm] = useState({
    batchId: myBatches[0]?.id || '',
    counterpartyId: buyers[0]?.id || '',
    fixedUnitPriceUsd: '8.20',
    committedKgPerYear: '1000',
    durationMonths: '12',
    terms: '',
  });

  const load = useCallback(async () => {
    const res = await fetch('/api/contracts', { cache: 'no-store' });
    if (res.ok) {
      const d = await res.json();
      setContracts(d.contracts || []);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/contracts', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => {
        if (!cancelled && d) setContracts(d.contracts || []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  async function propose(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch('/api/contracts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          batchId: form.batchId,
          counterpartyId: isSeller ? form.counterpartyId : undefined,
          fixedUnitPriceUsd: Number(form.fixedUnitPriceUsd),
          committedKgPerYear: Number(form.committedKgPerYear),
          durationMonths: Number(form.durationMonths),
          terms: form.terms,
        }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Gagal membuat kontrak');
      onFeedback('ok', `Draft kontrak ${d.contract.contractNumber} diajukan. Aktif setelah disetujui kedua pihak.`);
      await load();
      await onChanged();
    } catch (err) {
      onFeedback('err', err instanceof Error ? err.message : 'Gagal');
    } finally {
      setBusy(false);
    }
  }

  async function decide(id: string, decision: 'APPROVE' | 'REJECT') {
    setBusy(true);
    try {
      const res = await fetch(`/api/contracts/${id}/decide`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Gagal');
      onFeedback(
        'ok',
        d.contract.status === 'ACTIVE'
          ? 'Kontrak AKTIF! Harga terkunci 1 tahun penuh bagi kedua pihak.'
          : 'Keputusan kontrak tersimpan.'
      );
      await load();
      await onChanged();
    } catch (err) {
      onFeedback('err', err instanceof Error ? err.message : 'Gagal');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <form onSubmit={propose} className="space-y-3 rounded-xl border border-border bg-surface p-6 lg:col-span-5">
        <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
          <Handshake className="h-4 w-4 text-accent" /> Ajukan Kontrak Harga Tetap
        </h2>
        <p className="text-xs text-ink-secondary">
          Bisa diajukan Buyer ke Seller atau sebaliknya. Jika disetujui keduanya, harga tetap terkunci 1 tahun meski harga katalog berubah.
        </p>
        <select
          required
          value={form.batchId}
          onChange={(e) => setForm({ ...form, batchId: e.target.value })}
          className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-xs"
        >
          {myBatches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.code} — {b.variety} {b.region} (${b.unitPriceUsd}/kg)
            </option>
          ))}
        </select>
        {isSeller && (
          <select
            value={form.counterpartyId}
            onChange={(e) => setForm({ ...form, counterpartyId: e.target.value })}
            className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-xs"
          >
            {buyers.map((b) => (
              <option key={b.id} value={b.id}>
                Buyer: {b.organization || b.name} ({b.region})
              </option>
            ))}
          </select>
        )}
        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="text-[10px] text-ink-muted">Harga tetap ($/kg)</label>
            <input
              type="number"
              step="0.05"
              required
              value={form.fixedUnitPriceUsd}
              onChange={(e) => setForm({ ...form, fixedUnitPriceUsd: e.target.value })}
              className="w-full rounded-lg border border-border bg-canvas px-2 py-1.5 font-mono text-xs"
            />
          </div>
          <div>
            <label className="text-[10px] text-ink-muted">Volume (kg/thn)</label>
            <input
              type="number"
              min={50}
              required
              value={form.committedKgPerYear}
              onChange={(e) => setForm({ ...form, committedKgPerYear: e.target.value })}
              className="w-full rounded-lg border border-border bg-canvas px-2 py-1.5 font-mono text-xs"
            />
          </div>
          <div>
            <label className="text-[10px] text-ink-muted">Durasi (bln)</label>
            <input
              type="number"
              min={1}
              max={36}
              value={form.durationMonths}
              onChange={(e) => setForm({ ...form, durationMonths: e.target.value })}
              className="w-full rounded-lg border border-border bg-canvas px-2 py-1.5 font-mono text-xs"
            />
          </div>
        </div>
        <textarea
          rows={2}
          value={form.terms}
          onChange={(e) => setForm({ ...form, terms: e.target.value })}
          placeholder="Syarat tambahan kontrak (jadwal pengiriman, kualitas, dll.)"
          className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-xs"
        />
        <button
          type="submit"
          disabled={busy || !form.batchId}
          className="w-full rounded-lg bg-accent py-2 text-xs font-semibold text-white"
        >
          Kirim Proposal Kontrak
        </button>
      </form>

      <div className="space-y-3 rounded-xl border border-border bg-surface p-6 lg:col-span-7">
        <h3 className="text-base font-semibold text-ink">Daftar Kontrak ({contracts.length})</h3>
        {contracts.length === 0 ? (
          <p className="rounded-lg bg-canvas p-4 text-xs text-ink-secondary">Belum ada kontrak harga tetap.</p>
        ) : (
          contracts.map((c) => {
            const needMyApproval =
              (c.status === 'PENDING_SELLER' && me?.id === c.sellerId) ||
              (c.status === 'PENDING_BUYER' && me?.id === c.buyerId);
            return (
              <div key={c.id} className="rounded-xl border border-border bg-canvas p-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-mono font-bold text-ink">{c.contractNumber} · {c.batchTitle}</p>
                  <StatusBadge status={c.status} />
                </div>
                <p className="mt-1 text-ink-secondary">
                  {c.buyerName} ↔ {c.sellerName}
                </p>
                <p className="mt-1 font-mono font-bold text-accent">
                  Harga Terkunci: {formatUsd(c.fixedUnitPriceUsd)}/kg · {c.committedKgPerYear.toLocaleString('id-ID')} kg/thn
                </p>
                <p className="mt-1 text-[11px] text-ink-muted">
                  Berlaku: {c.startDate.slice(0, 10)} s.d. {c.endDate.slice(0, 10)} · {c.terms}
                </p>
                {needMyApproval && (
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => decide(c.id, 'APPROVE')}
                      className="inline-flex items-center gap-1 rounded-lg bg-accent px-3 py-1.5 text-[11px] font-semibold text-white"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Setujui &amp; Kunci Harga
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => decide(c.id, 'REJECT')}
                      className="rounded-lg border border-[#e7cbc6] bg-[#f7ebe9] px-3 py-1.5 text-[11px] font-semibold text-[#8a2f22]"
                    >
                      Tolak
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
