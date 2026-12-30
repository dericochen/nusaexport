'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Clock,
  FileDown,
  Handshake,
  Languages,
  Loader2,
  MessageSquare,
  RefreshCw,
  Send,
  ShieldAlert,
  ShoppingCart,
  Star,
  TicketPercent,
  Trash2,
  Upload,
} from 'lucide-react';
import { formatAiEngineLabel, SUPPORTED_CHAT_LANGS } from '@/lib/ai-labels';
import type { ChatMessage, ComplaintCategory, PurchaseOrder, SupplyContract, Voucher } from '@/lib/types';
import { useLang } from './LanguageProvider';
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
  const { t } = useLang();
  return (
    <div className="inline-flex flex-wrap items-center gap-1.5">
      <a
        href={`/guide?role=${role}`}
        className="inline-flex items-center gap-1.5 rounded-lg border border-accent/35 bg-accent-soft px-3 py-1.5 text-xs font-semibold text-accent hover:bg-accent hover:text-white transition-colors"
      >
        {role === 'seller' ? t('Panduan Bergambar Seller', 'Visual Seller Guide') : t('Panduan Bergambar Buyer', 'Visual Buyer Guide')}
      </a>
      <a
        href={`/api/guides/${role}`}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1.5 rounded-lg border border-caramel/50 bg-[#f2e4d0] px-3 py-1.5 text-xs font-semibold text-[#3f210e] hover:bg-[#e7d0ab]"
      >
        <FileDown className="h-3.5 w-3.5" />
        {role === 'seller' ? t('Unduh PDF Seller', 'Download Seller PDF') : t('Unduh PDF Buyer', 'Download Buyer PDF')}
      </a>
    </div>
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
  const { lang, t } = useLang();
  const [busy, setBusy] = useState(false);
  const [senderName, setSenderName] = useState(state.currentUser?.name || '');
  const [proofImg, setProofImg] = useState<string>('');
  const [showRefund, setShowRefund] = useState(false);
  const [complaintCategory, setComplaintCategory] = useState<ComplaintCategory>('DAMAGED_BEANS');
  const [requestedRefundUsd, setRequestedRefundUsd] = useState(String(order.totalUsd));
  const [refundReason, setRefundReason] = useState('');
  const [refundProof, setRefundProof] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewPhoto, setReviewPhoto] = useState('');
  const unreviewedAllocs = order.allocations.filter(
    (a) =>
      !(state.reviews || []).some(
        (r) => r.orderId === order.id && r.batchId === a.batchId && r.buyerId === state.currentUser?.id
      )
  );
  const [selectedReviewBatchId, setSelectedReviewBatchId] = useState(
    unreviewedAllocs[0]?.batchId || order.allocations[0]?.batchId || ''
  );

  const primarySellerId = order.allocations[0]?.supplierId;
  const seller = state.users.find((u) => u.id === primarySellerId);
  const canCancel =
    order.shipmentStage === 'PENDING' &&
    (order.paymentStatus || 'UNPAID') === 'UNPAID' &&
    order.status !== 'CANCELLED' &&
    order.status !== 'REJECTED';

  async function submitTransferProof(e: React.FormEvent) {
    e.preventDefault();
    if (!proofImg) return onFeedback('err', t('Unggah foto bukti transfer terlebih dahulu.', 'Please upload a bank transfer receipt first.'));
    setBusy(true);
    try {
      const res = await fetch(`/api/orders/${order.id}/payment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'SUBMIT_PROOF', proofImage: proofImg, senderName }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || t('Gagal mengirim bukti transfer', 'Failed to submit transfer proof'));
      onFeedback('ok', t('Bukti transfer tersimpan & dapat dilihat Seller serta Admin.', 'Transfer proof saved and shared with Seller and Admin.'));
      setProofImg('');
      await onChanged();
    } catch (err) {
      onFeedback('err', err instanceof Error ? err.message : t('Gagal', 'Failed'));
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
        body: JSON.stringify({ reason: lang === 'en' ? 'Cancelled by Buyer before packing' : 'Dibatalkan oleh Buyer sebelum packing' }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || t('Gagal membatalkan pesanan', 'Failed to cancel order'));
      onFeedback('ok', t('Pesanan berhasil dibatalkan dan stok dikembalikan.', 'Order cancelled and stock restored.'));
      await onChanged();
    } catch (err) {
      onFeedback('err', err instanceof Error ? err.message : t('Gagal', 'Failed'));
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
        body: JSON.stringify({
          action: 'REQUEST_REFUND',
          complaintCategory,
          requestedRefundUsd: Number(requestedRefundUsd) || order.totalUsd,
          reason: refundReason,
          mutationProofImage: refundProof,
        }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || t('Gagal mengajukan refund', 'Failed to submit refund request'));
      onFeedback('ok', t('Pengajuan refund dikirim ke Admin beserta bukti.', 'Refund request submitted to Admin with proof.'));
      setShowRefund(false);
      await onChanged();
    } catch (err) {
      onFeedback('err', err instanceof Error ? err.message : t('Gagal', 'Failed'));
    } finally {
      setBusy(false);
    }
  }

  async function handleReview(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const targetBatchId =
        unreviewedAllocs.some((a) => a.batchId === selectedReviewBatchId)
          ? selectedReviewBatchId
          : unreviewedAllocs[0]?.batchId || order.allocations[0]?.batchId;
      const res = await fetch(`/api/orders/${order.id}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rating,
          comment,
          batchId: targetBatchId,
          photoUrl: reviewPhoto || undefined,
        }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || t('Gagal mengirim ulasan', 'Failed to submit review'));
      onFeedback('ok', t('Terima kasih! Ulasan Anda sudah tampil di detail produk.', 'Thank you! Your review is now live on the product page.'));
      setComment('');
      setReviewPhoto('');
      await onChanged();
    } catch (err) {
      onFeedback('err', err instanceof Error ? err.message : t('Gagal', 'Failed'));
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
            {t('Harga Kontrak Terkunci', 'Locked Contract Price')}
          </span>
        )}
      </div>

      {/* Gate payment behind buyer review (Gate 1) AND seller stock confirmation (Gate 2) */}
      {order.status === 'AWAITING_EXPORTER' && (
        <div className="rounded-xl border border-caramel/35 bg-[#fdf6e7] px-3 py-2 text-[11px] text-[#5c3318]">
          <strong>{t('Langkah selanjutnya:', 'Next step:')}</strong>{' '}
          {t(
            'periksa alamat lengkap, pelabuhan/kurir tujuan, dan estimasi biaya di atas. Formulir pembayaran baru dibuka setelah pesanan dan stok penjual dikonfirmasi.',
            'review your full address, destination port/carrier, route steps, and cost estimate above. Payment unlocks once both you and the seller confirm stock.'
          )}
        </div>
      )}
      {order.status === 'AWAITING_SUPPLIERS' && (
        <div className="rounded-xl border border-border bg-surface px-3 py-2 text-[11px] text-ink-secondary">
          {t(
            'Menunggu penjual mengonfirmasi ketersediaan stok. Formulir transfer bank akan muncul otomatis setelah stok disetujui.',
            'Waiting for the seller to confirm stock availability. The bank transfer form will appear automatically once approved.'
          )}
        </div>
      )}

      {/* Bank Transfer Instructions & Upload Proof (only after order & seller stock are confirmed) */}
      {['APPROVED_READY', 'EXPORTED'].includes(order.status) && !order.paymentProof && (
        <form onSubmit={submitTransferProof} className="space-y-2 rounded-xl border border-caramel/40 bg-[#fdf6e7] p-3">
          <p className="font-bold text-[#3f210e]">
            {t('Pembayaran Transfer Bank', 'Bank Transfer Payment')} · Total {formatIdr(order.totalIdr)} ({formatUsd(order.totalUsd)})
          </p>
          <p className="text-[11px] text-[#5c3318]">
            {order.allocations.length > 1
              ? t(
                  `Pesanan lintas ${order.allocations.length} penjual — transfer sesuai alokasi rekening masing-masing Seller atau konsolidasi:`,
                  `Multi-seller order (${order.allocations.length} sellers) — transfer per seller allocation below:`
                )
              : t('Rekening Seller:', 'Seller Bank Account:')}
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
                  {s?.bankName || 'BCA'} · <strong className="font-mono">{s?.bankAccountNo || t('(menunggu Seller isi rekening)', '(awaiting Seller bank account)')}</strong>{' '}
                  {t('a.n.', 'acct.')} <strong>{s?.bankAccountName || s?.organization || 'Seller'}</strong> ({formatUsd(subUsd)})
                </div>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={senderName}
              onChange={(e) => setSenderName(e.target.value)}
              placeholder={t('Nama pengirim di rekening', 'Sender account name')}
              className="flex-1 min-w-[160px] rounded-lg border border-border bg-white px-2.5 py-1.5 text-xs"
            />
            <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-dashed border-caramel bg-white px-3 py-1.5 text-[11px] font-semibold text-[#5c3318]">
              <Upload className="h-3.5 w-3.5" />
              {proofImg ? t('Bukti siap ✓', 'Receipt ready ✓') : t('Unggah bukti TF', 'Upload receipt')}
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
                    onFeedback('err', err instanceof Error ? err.message : t('Gagal baca gambar', 'Failed to read image'));
                  }
                }}
              />
            </label>
            <button
              type="submit"
              disabled={busy || !proofImg}
              className="rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
            >
              {t('Kirim Bukti Transfer', 'Submit Transfer Proof')}
            </button>
          </div>
        </form>
      )}

      {order.paymentProof && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-surface p-2.5">
          <img
            src={order.paymentProof.proofImage}
            alt={t('Bukti Transfer', 'Transfer Receipt')}
            className="h-14 w-20 rounded-md border border-border object-cover"
          />
          <div className="text-[11px]">
            <p className="font-bold text-ink">
              {t('Bukti Transfer Terkirim', 'Transfer Proof Submitted')} ({order.paymentProof.bankName})
            </p>
            <p className="font-mono text-ink-muted">
              {t('Waktu sistem:', 'System timestamp:')}{' '}
              {new Date(order.paymentProof.paidAt).toLocaleString(lang === 'en' ? 'en-US' : 'id-ID')}
            </p>
            {order.dispute?.adminNote && (
              <p className="mt-0.5 text-[#5c3318]">
                {t('Keputusan Admin:', 'Admin Decision:')} {order.dispute.adminNote}
              </p>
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
            {t('Batalkan Pesanan', 'Cancel Order')}
          </button>
        ) : order.status !== 'CANCELLED' && order.status !== 'REJECTED' ? (
          <span className="text-[11px] text-ink-muted">
            {t(
              'Pembatalan terkunci karena Seller sudah mulai packing/pengiriman.',
              'Cancellation locked because Seller has started packing/shipping.'
            )}
          </span>
        ) : null}

        {order.paymentProof && order.status !== 'CANCELLED' && order.paymentStatus !== 'REFUND_REQUESTED' && (
          <button
            type="button"
            onClick={() => setShowRefund((v) => !v)}
            className="rounded-lg border border-border bg-surface px-3 py-1.5 text-[11px] font-semibold text-ink-secondary hover:border-caramel"
          >
            {t('Ajukan Refund', 'Request Refund')}
          </button>
        )}
      </div>

      {showRefund && (
        <form onSubmit={handleRefund} className="space-y-2 rounded-xl border border-[#e7cbc6] bg-[#f9ebe9] p-3">
          <p className="font-bold text-[#8a2f22]">
            {t('Form Komplain Barang & Pengajuan Refund (Wajib Bukti ke Admin)', 'Quality Complaint & Refund Request (Evidence Required for Admin)')}
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div>
              <label className="mb-0.5 block text-[10px] font-semibold text-[#7f2016]">
                {t('Kategori Kendala', 'Issue Category')}
              </label>
              <select
                value={complaintCategory}
                onChange={(e) => setComplaintCategory(e.target.value as ComplaintCategory)}
                className="w-full rounded-lg border border-border bg-white px-2.5 py-1.5 text-xs"
              >
                <option value="DAMAGED_BEANS">{t('Kopi Rusak / Berjamur / Basah', 'Damaged / Moldy / Wet Beans')}</option>
                <option value="WEIGHT_SHORTAGE">{t('Berat Kurang / Susut Tidak Wajar', 'Weight Shortage')}</option>
                <option value="WRONG_VARIETY">{t('Salah Varietas / Salah Produk', 'Wrong Variety / Wrong Item')}</option>
                <option value="QUALITY_MISMATCH">{t('Kualitas / Kadar Air Tidak Sesuai', 'Quality / Moisture Mismatch')}</option>
                <option value="NOT_RECEIVED">{t('Barang Belum Tiba / Kendala Dana', 'Not Received / Payment Issue')}</option>
                <option value="OTHER">{t('Lainnya', 'Other')}</option>
              </select>
            </div>
            <div>
              <label className="mb-0.5 block text-[10px] font-semibold text-[#7f2016]">
                {t(`Nominal Klaim Refund (maks. $${order.totalUsd})`, `Refund Claim USD (max $${order.totalUsd})`)}
              </label>
              <input
                type="number"
                step="0.01"
                min={1}
                max={order.totalUsd}
                value={requestedRefundUsd}
                onChange={(e) => setRequestedRefundUsd(e.target.value)}
                className="w-full rounded-lg border border-border bg-white px-2.5 py-1.5 font-mono text-xs"
              />
            </div>
          </div>
          <textarea
            required
            rows={2}
            value={refundReason}
            onChange={(e) => setRefundReason(e.target.value)}
            placeholder={t('Jelaskan detail kendala / kondisi karung & biji kopi...', 'Describe the issue, bean condition, or shortage...')}
            className="w-full rounded-lg border border-border bg-white px-2.5 py-1.5 text-xs"
          />
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-dashed border-[#9b2c20] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#8a2f22]">
              <Upload className="h-3.5 w-3.5" />
              {refundProof ? t('Foto bukti siap ✓', 'Proof image ready ✓') : t('Unggah foto unboxing/mutasi', 'Upload unboxing/statement photo')}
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
                    onFeedback('err', err instanceof Error ? err.message : t('Gagal baca gambar', 'Failed to read image'));
                  }
                }}
              />
            </label>
            <button
              type="submit"
              disabled={busy || !refundProof}
              className="rounded-lg bg-[#9b2c20] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
            >
              {t('Kirim Komplain/Refund ke Admin', 'Send Claim to Admin')}
            </button>
          </div>
        </form>
      )}

      {/* Multi-Product Review Form after DELIVERED (allows rating every batch + optional photo) */}
      {order.shipmentStage === 'DELIVERED' && unreviewedAllocs.length > 0 && (
        <form onSubmit={handleReview} className="space-y-2 rounded-xl border border-accent/30 bg-accent-soft/60 p-3">
          <p className="flex items-center gap-1.5 font-bold text-accent">
            <Star className="h-3.5 w-3.5 fill-caramel text-caramel" />{' '}
            {t('Beri Ulasan & Rating Produk', 'Rate & Review Product')} ({unreviewedAllocs.length})
          </p>
          {unreviewedAllocs.length > 1 && (
            <select
              value={selectedReviewBatchId}
              onChange={(e) => setSelectedReviewBatchId(e.target.value)}
              className="w-full rounded-lg border border-border bg-white px-2.5 py-1.5 text-xs"
            >
              {unreviewedAllocs.map((a) => (
                <option key={a.batchId} value={a.batchId}>
                  {a.supplierName} ({a.allocatedKg} kg)
                </option>
              ))}
            </select>
          )}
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
            placeholder={t('Ceritakan kualitas biji kopi & kecepatan pengiriman...', 'Share bean quality & delivery experience...')}
            className="w-full rounded-lg border border-border bg-white px-2.5 py-1.5 text-xs"
          />
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-dashed border-accent bg-white px-2.5 py-1.5 text-[11px] font-semibold text-accent">
              <Upload className="h-3.5 w-3.5" />
              {reviewPhoto ? t('Foto produk siap ✓', 'Photo ready ✓') : t('Foto kopi (opsional)', 'Photo (optional)')}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  try {
                    setReviewPhoto(await compressProofImage(f));
                  } catch (err) {
                    onFeedback('err', err instanceof Error ? err.message : t('Gagal baca gambar', 'Failed to read image'));
                  }
                }}
              />
            </label>
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-white"
            >
              {t('Kirim Ulasan', 'Submit Review')}
            </button>
          </div>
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
  const { lang, t } = useLang();
  const [busy, setBusy] = useState(false);
  const [openDispute, setOpenDispute] = useState(false);
  const [reason, setReason] = useState('');
  const [mutationImg, setMutationImg] = useState('');

  if (!order.paymentProof) {
    return (
      <p className="mt-2 rounded-lg bg-canvas px-3 py-1.5 text-[11px] text-ink-muted">
        {t('Menunggu Buyer mengunggah bukti transfer.', 'Waiting for Buyer to upload bank transfer proof.')}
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
      if (!res.ok) throw new Error(d.error || t('Gagal', 'Failed'));
      onFeedback('ok', t('Dana transfer dikonfirmasi masuk.', 'Bank transfer confirmed received.'));
      await onChanged();
    } catch (err) {
      onFeedback('err', err instanceof Error ? err.message : t('Gagal', 'Failed'));
    } finally {
      setBusy(false);
    }
  }

  async function submitDispute(e: React.FormEvent) {
    e.preventDefault();
    if (!mutationImg) {
      return onFeedback(
        'err',
        t(
          'Wajib unggah bukti mutasi rekening bank sebelum melapor ke Admin.',
          'You must upload your bank statement proof before reporting to Admin.'
        )
      );
    }
    setBusy(true);
    try {
      const res = await fetch(`/api/orders/${order.id}/payment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'DISPUTE_NOT_RECEIVED', reason, mutationProofImage: mutationImg }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || t('Gagal', 'Failed'));
      onFeedback(
        'ok',
        t(
          'Laporan & bukti mutasi rekening berhasil dikirim ke Admin untuk diperiksa.',
          'Dispute report & bank statement sent to Admin for review.'
        )
      );
      setOpenDispute(false);
      await onChanged();
    } catch (err) {
      onFeedback('err', err instanceof Error ? err.message : t('Gagal', 'Failed'));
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
            alt={t('Bukti TF Buyer', 'Buyer Transfer Proof')}
            className="h-14 w-20 rounded border border-border object-cover"
          />
          <div>
            <p className="font-bold text-ink">
              {t('Bukti Transfer dari', 'Transfer Proof from')} {order.paymentProof.senderName || order.buyerName}
            </p>
            <p className="font-mono text-[11px] text-ink-secondary">
              {formatIdr(order.paymentProof.amountIdr)} · {paidDate.toLocaleDateString(lang === 'en' ? 'en-US' : 'id-ID')}{' '}
              {paidDate.toLocaleTimeString(lang === 'en' ? 'en-US' : 'id-ID', { hour: '2-digit', minute: '2-digit' })}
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
              {t('Dana Masuk ✓', 'Funds Received ✓')}
            </button>
            <button
              type="button"
              onClick={() => setOpenDispute((v) => !v)}
              className="rounded-lg border border-[#9b2c20] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#9b2c20]"
            >
              {t('Dana Belum Masuk (Wajib Bukti)', 'Funds Not Received (Proof Required)')}
            </button>
          </div>
        )}
      </div>

      {openDispute && (
        <form onSubmit={submitDispute} className="space-y-2 border-t border-caramel/40 pt-2.5">
          <p className="flex items-center gap-1.5 font-bold text-[#8a2f22]">
            <ShieldAlert className="h-4 w-4" />{' '}
            {t('Form Sanggahan Dana Belum Masuk (Otomatis ke Admin)', 'Unreceived Funds Dispute Form (Sent to Admin)')}
          </p>
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div className="rounded bg-white px-2.5 py-1.5">
              <span className="text-ink-muted">{t('Tanggal TX (otomatis sistem):', 'TX Date (system):')} </span>
              <span className="font-mono font-bold">{paidDate.toISOString().slice(0, 10)}</span>
            </div>
            <div className="rounded bg-white px-2.5 py-1.5">
              <span className="text-ink-muted">{t('Jam TX (otomatis sistem):', 'TX Time (system):')} </span>
              <span className="font-mono font-bold">{paidDate.toISOString().slice(11, 16)} UTC</span>
            </div>
          </div>
          <textarea
            required
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={t('Jelaskan hasil pengecekan mutasi rekening Anda...', 'Describe what your bank statement shows...')}
            className="w-full rounded-lg border border-border bg-white px-2.5 py-1.5 text-xs"
          />
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-dashed border-[#9b2c20] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#9b2c20]">
              <Upload className="h-3.5 w-3.5" />
              {mutationImg ? t('Mutasi rekening siap ✓', 'Bank statement ready ✓') : t('Unggah Bukti Mutasi Rekening', 'Upload Bank Statement Proof')}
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
                    onFeedback('err', err instanceof Error ? err.message : t('Gagal', 'Failed'));
                  }
                }}
              />
            </label>
            <button
              type="submit"
              disabled={busy || !mutationImg}
              className="rounded-lg bg-[#9b2c20] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
            >
              {t('Kirim ke Admin', 'Submit to Admin')}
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
  const { t } = useLang();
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
      if (!res.ok) throw new Error(d.error || t('Gagal', 'Failed'));
      onFeedback(
        'ok',
        action === 'ADMIN_APPROVE_PAYMENT'
          ? t('Pembayaran dinyatakan sah.', 'Payment marked as verified.')
          : t('Refund disetujui.', 'Refund approved.')
      );
      await onChanged();
    } catch (err) {
      onFeedback('err', err instanceof Error ? err.message : t('Gagal', 'Failed'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-xl border border-border bg-surface p-6">
      <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
        <AlertTriangle className="h-4 w-4 text-[#9b2c20]" />{' '}
        {t('Pusat Pemeriksaan Bukti Transfer & Refund', 'Transfer Proof & Refund Resolution Center')} ({disputes.length})
      </h2>
      {disputes.length === 0 ? (
        <p className="mt-3 rounded-lg bg-canvas p-4 text-xs text-ink-secondary">
          {t('Tidak ada sengketa pembayaran atau pengajuan refund terbuka.', 'No open payment disputes or refund requests.')}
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
                {t('Pelapor:', 'Reporter:')} <strong>{o.dispute?.raisedByName}</strong> ({o.dispute?.raisedByRole}) · Tx:{' '}
                <span className="font-mono">{o.dispute?.transactionDate} {o.dispute?.transactionTime}</span>
              </p>
              <p className="mt-1 font-medium text-[#7f2016]">
                {t('Alasan:', 'Reason:')} {o.dispute?.reason}
              </p>

              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-border bg-white p-2">
                  <p className="mb-1 text-[10px] font-bold uppercase text-ink-muted">
                    {t('Bukti Transfer Buyer', 'Buyer Transfer Proof')}
                  </p>
                  {o.paymentProof?.proofImage && (
                    <img src={o.paymentProof.proofImage} alt={t('Bukti Buyer', 'Buyer Proof')} className="h-40 w-full rounded object-contain bg-canvas" />
                  )}
                </div>
                <div className="rounded-lg border border-border bg-white p-2">
                  <p className="mb-1 text-[10px] font-bold uppercase text-ink-muted">
                    {t('Bukti Mutasi / Foto Pelapor', 'Reporter Bank Statement / Photo')}
                  </p>
                  {o.dispute?.mutationProofImage && (
                    <img src={o.dispute.mutationProofImage} alt={t('Bukti Mutasi', 'Statement Proof')} className="h-40 w-full rounded object-contain bg-canvas" />
                  )}
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <input
                  value={note[o.id] || ''}
                  onChange={(e) => setNote({ ...note, [o.id]: e.target.value })}
                  placeholder={t('Catatan keputusan Admin...', 'Admin decision note...')}
                  className="flex-1 min-w-[180px] rounded-lg border border-border bg-white px-2.5 py-1.5 text-xs"
                />
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => resolve(o.id, 'ADMIN_APPROVE_PAYMENT')}
                  className="rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-white"
                >
                  {t('Transfer Sah (Lanjut Kirim)', 'Approve Transfer (Proceed)')}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => resolve(o.id, 'ADMIN_RESOLVE_REFUND')}
                  className="rounded-lg bg-[#9b2c20] px-3 py-1.5 text-xs font-semibold text-white"
                >
                  {t('Setujui Refund Buyer', 'Approve Buyer Refund')}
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
  const { t } = useLang();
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
      if (!res.ok) throw new Error(d.error || t('Gagal membuat voucher', 'Failed to create voucher'));
      onFeedback(
        'ok',
        t(
          `Voucher ${d.voucher.code} berhasil dibuat (aman dari pemakaian ganda bersamaan).`,
          `Voucher ${d.voucher.code} created with simultaneous-checkout protection.`
        )
      );
      setForm({ ...form, code: '', description: '' });
      await load();
    } catch (err) {
      onFeedback('err', err instanceof Error ? err.message : t('Gagal', 'Failed'));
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
          <TicketPercent className="h-4 w-4 text-accent" /> {t('Buat Voucher Nego Buyer', 'Create Buyer Negotiation Voucher')}
        </h2>
        <p className="text-xs text-ink-secondary">
          {t(
            'Jika diset 1× pakai dan 2 pembeli checkout bersamaan, sistem otomatis menolak salah satunya.',
            'If set to 1 use and 2 buyers check out at the exact same moment, the system automatically rejects the second one.'
          )}
        </p>
        <input
          required
          value={form.code}
          onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
          placeholder={t('Kode voucher (cth: NEGO-LUKAS1)', 'Voucher code (e.g., NEGO-LUKAS1)')}
          className="w-full rounded-lg border border-border bg-canvas px-3 py-2 font-mono text-xs uppercase"
        />
        <input
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          placeholder={t('Keterangan singkat (opsional)', 'Short note (optional)')}
          className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-xs"
        />
        <div className="grid grid-cols-2 gap-2">
          <select
            value={form.discountType}
            onChange={(e) => setForm({ ...form, discountType: e.target.value as 'PERCENT' | 'FIXED_USD' })}
            className="rounded-lg border border-border bg-canvas px-2.5 py-2 text-xs"
          >
            <option value="PERCENT">{t('Persen (%)', 'Percent (%)')}</option>
            <option value="FIXED_USD">{t('Potongan Tetap ($ USD)', 'Fixed Discount ($ USD)')}</option>
          </select>
          <input
            type="number"
            step="0.5"
            required
            value={form.discountValue}
            onChange={(e) => setForm({ ...form, discountValue: e.target.value })}
            placeholder={t('Nilai diskon', 'Discount value')}
            className="rounded-lg border border-border bg-canvas px-2.5 py-2 font-mono text-xs"
          />
          <div>
            <label className="text-[10px] text-ink-muted">{t('Maks. pemakaian', 'Max total uses')}</label>
            <input
              type="number"
              min={1}
              value={form.maxUses}
              onChange={(e) => setForm({ ...form, maxUses: e.target.value })}
              className="w-full rounded-lg border border-border bg-canvas px-2.5 py-1.5 font-mono text-xs"
            />
          </div>
          <div>
            <label className="text-[10px] text-ink-muted">{t('Maks. user unik', 'Max unique buyers')}</label>
            <input
              type="number"
              min={1}
              value={form.maxUsers}
              onChange={(e) => setForm({ ...form, maxUsers: e.target.value })}
              className="w-full rounded-lg border border-border bg-canvas px-2.5 py-1.5 font-mono text-xs"
            />
          </div>
          <div>
            <label className="text-[10px] text-ink-muted">{t('Min. berat (kg)', 'Min. weight (kg)')}</label>
            <input
              type="number"
              min={1}
              value={form.minQtyKg}
              onChange={(e) => setForm({ ...form, minQtyKg: e.target.value })}
              className="w-full rounded-lg border border-border bg-canvas px-2.5 py-1.5 font-mono text-xs"
            />
          </div>
          <div>
            <label className="text-[10px] text-ink-muted">{t('Masa berlaku (hari)', 'Valid for (days)')}</label>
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
          {t('Terbitkan Voucher', 'Issue Voucher')}
        </button>
      </form>

      <div className="space-y-3 rounded-xl border border-border bg-surface p-6 lg:col-span-7">
        <h3 className="text-base font-semibold text-ink">
          {t('Voucher Aktif', 'Active Vouchers')} ({vouchers.length})
        </h3>
        {vouchers.length === 0 ? (
          <p className="rounded-lg bg-canvas p-4 text-xs text-ink-secondary">
            {t('Belum ada voucher dibuat.', 'No vouchers created yet.')}
          </p>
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
                  {t('Terpakai', 'Used')} {v.usedCount}/{v.maxUses} · {t('Maks.', 'Max')} {v.maxUsers} {t('user', 'buyers')} · Min. {v.minQtyKg || 1} kg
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

/** Buyer <-> Seller Chat with automatic AI language detection & live on-demand translation */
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
  const { lang, setLang, t } = useLang();
  const me = state.currentUser;
  const isSeller = me?.role === 'supplier' || me?.role === 'farmer';
  const [threads, setThreads] = useState<
    Array<{
      partnerId: string;
      partnerName: string;
      partnerOrg: string;
      partnerLang?: string;
      lastMessage: string;
      lastMessageTranslated?: string;
      lastAt: string;
      count: number;
      unreadCount?: number;
    }>
  >([]);
  const [threadsLoaded, setThreadsLoaded] = useState(false);
  const [partnerId, setPartnerId] = useState(initialPartnerId || '');
  const [activePartnerStoreHours, setActivePartnerStoreHours] = useState<string | null>(null);
  const [activePartnerAiAutoReply, setActivePartnerAiAutoReply] = useState<boolean>(false);
  const [attachedBatchId, setAttachedBatchId] = useState<string | undefined>(initialBatchId);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState(initialDraft || '');
  const [busy, setBusy] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);
  // Target language for reading incoming chat messages: stays synced with navbar ID/EN toggle,
  // while allowing any of the 10 supported trade languages when picked in the chat dropdown.
  const [customTarget, setCustomTarget] = useState<{ code: string; baseUiLang: string } | null>(null);
  const targetLang = customTarget && customTarget.baseUiLang === lang ? customTarget.code : lang;

  const [liveTranslations, setLiveTranslations] = useState<
    Record<
      string,
      {
        detectedLang: string;
        translatedText: string;
        translatedToLang: string;
        engine: string;
        error?: string;
      }
    >
  >({});
  const [translatingIds, setTranslatingIds] = useState<Record<string, boolean>>({});
  const [translateError, setTranslateError] = useState<string | null>(null);
  const attemptedAutoKeysRef = React.useRef<Set<string>>(new Set());

  const attachedBatch = attachedBatchId
    ? state.processedBatches.find((b) => b.id === attachedBatchId) || null
    : null;
  const quickQuestions = isSeller
    ? [
        t('Stok siap kirim minggu ini.', 'Stock is ready to ship this week.'),
        t('Untuk order grosir tersedia diskon tambahan.', 'Extra bulk discounts are available for wholesale orders.'),
        t('Silakan ajukan langganan pasokan rutin jika ingin harga tetap.', 'Feel free to set up a recurring supply plan for steady pricing.'),
      ]
    : [
        t('Halo, apakah stok ini masih tersedia?', 'Hi, is this coffee stock still available?'),
        t('Jam operasional & alamat toko di mana?', 'What are your store hours and address?'),
        t('Apakah ada voucher atau diskon grosir?', 'Are there any active vouchers or wholesale discounts?'),
      ];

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
          partnerLang: targetUser.preferredLang || 'id',
          lastMessage: lang === 'en' ? 'New conversation' : 'Percakapan baru',
          lastAt: '',
          count: 0,
        });
      }
    }
    return list;
  }, [threads, initialPartnerId, state.users, lang]);

  const loadThreadsAndMsgs = useCallback(async (activeId?: string) => {
    const qs = activeId ? `?partnerId=${encodeURIComponent(activeId)}` : '';
    const res = await fetch(`/api/chat${qs}`, { cache: 'no-store' });
    if (res.ok) {
      const d = await res.json();
      setThreads(d.threads || []);
      setActivePartnerStoreHours(d.activePartnerStoreHours || null);
      setActivePartnerAiAutoReply(Boolean(d.activePartnerAiAutoReply));
      if (activeId) {
        setMessages(d.messages || []);
      } else {
        setMessages([]);
      }
    }
    setThreadsLoaded(true);
  }, []);

  // Live on-demand translation helper (supports batch auto-translate & single-message retry)
  const requestLiveTranslations = useCallback(
    async (messageIds: string[], langCode: string, force = false) => {
      if (messageIds.length === 0) return;
      setTranslatingIds((prev) => {
        const next = { ...prev };
        for (const id of messageIds) next[id] = true;
        return next;
      });
      setTranslateError(null);
      try {
        const res = await fetch('/api/chat/translate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messageIds, targetLang: langCode, force }),
        });
        const d = await res.json();
        if (!res.ok) {
          const msg = d.error || t('Gagal menerjemahkan pesan.', 'Failed to translate messages.');
          setTranslateError(msg);
          return;
        }
        const map = (d.translations || {}) as Record<
          string,
          { detectedLang: string; translatedText: string; translatedToLang: string; engine: string; error?: string }
        >;
        setLiveTranslations((prev) => {
          const next = { ...prev };
          for (const [mid, tr] of Object.entries(map)) {
            next[`${mid}::${langCode}`] = tr;
          }
          return next;
        });
        if (d.error) setTranslateError(d.error);
      } catch (err) {
        setTranslateError(
          err instanceof Error
            ? err.message
            : t('Koneksi ke layanan terjemahan AI gagal.', 'Connection to AI translation service failed.')
        );
      } finally {
        setTranslatingIds((prev) => {
          const next = { ...prev };
          for (const id of messageIds) delete next[id];
          return next;
        });
      }
    },
    [t]
  );

  // When user switches chat target language right inside Chat header:
  // if ID/EN, also sync LanguageProvider + account preferredLang in Supabase so partner's future messages translate automatically!
  async function handleChangeTargetLang(nextLang: string) {
    setShowOriginal(false);
    setTranslateError(null);
    if (nextLang === 'id' || nextLang === 'en') {
      setCustomTarget(null);
      if (nextLang !== lang) setLang(nextLang);
      fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ preferredLang: nextLang }),
      }).catch(() => {});
    } else {
      setCustomTarget({ code: nextLang, baseUiLang: lang });
    }
  }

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
    const poll = () => {
      const qs = partnerId ? `?partnerId=${encodeURIComponent(partnerId)}` : '';
      fetch(`/api/chat${qs}`, { cache: 'no-store' })
        .then((res) => (res.ok ? res.json() : null))
        .then((d) => {
          if (cancelled || !d) return;
          const serverThreads = (d.threads || []) as typeof threads;
          setThreads(serverThreads);
          setActivePartnerStoreHours(d.activePartnerStoreHours || null);
          setActivePartnerAiAutoReply(Boolean(d.activePartnerAiAutoReply));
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
    };
    poll();
    // Auto-poll every 5 seconds for live chat updates without manual refresh
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') poll();
    }, 5_000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [partnerId]);

  // Automatically translate incoming messages (and failed passthroughs) into viewer's targetLang!
  useEffect(() => {
    if (showOriginal || messages.length === 0 || !me?.id) return;
    const needed = messages
      .filter((m) => {
        const key = `${m.id}::${targetLang}`;
        if (liveTranslations[key] || attemptedAutoKeysRef.current.has(key)) return false;
        const isIncoming = m.senderId !== me.id;
        if (!isIncoming) return false;
        const dbMatchesTarget =
          Boolean(m.translatedText) &&
          m.translatedToLang === targetLang &&
          m.translationEngine &&
          m.translationEngine !== 'passthrough';
        return !dbMatchesTarget;
      })
      .map((m) => m.id);

    if (needed.length === 0) return;
    for (const id of needed) attemptedAutoKeysRef.current.add(`${id}::${targetLang}`);
    const timer = window.setTimeout(() => {
      requestLiveTranslations(needed, targetLang, false);
    }, 50);
    return () => window.clearTimeout(timer);
  }, [messages, targetLang, showOriginal, me?.id, liveTranslations, requestLiveTranslations]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim() || !partnerId) return;
    setBusy(true);
    setTranslateError(null);
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ recipientId: partnerId, text, batchId: attachedBatchId }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || t('Gagal mengirim pesan', 'Failed to send message'));
      if (d.translationError) {
        setTranslateError(d.translationError);
      }
      setText('');
      await loadThreadsAndMsgs(partnerId);
    } catch (err) {
      onFeedback('err', err instanceof Error ? err.message : t('Gagal', 'Failed'));
    } finally {
      setBusy(false);
    }
  }

  const isAnyTranslating = Object.keys(translatingIds).length > 0;

  return (
    <section className="rounded-xl border border-border bg-surface p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
            <MessageSquare className="h-4 w-4 text-accent" /> {t('Chat Toko & Asisten NusaAI', 'Store Chat & NusaAI Assistant')}
          </h2>
          <p className="mt-0.5 text-xs text-ink-secondary">
            {t(
              `NusaAI otomatis menerjemahkan pesan ke bahasa pilihan Anda (${targetLang.toUpperCase()}) & membantu menjawab info stok/harga khusus toko terkait.`,
              `NusaAI automatically translates messages into your language (${targetLang.toUpperCase()}) & helps answer store-specific stock/price questions.`
            )}
          </p>
          {!isSeller && activePartnerAiAutoReply && partnerId && (
            <div className="mt-2 inline-flex flex-wrap items-center gap-2 rounded-lg border border-accent/25 bg-accent-soft/60 px-2.5 py-1 text-[11px] text-accent">
              <span className="inline-flex items-center gap-1 font-semibold">
                <Bot className="h-3.5 w-3.5" /> {t('Asisten NusaAI Toko Aktif', 'Store NusaAI Assistant Active')}
              </span>
              {activePartnerStoreHours && (
                <span className="inline-flex items-center gap-1 text-ink-secondary">
                  <Clock className="h-3 w-3" /> {activePartnerStoreHours}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-1.5 rounded-lg border border-caramel/40 bg-[#fdf6e7] px-2.5 py-1.5 text-[11px] font-semibold text-[#5c3318]">
            <Languages className="h-3.5 w-3.5 text-caramel" />
            <span>{t('Terjemahkan ke:', 'Translate to:')}</span>
            <select
              value={targetLang}
              onChange={(e) => handleChangeTargetLang(e.target.value)}
              aria-label={t('Pilih bahasa terjemahan chat', 'Select chat translation language')}
              className="rounded border border-caramel/30 bg-white px-1.5 py-0.5 text-[11px] font-bold text-[#1c1009] focus:border-accent focus:outline-none"
            >
              {SUPPORTED_CHAT_LANGS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {lang === 'en' ? opt.labelEn : opt.labelId}
                </option>
              ))}
            </select>
          </label>

          {visibleThreads.length > 0 && (
            <button
              type="button"
              onClick={() => setShowOriginal((v) => !v)}
              className="inline-flex items-center gap-1 rounded-lg border border-border bg-canvas px-3 py-1.5 text-[11px] font-semibold hover:border-caramel"
            >
              {showOriginal ? t('Tampilkan Terjemahan', 'Show Translated') : t('Tampilkan Asli', 'Show Original')}
            </button>
          )}

          {messages.length > 0 && (
            <button
              type="button"
              disabled={isAnyTranslating}
              onClick={() => {
                setShowOriginal(false);
                const ids = messages.map((m) => m.id);
                for (const id of ids) attemptedAutoKeysRef.current.delete(`${id}::${targetLang}`);
                requestLiveTranslations(ids, targetLang, true);
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-accent/35 bg-accent-soft px-2.5 py-1.5 text-[11px] font-semibold text-accent hover:bg-accent hover:text-white disabled:opacity-50"
            >
              {isAnyTranslating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
              {t('Terjemahkan Semua', 'Translate All')}
            </button>
          )}
        </div>
      </div>

      {translateError && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-caramel/50 bg-[#fdf6e7] px-3 py-2 text-xs text-[#6c3c13]">
          <span className="flex items-center gap-1.5">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-caramel" />
            {translateError}
          </span>
          {messages.length > 0 && (
            <button
              type="button"
              disabled={isAnyTranslating}
              onClick={() =>
                requestLiveTranslations(
                  messages.map((m) => m.id),
                  targetLang,
                  true
                )
              }
              className="rounded bg-caramel px-2.5 py-1 text-[11px] font-semibold text-white hover:opacity-90"
            >
              {t('Coba Terjemahkan Lagi', 'Retry Translation')}
            </button>
          )}
        </div>
      )}

      {!threadsLoaded ? (
        <div className="mt-4 rounded-xl border border-border bg-canvas p-8 text-center text-xs text-ink-muted">
          {t('Memuat percakapan...', 'Loading conversations...')}
        </div>
      ) : visibleThreads.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-border bg-canvas p-10 text-center">
          <MessageSquare className="mx-auto h-7 w-7 text-ink-muted" />
          <p className="mt-2 text-sm font-semibold text-ink">{t('Belum ada percakapan', 'No conversations yet')}</p>
          <p className="mx-auto mt-1 max-w-md text-xs text-ink-secondary">
            {isSeller
              ? t(
                  'Daftar chat akan muncul otomatis saat ada pembeli yang mengirim pesan dari produk atau toko Anda.',
                  'Conversations appear automatically whenever a buyer messages you from your coffee listing or storefront.'
                )
              : t(
                  'Seperti di Shopee & TikTok Shop, mulai chat langsung dari halaman produk atau toko penjual di Katalog.',
                  'Start a chat directly from any coffee listing or seller storefront in the Marketplace.'
                )}
          </p>
          {!isSeller && (
            <a
              href="/marketplace"
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-white hover:bg-accent-hover"
            >
              {t('Buka Katalog Kopi →', 'Browse Coffee Catalog →')}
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
                onClick={() => {
                  setPartnerId(th.partnerId);
                }}
                className={`block w-full rounded-lg border px-3 py-2 text-left text-xs ${
                  partnerId === th.partnerId ? 'border-accent bg-accent-soft font-bold' : 'border-border bg-canvas'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate">{th.partnerOrg || th.partnerName}</p>
                  <div className="flex shrink-0 items-center gap-1">
                    {th.partnerLang && (
                      <span className="rounded bg-[#f2e4d0] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-[#5c3318]">
                        {th.partnerLang}
                      </span>
                    )}
                    {th.unreadCount && th.unreadCount > 0 ? (
                      <span className="rounded-full bg-[#b93222] px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                        {th.unreadCount}
                      </span>
                    ) : null}
                    {th.count > 0 && (
                      <span className="rounded bg-surface px-1.5 py-0.5 font-mono text-[10px] font-normal text-ink-muted">
                        {th.count}
                      </span>
                    )}
                  </div>
                </div>
                <p className="truncate text-[10px] font-normal text-ink-muted">
                  {!showOriginal && th.lastMessageTranslated ? th.lastMessageTranslated : th.lastMessage}
                </p>
              </button>
            ))}
          </div>

          <div className="flex flex-col rounded-xl border border-border bg-canvas lg:col-span-8">
            <div className="h-80 space-y-2.5 overflow-y-auto p-4">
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
                        {formatUsd(attachedBatch.unitPriceUsd)}/kg · {t('Stok', 'Stock')}{' '}
                        {attachedBatch.availableKg.toLocaleString(lang === 'en' ? 'en-US' : 'id-ID')} kg
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAttachedBatchId(undefined)}
                    className="shrink-0 text-[11px] font-semibold text-ink-muted hover:text-ink"
                  >
                    {t('Tutup', 'Close')}
                  </button>
                </div>
              )}
              {messages.length === 0 ? (
                <p className="py-6 text-center text-xs text-ink-muted">
                  {t('Tulis pesan pertama Anda untuk memulai percakapan.', 'Send your first message to start the conversation.')}
                </p>
              ) : (
                messages.map((m) => {
                  const mine = m.senderId === me?.id;
                  const liveTr = liveTranslations[`${m.id}::${targetLang}`];
                  const isTranslatingThis = Boolean(translatingIds[m.id]);

                  // Resolve the best available translation for this message
                  const effectiveTranslatedText = liveTr?.translatedText
                    || (m.translatedToLang === targetLang && m.translationEngine !== 'passthrough' ? m.translatedText : undefined)
                    || (mine ? m.translatedText : undefined);
                  const effectiveToLang = liveTr?.translatedToLang || m.translatedToLang || targetLang;
                  const effectiveDetected = (liveTr?.detectedLang || m.detectedLang || 'auto').toUpperCase();
                  const effectiveEngine = liveTr?.engine || m.translationEngine || 'passthrough';
                  const hasRealDiff = Boolean(
                    effectiveTranslatedText &&
                      effectiveTranslatedText.trim().toLowerCase() !== m.originalText.trim().toLowerCase()
                  );
                  const failedTranslation = Boolean(liveTr?.error) || effectiveEngine === 'passthrough';

                  // Incoming: show translated text by default (unless showOriginal is active)
                  // Outgoing: show my original message prominently + show partner translation preview underneath
                  const primaryText =
                    !mine && !showOriginal && effectiveTranslatedText ? effectiveTranslatedText : m.originalText;

                  return (
                    <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-[84%] rounded-xl px-3.5 py-2.5 text-xs ${
                          mine ? 'bg-accent text-white' : 'border border-border bg-surface text-ink'
                        }`}
                      >
                        <p className="whitespace-pre-wrap font-medium leading-relaxed">{primaryText}</p>

                        {/* Show original text sub-line on translated incoming messages */}
                        {!mine && !showOriginal && hasRealDiff && (
                          <p className="mt-1.5 border-t border-border/60 pt-1 text-[11px] italic text-ink-secondary">
                            {t(`Asli (${effectiveDetected}):`, `Original (${effectiveDetected}):`)} {m.originalText}
                          </p>
                        )}

                        {/* Show partner translation preview on my sent messages so sender can verify AI translation live! */}
                        {mine && !showOriginal && hasRealDiff && (
                          <p className="mt-1.5 rounded-md bg-black/15 px-2 py-1 text-[11px] text-white/95">
                            <span className="font-semibold">
                              {t(`Terjemahan (${effectiveToLang.toUpperCase()}):`, `Translated (${effectiveToLang.toUpperCase()}):`)}
                            </span>{' '}
                            {effectiveTranslatedText}
                          </p>
                        )}

                        <div
                          className={`mt-1.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] ${
                            mine ? 'text-white/80' : 'text-ink-muted'
                          }`}
                        >
                          <span>
                            {m.senderName} · {effectiveDetected}
                            {hasRealDiff ? ` → ${effectiveToLang.toUpperCase()}` : ''}
                            {effectiveEngine !== 'passthrough' ? ` (${formatAiEngineLabel(effectiveEngine, lang === 'en')})` : ''}
                            {mine ? (m.readByRecipientAt ? ' · ✓✓' : ' · ✓') : ''}
                          </span>

                          {isTranslatingThis ? (
                            <span className="inline-flex items-center gap-1">
                              <Loader2 className="h-3 w-3 animate-spin" />
                              {t('Menerjemahkan...', 'Translating...')}
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setShowOriginal(false);
                                requestLiveTranslations([m.id], targetLang, true);
                              }}
                              className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-sans text-[10px] font-semibold transition ${
                                mine
                                  ? 'bg-white/15 text-white hover:bg-white/25'
                                  : failedTranslation
                                  ? 'bg-[#fdf6e7] text-[#8a4511] hover:bg-caramel hover:text-white'
                                  : 'bg-canvas text-ink-secondary hover:bg-accent-soft hover:text-accent'
                              }`}
                            >
                              <Languages className="h-2.5 w-2.5" />
                              {failedTranslation
                                ? t('Coba Terjemahkan', 'Retry Translate')
                                : t(`Ke ${targetLang.toUpperCase()}`, `To ${targetLang.toUpperCase()}`)}
                            </button>
                          )}
                        </div>
                        {m.isAiReply && (
                          <div
                            className={`mt-1.5 flex items-center gap-1 border-t pt-1 text-[10px] ${
                              mine ? 'border-white/20 text-white/85' : 'border-border/60 text-accent'
                            }`}
                          >
                            <Bot className="h-3 w-3 shrink-0" />
                            <span>
                              {t(
                                'Dijawab otomatis oleh NusaAI (khusus info toko ini)',
                                'Answered automatically by NusaAI (store-specific info)'
                              )}
                            </span>
                          </div>
                        )}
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
                placeholder={t(
                  'Tulis pesan (bahasa apa saja — otomatis diterjemahkan oleh AI)...',
                  'Type a message in any language — auto-translated by AI...'
                )}
                className="flex-1 rounded-lg border border-border bg-surface px-3 py-2 text-xs focus:border-accent focus:outline-none"
              />
              <button
                type="submit"
                disabled={busy || !text.trim()}
                className="inline-flex items-center gap-1 rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
              >
                {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}{' '}
                {busy ? t('Mengirim...', 'Sending...') : t('Kirim', 'Send')}
              </button>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

/** Realistic Recurring Wholesale Supply Plans (dual approval by Buyer & Seller) */
export function SupplyContractsPanel({
  state,
  onChanged,
  onFeedback,
}: {
  state: AppState;
  onChanged: () => Promise<void>;
  onFeedback: (t: 'ok' | 'err', m: string) => void;
}) {
  const { lang, t } = useLang();
  const me = state.currentUser;
  const isSeller = me?.role === 'supplier' || me?.role === 'farmer';
  const fxRate = state.fx?.rate || 16250;
  const [contracts, setContracts] = useState<SupplyContract[]>(state.contracts || []);
  const [busy, setBusy] = useState(false);
  const myBatches = isSeller
    ? state.processedBatches.filter((b) => b.supplierId === me?.id && !b.archived)
    : state.processedBatches.filter((b) => b.status === 'READY' && !b.archived);
  const buyers = state.users.filter((u) => u.role === 'buyer' || u.role === 'exporter');

  const firstBatch = myBatches[0];
  const [form, setForm] = useState({
    batchId: firstBatch?.id || '',
    counterpartyId: buyers[0]?.id || '',
    fixedUnitPriceUsd: firstBatch ? String(Number((firstBatch.unitPriceUsd * 0.95).toFixed(2))) : '8.20',
    deliverySchedule: 'MONTHLY' as 'MONTHLY' | 'BI_MONTHLY' | 'HARVEST',
    qtyPerDeliveryKg: String(Math.max(25, firstBatch?.minOrderKg || 25)),
    durationMonths: '6',
    paymentTerms: 'Transfer bank 100% sebelum barang dikirim',
    terms: '',
  });

  const selectedBatch = myBatches.find((b) => b.id === form.batchId) || firstBatch;
  const monthsNum = Number(form.durationMonths) || 6;
  const deliveriesCount =
    form.deliverySchedule === 'MONTHLY'
      ? monthsNum
      : form.deliverySchedule === 'BI_MONTHLY'
      ? Math.max(1, Math.round(monthsNum / 2))
      : Math.max(1, Math.round(monthsNum / 3));
  const totalCommittedKg = Math.round((Number(form.qtyPerDeliveryKg) || 0) * deliveriesCount);
  const fairMinUsd = selectedBatch ? Number((selectedBatch.unitPriceUsd * 0.75).toFixed(2)) : 1;
  const fairMaxUsd = selectedBatch ? Number((selectedBatch.unitPriceUsd * 1.25).toFixed(2)) : 100;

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

  const [priceInputError, setPriceInputError] = useState<string | null>(null);

  async function propose(e: React.FormEvent) {
    e.preventDefault();
    setPriceInputError(null);
    const parsedPrice = Number(String(form.fixedUnitPriceUsd).replace(',', '.'));
    if (!Number.isFinite(parsedPrice) || parsedPrice < fairMinUsd || parsedPrice > fairMaxUsd) {
      const msg = t(
        `Harga kesepakatan harus berada antara $${fairMinUsd} – $${fairMaxUsd}/kg.`,
        `Agreed price must be between $${fairMinUsd} and $${fairMaxUsd}/kg.`
      );
      setPriceInputError(msg);
      onFeedback('err', msg);
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/contracts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          batchId: form.batchId,
          counterpartyId: isSeller ? form.counterpartyId : undefined,
          fixedUnitPriceUsd: parsedPrice,
          deliverySchedule: form.deliverySchedule,
          qtyPerDeliveryKg: Number(form.qtyPerDeliveryKg),
          committedKgPerYear: totalCommittedKg,
          durationMonths: monthsNum,
          paymentTerms: form.paymentTerms,
          terms: form.terms,
        }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || t('Gagal membuat rencana pasokan', 'Failed to create supply plan'));
      onFeedback(
        'ok',
        t(
          `Rencana pasokan rutin ${d.contract.contractNumber} terkirim! Aktif setelah disetujui kedua pihak.`,
          `Recurring supply plan ${d.contract.contractNumber} submitted! Activates once both sides approve.`
        )
      );
      await load();
      await onChanged();
    } catch (err) {
      onFeedback('err', err instanceof Error ? err.message : t('Gagal', 'Failed'));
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
      if (!res.ok) throw new Error(d.error || t('Gagal', 'Failed'));
      onFeedback(
        'ok',
        d.contract.status === 'ACTIVE'
          ? t('Langganan Pasokan AKTIF! Harga kesepakatan kini berlaku otomatis saat checkout.', 'Supply Plan ACTIVE! Agreed pricing now applies automatically at checkout.')
          : t('Keputusan tersimpan.', 'Decision saved.')
      );
      await load();
      await onChanged();
    } catch (err) {
      onFeedback('err', err instanceof Error ? err.message : t('Gagal', 'Failed'));
    } finally {
      setBusy(false);
    }
  }

  const scheduleLabel = (s?: SupplyContract['deliverySchedule']) =>
    s === 'BI_MONTHLY'
      ? t('Setiap 2 Bulan', 'Every 2 Months')
      : s === 'HARVEST'
      ? t('Per Musim Panen (3 Bln)', 'Per Harvest (3 Mo)')
      : t('Setiap Bulan', 'Monthly');

  return (
    <div className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-12">
      <form onSubmit={propose} noValidate className="min-w-0 space-y-3 overflow-hidden rounded-xl border border-border bg-surface p-4 sm:p-6 lg:col-span-5">
        <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
          <Handshake className="h-4 w-4 shrink-0 text-accent" />{' '}
          <span>{t('Langganan Pasokan Kopi Rutin', 'Recurring Coffee Supply Plan')}</span>
        </h2>
        <p className="text-xs leading-relaxed text-ink-secondary">
          {t(
            'Cocok untuk kedai kopi, roastery, atau eksportir yang butuh kiriman rutin tiap bulan/musim panen dengan harga terjaga (±25% dari katalog) dan jadwal kirim jelas.',
            'Ideal for cafes, roasteries, or buyers needing regular monthly/harvest deliveries with fair locked pricing (±25% of catalog) and clear delivery terms.'
          )}
        </p>

        <div className="min-w-0">
          <label className="mb-1 block text-[11px] font-medium text-ink-secondary">
            {t('Pilih Produk Kopi', 'Select Coffee Product')}
          </label>
          <select
            required
            value={form.batchId}
            onChange={(e) => {
              const nextBatch = myBatches.find((b) => b.id === e.target.value);
              setPriceInputError(null);
              setForm({
                ...form,
                batchId: e.target.value,
                fixedUnitPriceUsd: nextBatch ? String(Number((nextBatch.unitPriceUsd * 0.95).toFixed(2))) : form.fixedUnitPriceUsd,
                qtyPerDeliveryKg: nextBatch ? String(Math.max(25, nextBatch.minOrderKg)) : form.qtyPerDeliveryKg,
              });
            }}
            className="w-full max-w-full truncate rounded-lg border border-border bg-canvas px-3 py-2 text-xs"
          >
            {myBatches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.variety} {b.region} — ${b.unitPriceUsd}/kg
              </option>
            ))}
          </select>
        </div>

        {isSeller && (
          <div className="min-w-0">
            <label className="mb-1 block text-[11px] font-medium text-ink-secondary">
              {t('Pilih Pembeli Langganan', 'Select Buyer')}
            </label>
            <select
              value={form.counterpartyId}
              onChange={(e) => setForm({ ...form, counterpartyId: e.target.value })}
              className="w-full max-w-full truncate rounded-lg border border-border bg-canvas px-3 py-2 text-xs"
            >
              {buyers.length === 0 ? (
                <option value="">{t('Belum ada akun pembeli terdaftar', 'No registered buyers yet')}</option>
              ) : (
                buyers.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.organization || b.name} ({b.region})
                  </option>
                ))
              )}
            </select>
          </div>
        )}

        <div className="grid min-w-0 grid-cols-1 gap-2.5 sm:grid-cols-2">
          <div className="min-w-0">
            <label className="mb-1 block text-[10px] text-ink-muted">{t('Jadwal Pengiriman', 'Delivery Frequency')}</label>
            <select
              value={form.deliverySchedule}
              onChange={(e) => setForm({ ...form, deliverySchedule: e.target.value as 'MONTHLY' | 'BI_MONTHLY' | 'HARVEST' })}
              className="w-full max-w-full rounded-lg border border-border bg-canvas px-2.5 py-2 text-xs"
            >
              <option value="MONTHLY">{t('Setiap Bulan', 'Monthly')}</option>
              <option value="BI_MONTHLY">{t('Setiap 2 Bulan', 'Every 2 Months')}</option>
              <option value="HARVEST">{t('Per Musim Panen (3 Bln)', 'Per Harvest (3 Mo)')}</option>
            </select>
          </div>
          <div className="min-w-0">
            <label className="mb-1 block text-[10px] text-ink-muted">{t('Durasi Langganan', 'Plan Duration')}</label>
            <select
              value={form.durationMonths}
              onChange={(e) => setForm({ ...form, durationMonths: e.target.value })}
              className="w-full max-w-full rounded-lg border border-border bg-canvas px-2.5 py-2 text-xs"
            >
              <option value="3">{t('3 Bulan', '3 Months')}</option>
              <option value="6">{t('6 Bulan (Populer)', '6 Months (Popular)')}</option>
              <option value="12">{t('12 Bulan (1 Tahun)', '12 Months (1 Year)')}</option>
            </select>
          </div>
          <div className="min-w-0">
            <label className="mb-1 block text-[10px] text-ink-muted">
              {t('Jumlah per Kirim (kg)', 'Qty per Shipment (kg)')}
            </label>
            <input
              type="number"
              inputMode="numeric"
              min={selectedBatch?.minOrderKg || 20}
              required
              value={form.qtyPerDeliveryKg}
              onChange={(e) => setForm({ ...form, qtyPerDeliveryKg: e.target.value })}
              className="w-full rounded-lg border border-border bg-canvas px-2.5 py-2 font-mono text-xs"
            />
          </div>
          <div className="min-w-0">
            <label className="mb-1 block text-[10px] text-ink-muted">
              {t('Harga Kesepakatan ($/kg)', 'Agreed Price ($/kg)')}
            </label>
            <input
              type="text"
              inputMode="decimal"
              required
              value={form.fixedUnitPriceUsd}
              onChange={(e) => {
                setPriceInputError(null);
                const sanitized = e.target.value.replace(/[^0-9.,]/g, '');
                setForm({ ...form, fixedUnitPriceUsd: sanitized });
              }}
              placeholder={`${fairMinUsd} – ${fairMaxUsd}`}
              className={`w-full rounded-lg border px-2.5 py-2 font-mono text-xs focus:outline-none ${
                priceInputError
                  ? 'border-[#b93222] bg-[#fdf5f4] focus:border-[#b93222]'
                  : 'border-border bg-canvas focus:border-accent'
              }`}
            />
          </div>
        </div>
        {priceInputError && (
          <p className="rounded-lg border border-[#e7cbc6] bg-[#f7ebe9] px-3 py-2 text-[11px] text-[#8a2f22]">
            {priceInputError}
          </p>
        )}

        <div className="rounded-lg border border-border bg-canvas px-3 py-2 text-[11px] text-ink-secondary">
          <p className="break-words">
            {t('Setara:', 'Equivalent:')}{' '}
            <strong className="font-mono text-ink">
              {formatIdr(Math.round((Number(String(form.fixedUnitPriceUsd).replace(',', '.')) || 0) * fxRate))}/kg
            </strong>{' '}
            · {t('Batas wajar:', 'Fair range:')} ${fairMinUsd} – ${fairMaxUsd}/kg
          </p>
          <p className="mt-0.5">
            {t('Estimasi total pasokan:', 'Est. total volume:')}{' '}
            <strong className="font-mono text-accent">
              {totalCommittedKg.toLocaleString(lang === 'en' ? 'en-US' : 'id-ID')} kg
            </strong>{' '}
            ({deliveriesCount}× {t('pengiriman', 'shipments')})
          </p>
        </div>

        <div className="min-w-0">
          <label className="mb-1 block text-[10px] text-ink-muted">{t('Skema Pembayaran', 'Payment Terms')}</label>
          <select
            value={form.paymentTerms}
            onChange={(e) => setForm({ ...form, paymentTerms: e.target.value })}
            className="w-full max-w-full truncate rounded-lg border border-border bg-canvas px-2.5 py-2 text-xs"
          >
            <option value="Transfer bank 100% sebelum barang dikirim">
              {t('Transfer 100% sebelum kirim', '100% Bank Transfer before shipment')}
            </option>
            <option value="DP 30% saat konfirmasi + 70% saat resi pengiriman terbit">
              {t('DP 30% + 70% saat resi terbit', '30% Deposit + 70% upon tracking')}
            </option>
          </select>
        </div>

        <textarea
          rows={2}
          value={form.terms}
          onChange={(e) => setForm({ ...form, terms: e.target.value })}
          placeholder={t('Catatan tambahan (contoh: kemasan plastik kedap udara, tanggal kirim tiap tanggal 5)', 'Additional notes (e.g., vacuum bags, ship on the 5th of each month)')}
          className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-xs"
        />

        <button
          type="submit"
          disabled={busy || !form.batchId || (isSeller && !form.counterpartyId)}
          className="w-full rounded-lg bg-accent py-2.5 text-xs font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
        >
          {t('Ajukan Langganan Pasokan', 'Submit Supply Plan Proposal')}
        </button>
      </form>

      <div className="space-y-3 rounded-xl border border-border bg-surface p-6 lg:col-span-7">
        <h3 className="text-base font-semibold text-ink">
          {t('Daftar Langganan Pasokan', 'Active & Pending Supply Plans')} ({contracts.length})
        </h3>
        {contracts.length === 0 ? (
          <p className="rounded-lg bg-canvas p-4 text-xs text-ink-secondary">
            {t(
              'Belum ada langganan pasokan rutin. Ajukan rencana pasokan di samping untuk mengunci harga & jadwal kirim berkala.',
              'No recurring supply plans yet. Create one on the left to lock pricing & regular delivery schedules.'
            )}
          </p>
        ) : (
          contracts.map((c) => {
            const needMyApproval =
              (c.status === 'PENDING_SELLER' && me?.id === c.sellerId) ||
              (c.status === 'PENDING_BUYER' && me?.id === c.buyerId);
            const pct = Math.min(100, Math.round(((c.fulfilledKg || 0) / Math.max(1, c.committedKgPerYear)) * 100));
            return (
              <div key={c.id} className="rounded-xl border border-border bg-canvas p-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-ink">
                    {c.batchTitle} <span className="font-mono text-[11px] text-ink-muted">({c.contractNumber})</span>
                  </p>
                  <StatusBadge status={c.status} />
                </div>
                <p className="mt-1 text-ink-secondary">
                  {c.buyerName} ↔ {c.sellerName}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-3 font-mono text-[11px]">
                  <span className="font-bold text-accent">
                    {formatIdr(Math.round(c.fixedUnitPriceUsd * fxRate))}/kg ({formatUsd(c.fixedUnitPriceUsd)}/kg)
                  </span>
                  <span className="text-ink-secondary">
                    · {scheduleLabel(c.deliverySchedule)} ({c.qtyPerDeliveryKg || 25} kg/{t('kirim', 'drop')})
                  </span>
                </div>
                {c.paymentTerms && (
                  <p className="mt-1 text-[11px] text-ink-secondary">
                    {t('Pembayaran:', 'Payment:')} {c.paymentTerms}
                  </p>
                )}
                <div className="mt-2">
                  <div className="flex justify-between text-[10px] text-ink-muted">
                    <span>{t('Realisasi Pengiriman', 'Fulfillment Progress')}</span>
                    <span className="font-mono">
                      {(c.fulfilledKg || 0).toLocaleString(lang === 'en' ? 'en-US' : 'id-ID')} /{' '}
                      {c.committedKgPerYear.toLocaleString(lang === 'en' ? 'en-US' : 'id-ID')} kg ({pct}%)
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-border">
                    <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
                  </div>
                </div>
                <p className="mt-2 text-[11px] text-ink-muted">
                  {t('Berlaku:', 'Valid:')} {c.startDate.slice(0, 10)} {t('s.d.', 'to')} {c.endDate.slice(0, 10)}
                  {c.terms ? ` · ${c.terms}` : ''}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {needMyApproval && (
                    <>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => decide(c.id, 'APPROVE')}
                        className="inline-flex items-center gap-1 rounded-lg bg-accent px-3 py-1.5 text-[11px] font-semibold text-white"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> {t('Setujui & Aktifkan', 'Approve & Activate')}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => decide(c.id, 'REJECT')}
                        className="rounded-lg border border-[#e7cbc6] bg-[#f7ebe9] px-3 py-1.5 text-[11px] font-semibold text-[#8a2f22]"
                      >
                        {t('Tolak', 'Reject')}
                      </button>
                    </>
                  )}
                  {c.status === 'ACTIVE' && !isSeller && (
                    <a
                      href={`/product/${c.batchId}`}
                      className="inline-flex items-center gap-1 rounded-lg bg-accent px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-accent-hover"
                    >
                      <ShoppingCart className="h-3.5 w-3.5" />{' '}
                      {t(`Pesan Kiriman Berikutnya (${c.qtyPerDeliveryKg || 25} kg)`, `Order Next Delivery (${c.qtyPerDeliveryKg || 25} kg)`)}
                    </a>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
