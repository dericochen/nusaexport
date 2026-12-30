import { NextResponse } from 'next/server';
import { getActiveSessionUser } from '@/lib/auth';
import { sendOrderEventEmail } from '@/lib/email';
import { offloadImageToStorage } from '@/lib/media-storage';
import {
  adjustBatchStockInDb,
  createNotification,
  getDatabase,
  getOrderById,
  getStorageMode,
  getUserById,
  saveDatabase,
  upsertOrderRow,
} from '@/lib/store';
import type { ComplaintCategory } from '@/lib/types';

const VALID_COMPLAINTS: ComplaintCategory[] = [
  'NOT_RECEIVED',
  'DAMAGED_BEANS',
  'WEIGHT_SHORTAGE',
  'WRONG_VARIETY',
  'QUALITY_MISMATCH',
  'OTHER',
];

function isValidProofImage(val: unknown): val is string {
  return (
    typeof val === 'string' &&
    val.startsWith('data:image/') &&
    val.length > 50 &&
    val.length <= 650_000
  );
}

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await getActiveSessionUser();
  if (auth.status !== 'OK') {
    return NextResponse.json({ error: auth.error }, { status: auth.httpStatus });
  }
  const user = auth.user;

  const { id } = await context.params;
  const body = (await req.json().catch(() => ({}))) as {
    action?: string;
    proofImage?: string;
    mutationProofImage?: string;
    senderName?: string;
    note?: string;
    reason?: string;
    adminNote?: string;
    complaintCategory?: ComplaintCategory;
    requestedRefundUsd?: number;
  };

  const isSupabase = getStorageMode() === 'supabase';
  const db = isSupabase ? null : await getDatabase();
  const order = isSupabase ? await getOrderById(id) : db!.purchaseOrders.find((o) => o.id === id) || null;
  if (!order) {
    return NextResponse.json({ error: 'Pesanan tidak ditemukan' }, { status: 404 });
  }

  const isBuyer = order.exporterId === user.id;
  const isSeller = order.allocations.some((a) => a.supplierId === user.id);
  const isAdmin = user.role === 'admin';
  const nowIso = new Date().toISOString();
  const action = String(body.action || '').toUpperCase();

  order.auditEvents = order.auditEvents || [];

  const persistOrder = async () => {
    if (isSupabase) await upsertOrderRow(order);
    else if (db) await saveDatabase(db);
  };

  if (action === 'SUBMIT_PROOF') {
    if (!isBuyer && !isAdmin) {
      return NextResponse.json({ error: 'Hanya Buyer pemilik pesanan yang dapat unggah bukti transfer.' }, { status: 403 });
    }
    if (order.status === 'CANCELLED' || order.status === 'REJECTED') {
      return NextResponse.json({ error: 'Pesanan sudah dibatalkan/ditolak.' }, { status: 409 });
    }
    if (!['APPROVED_READY', 'EXPORTED'].includes(order.status)) {
      return NextResponse.json(
        {
          error:
            order.status === 'AWAITING_EXPORTER'
              ? 'Pembayaran belum dibuka. Periksa alamat, rute pelabuhan/kurir, dan estimasi biaya lalu setujui pesanan terlebih dahulu.'
              : 'Menunggu penjual mengonfirmasi stok. Pembayaran dibuka otomatis setelah stok disetujui.',
        },
        { status: 409 }
      );
    }
    if (order.paymentProof && order.paymentStatus !== 'UNPAID') {
      return NextResponse.json({ error: 'Bukti transfer sudah diunggah untuk pesanan ini.' }, { status: 409 });
    }
    if (!isValidProofImage(body.proofImage)) {
      return NextResponse.json({ error: 'Wajib unggah foto bukti transfer (JPG/PNG/WebP).' }, { status: 400 });
    }

    // Offload base64 receipt out of Postgres into private Supabase Storage bucket
    const storedProofRef = await offloadImageToStorage(
      body.proofImage,
      'nusa-proofs',
      `orders/${order.id}/payment`
    );

    const uniqueSellerIds = Array.from(new Set(order.allocations.map((a) => a.supplierId)));
    const sellerUsers = await Promise.all(uniqueSellerIds.map((sid) => getUserById(sid)));
    const sellerMap = new Map(sellerUsers.filter(Boolean).map((u) => [u!.id, u!]));
    const primarySeller = sellerMap.get(order.allocations[0]?.supplierId || '');

    const sellerBankAccounts = uniqueSellerIds.map((sid) => {
      const s = sellerMap.get(sid);
      const amountUsd = Number(
        order.allocations
          .filter((a) => a.supplierId === sid)
          .reduce((sum, a) => sum + a.unitPriceUsd * a.allocatedKg, 0)
          .toFixed(2)
      );
      return {
        sellerId: sid,
        sellerName: s?.organization || order.allocations.find((a) => a.supplierId === sid)?.supplierName || 'Seller',
        bankName: s?.bankName || 'Belum diisi Seller',
        bankAccountNo: s?.bankAccountNo || '-',
        bankAccountName: s?.bankAccountName || s?.organization || 'Seller',
        amountUsd,
      };
    });

    order.paymentProof = {
      method: 'BANK_TRANSFER',
      bankName: primarySeller?.bankName || 'Belum diisi Seller',
      bankAccountNo: primarySeller?.bankAccountNo || '-',
      bankAccountName: primarySeller?.bankAccountName || primarySeller?.organization || order.allocations[0]?.supplierName || 'Seller',
      amountUsd: order.totalUsd,
      amountIdr: order.totalIdr,
      proofImage: storedProofRef,
      senderName: String(body.senderName || user.name).trim().slice(0, 80),
      paidAt: nowIso,
      sellerBankAccounts,
      note: String(body.note || '').trim().slice(0, 200) || undefined,
    };
    order.paymentStatus = 'WAITING_SELLER_CHECK';
    order.escrowStatus = 'ESCROW_FUNDED';
    order.auditEvents.push({
      at: nowIso,
      actor: user.name,
      role: user.role,
      event: 'PAYMENT_PROOF_UPLOADED',
      detail: `Buyer mengunggah bukti transfer Rp${order.totalIdr.toLocaleString('id-ID')} (${order.paymentProof.bankName}). Menunggu cek mutasi Seller.`,
    });
    await persistOrder();

    await Promise.all(
      uniqueSellerIds.map((sid) =>
        createNotification({
          userId: sid,
          type: 'PAYMENT',
          title: `Bukti Transfer Masuk — ${order.poNumber}`,
          body: `${user.name} mengunggah bukti transfer Rp${order.totalIdr.toLocaleString('id-ID')}. Periksa mutasi & konfirmasi Dana Masuk.`,
          href: '/dashboard',
        })
      )
    );
    if (primarySeller) {
      sendOrderEventEmail({
        to: primarySeller.email,
        recipientName: primarySeller.name,
        lang: primarySeller.preferredLang,
        subjectId: `Bukti Transfer Baru untuk ${order.poNumber}`,
        subjectEn: `New Bank Transfer Proof for ${order.poNumber}`,
        headingId: 'Pembeli Mengunggah Bukti Transfer',
        headingEn: 'Buyer Uploaded Bank Transfer Proof',
        bodyId: `${user.name} telah mengunggah bukti transfer Rp${order.totalIdr.toLocaleString('id-ID')} untuk ${order.poNumber}. Silakan periksa rekening dan klik Dana Masuk agar pengiriman dapat diproses.`,
        bodyEn: `${user.name} uploaded transfer proof for ${order.poNumber} ($${order.totalUsd}). Please verify your bank statement and click Funds Received to proceed with packing.`,
      }).catch(() => {});
    }

    return NextResponse.json({
      order: {
        ...order,
        paymentProof: { ...order.paymentProof, proofImage: `/api/orders/${order.id}/proof?kind=payment` },
      },
    });
  }

  if (action === 'VERIFY_RECEIVED') {
    if (!isSeller && !isAdmin) {
      return NextResponse.json({ error: 'Hanya Seller terkait atau Admin yang bisa konfirmasi dana masuk.' }, { status: 403 });
    }
    if (!order.paymentProof) {
      return NextResponse.json({ error: 'Buyer belum mengunggah bukti transfer.' }, { status: 400 });
    }
    if (!['WAITING_SELLER_CHECK', 'DISPUTED_NOT_RECEIVED'].includes(order.paymentStatus || '')) {
      return NextResponse.json(
        { error: `Status pembayaran (${order.paymentStatus}) tidak dapat diverifikasi ulang.` },
        { status: 409 }
      );
    }
    order.paymentStatus = 'VERIFIED';
    order.escrowStatus = 'ESCROW_FUNDED';
    // Move cleanly into PREPARING ONLY after payment is actually verified!
    if (order.shipmentStage === 'PENDING') {
      order.shipmentStage = 'PREPARING';
    }
    order.paymentDeadlineAt = null;
    if (order.dispute) {
      order.dispute.status = 'RESOLVED_PAYMENT_VALID';
      order.dispute.resolvedBy = user.name;
      order.dispute.resolvedAt = nowIso;
    }
    order.note = 'Dana transfer terkonfirmasi masuk rekening Seller. Pesanan mulai dikemas (PREPARING).';
    order.auditEvents.push({
      at: nowIso,
      actor: user.name,
      role: user.role,
      event: 'PAYMENT_VERIFIED',
      detail: 'Dana transfer terkonfirmasi masuk rekening Seller. Status pengiriman beralih ke PREPARING (kemas).',
    });
    await persistOrder();

    await createNotification({
      userId: order.exporterId,
      type: 'PAYMENT',
      title: `Pembayaran ${order.poNumber} Terverifikasi`,
      body: `${user.organization || user.name} mengonfirmasi dana masuk. Pesanan Anda mulai dikemas.`,
      href: '/dashboard',
    });
    const buyerAcc = await getUserById(order.exporterId);
    if (buyerAcc) {
      sendOrderEventEmail({
        to: buyerAcc.email,
        recipientName: buyerAcc.name,
        lang: buyerAcc.preferredLang,
        subjectId: `Pembayaran ${order.poNumber} Terverifikasi`,
        subjectEn: `Payment Verified for ${order.poNumber}`,
        headingId: 'Dana Diterima — Pesanan Sedang Dikemas',
        headingEn: 'Payment Verified — Order Now Preparing',
        bodyId: `${user.organization || user.name} telah mengonfirmasi dana masuk untuk ${order.poNumber}. Kopi Anda kini masuk tahap persiapan & pengemasan.`,
        bodyEn: `${user.organization || user.name} confirmed receipt of your bank transfer for ${order.poNumber}. Your coffee is now being prepared and packed.`,
      }).catch(() => {});
    }

    return NextResponse.json({ order });
  }

  if (action === 'DISPUTE_NOT_RECEIVED') {
    if (!isSeller) {
      return NextResponse.json({ error: 'Hanya Seller terkait yang bisa mengajukan laporan dana belum masuk.' }, { status: 403 });
    }
    if (!order.paymentProof) {
      return NextResponse.json({ error: 'Belum ada bukti transfer dari Buyer untuk disanggah.' }, { status: 400 });
    }
    if (order.paymentStatus !== 'WAITING_SELLER_CHECK') {
      return NextResponse.json(
        { error: `Sanggahan tidak dapat diajukan pada status pembayaran ${order.paymentStatus}.` },
        { status: 409 }
      );
    }
    const reason = String(body.reason || '').trim();
    if (reason.length < 8) {
      return NextResponse.json(
        { error: 'Wajib mengisi penjelasan alasan dana tidak masuk (min. 8 karakter).' },
        { status: 400 }
      );
    }
    if (!isValidProofImage(body.mutationProofImage)) {
      return NextResponse.json(
        { error: 'Wajib mengunggah foto/screenshot mutasi rekening sebagai bukti dana belum masuk.' },
        { status: 400 }
      );
    }

    const storedMutationRef = await offloadImageToStorage(
      body.mutationProofImage,
      'nusa-proofs',
      `orders/${order.id}/dispute`
    );

    const paidDate = new Date(order.paymentProof.paidAt);
    order.paymentStatus = 'DISPUTED_NOT_RECEIVED';
    order.dispute = {
      type: 'NOT_RECEIVED',
      complaintCategory: 'NOT_RECEIVED',
      raisedById: user.id,
      raisedByRole: 'seller',
      raisedByName: user.name,
      reason,
      mutationProofImage: storedMutationRef,
      transactionDate: paidDate.toISOString().slice(0, 10),
      transactionTime: paidDate.toISOString().slice(11, 16) + ' UTC',
      status: 'OPEN',
      createdAt: nowIso,
    };
    order.auditEvents.push({
      at: nowIso,
      actor: user.name,
      role: user.role,
      event: 'PAYMENT_DISPUTED_TO_ADMIN',
      detail: `Seller melampirkan mutasi rekening & mengirim laporan dana belum masuk ke Admin: ${reason}`,
    });
    await persistOrder();

    await createNotification({
      userId: order.exporterId,
      type: 'DISPUTE',
      title: `Sanggahan Pembayaran — ${order.poNumber}`,
      body: `Seller melaporkan dana belum masuk beserta bukti mutasi. Admin sedang memeriksa bukti kedua pihak.`,
      href: '/dashboard',
    });

    return NextResponse.json({ order });
  }

  if (action === 'REQUEST_REFUND') {
    if (!isBuyer) {
      return NextResponse.json({ error: 'Hanya Buyer pemilik pesanan yang dapat mengajukan refund/komplain.' }, { status: 403 });
    }
    if (!order.paymentProof) {
      return NextResponse.json({ error: 'Belum ada pembayaran pada pesanan ini. Gunakan tombol Batalkan Pesanan.' }, { status: 400 });
    }
    if (!['WAITING_SELLER_CHECK', 'VERIFIED', 'DISPUTED_NOT_RECEIVED'].includes(order.paymentStatus || '')) {
      return NextResponse.json(
        { error: `Komplain/refund tidak dapat diajukan pada status pembayaran ${order.paymentStatus}.` },
        { status: 409 }
      );
    }
    const reason = String(body.reason || '').trim();
    if (reason.length < 8) {
      return NextResponse.json({ error: 'Tuliskan alasan pengajuan refund/komplain secara jelas (min. 8 karakter).' }, { status: 400 });
    }
    if (!isValidProofImage(body.mutationProofImage)) {
      return NextResponse.json({ error: 'Wajib unggah bukti foto kondisi barang / unboxing / mutasi rekening.' }, { status: 400 });
    }

    const complaintCategory: ComplaintCategory = VALID_COMPLAINTS.includes(body.complaintCategory as ComplaintCategory)
      ? (body.complaintCategory as ComplaintCategory)
      : 'OTHER';
    const rawRefund = Number(body.requestedRefundUsd);
    const requestedRefundUsd =
      Number.isFinite(rawRefund) && rawRefund > 0 && rawRefund <= order.totalUsd
        ? Number(rawRefund.toFixed(2))
        : order.totalUsd;

    const storedProofRef = await offloadImageToStorage(
      body.mutationProofImage,
      'nusa-proofs',
      `orders/${order.id}/refund`
    );

    const paidDate = new Date(order.paymentProof.paidAt);
    order.paymentStatus = 'REFUND_REQUESTED';
    order.dispute = {
      type: 'REFUND',
      complaintCategory,
      requestedRefundUsd,
      raisedById: user.id,
      raisedByRole: 'buyer',
      raisedByName: user.name,
      reason,
      mutationProofImage: storedProofRef,
      transactionDate: paidDate.toISOString().slice(0, 10),
      transactionTime: paidDate.toISOString().slice(11, 16) + ' UTC',
      status: 'OPEN',
      createdAt: nowIso,
    };
    order.auditEvents.push({
      at: nowIso,
      actor: user.name,
      role: user.role,
      event: 'REFUND_REQUESTED',
      detail: `Buyer mengajukan komplain/refund (${complaintCategory}, klaim $${requestedRefundUsd.toFixed(2)}) beserta bukti ke Admin: ${reason}`,
    });
    await persistOrder();

    const sellerIds = Array.from(new Set(order.allocations.map((a) => a.supplierId)));
    await Promise.all(
      sellerIds.map((sid) =>
        createNotification({
          userId: sid,
          type: 'DISPUTE',
          title: `Komplain/Refund ${order.poNumber} (${complaintCategory})`,
          body: `${user.name} mengajukan klaim $${requestedRefundUsd.toFixed(2)}: ${reason.slice(0, 120)}`,
          href: '/dashboard',
        })
      )
    );

    return NextResponse.json({ order });
  }

  if (action === 'ADMIN_APPROVE_PAYMENT' || action === 'ADMIN_RESOLVE_REFUND') {
    if (!isAdmin) {
      return NextResponse.json({ error: 'Hanya Admin yang dapat memutuskan sengketa pembayaran.' }, { status: 403 });
    }
    if (!order.dispute || order.dispute.status !== 'OPEN') {
      return NextResponse.json({ error: 'Tidak ada sengketa terbuka pada pesanan ini.' }, { status: 409 });
    }
    const adminNote = String(body.adminNote || '').trim().slice(0, 240);
    if (action === 'ADMIN_APPROVE_PAYMENT') {
      order.paymentStatus = 'VERIFIED';
      order.escrowStatus = 'ESCROW_FUNDED';
      if (order.shipmentStage === 'PENDING') order.shipmentStage = 'PREPARING';
      order.paymentDeadlineAt = null;
      order.dispute.status = 'RESOLVED_PAYMENT_VALID';
      order.dispute.adminNote = adminNote || 'Bukti transfer Buyer dinyatakan sah setelah pemeriksaan Admin.';
      order.dispute.resolvedBy = user.name;
      order.dispute.resolvedAt = nowIso;
      order.auditEvents.push({
        at: nowIso,
        actor: user.name,
        role: 'admin',
        event: 'ADMIN_RESOLVED_VALID',
        detail: adminNote || 'Admin memutuskan pembayaran sah & pesanan lanjut ke tahap kemas.',
      });
    } else {
      // Restore locked batch stock atomically if Gate 2 had already reserved it
      if (order.status === 'APPROVED_READY' || order.status === 'EXPORTED') {
        for (const alloc of order.allocations) {
          if (isSupabase) {
            await adjustBatchStockInDb(alloc.batchId, alloc.allocatedKg);
          } else if (db) {
            const batch = db.processedBatches.find((b) => b.id === alloc.batchId);
            if (batch) {
              batch.availableKg = Math.min(batch.readyKg, batch.availableKg + alloc.allocatedKg);
              if (batch.availableKg > 0 && batch.status === 'RESERVED') batch.status = 'READY';
            }
          }
        }
      }
      order.paymentStatus = 'REFUNDED';
      order.status = 'CANCELLED';
      order.escrowStatus = 'UNPAID';
      order.cancelledAt = nowIso;
      order.cancelReason = adminNote || 'Refund disetujui oleh Admin';
      order.dispute.status = 'RESOLVED_REFUNDED';
      order.dispute.adminNote = adminNote || 'Admin menyetujui pengembalian dana (refund) kepada Buyer.';
      order.dispute.resolvedBy = user.name;
      order.dispute.resolvedAt = nowIso;
      order.auditEvents.push({
        at: nowIso,
        actor: user.name,
        role: 'admin',
        event: 'ADMIN_RESOLVED_REFUND',
        detail: adminNote || 'Admin menyetujui refund & mengembalikan stok secara atomik.',
      });
    }
    await persistOrder();

    await createNotification({
      userId: order.exporterId,
      type: 'DISPUTE',
      title: `Keputusan Admin — ${order.poNumber}`,
      body: order.dispute.adminNote || 'Sengketa telah diselesaikan oleh Admin.',
      href: '/dashboard',
    });

    return NextResponse.json({ order });
  }

  return NextResponse.json({ error: 'Aksi pembayaran tidak dikenal.' }, { status: 400 });
}
