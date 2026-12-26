import { NextResponse } from 'next/server';
import { getSessionUserId } from '@/lib/auth';
import { getDatabase, saveDatabase } from '@/lib/store';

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
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await context.params;
  const body = (await req.json().catch(() => ({}))) as {
    action?: string;
    proofImage?: string;
    mutationProofImage?: string;
    senderName?: string;
    note?: string;
    reason?: string;
    adminNote?: string;
  };

  const db = await getDatabase();
  const user = db.users.find((u) => u.id === userId);
  const order = db.purchaseOrders.find((o) => o.id === id);
  if (!user || !order) {
    return NextResponse.json({ error: 'Pesanan tidak ditemukan' }, { status: 404 });
  }

  const isBuyer = order.exporterId === user.id;
  const isSeller = order.allocations.some((a) => a.supplierId === user.id);
  const isAdmin = user.role === 'admin';
  const nowIso = new Date().toISOString();
  const action = String(body.action || '').toUpperCase();

  order.auditEvents = order.auditEvents || [];

  if (action === 'SUBMIT_PROOF') {
    if (!isBuyer && !isAdmin) {
      return NextResponse.json({ error: 'Hanya Buyer pemilik pesanan yang dapat unggah bukti transfer.' }, { status: 403 });
    }
    if (order.status === 'CANCELLED' || order.status === 'REJECTED') {
      return NextResponse.json({ error: 'Pesanan sudah dibatalkan/ditolak.' }, { status: 409 });
    }
    if (!isValidProofImage(body.proofImage)) {
      return NextResponse.json({ error: 'Wajib unggah foto bukti transfer (JPG/PNG/WebP).' }, { status: 400 });
    }
    const primarySellerId = order.allocations[0]?.supplierId;
    const seller = db.users.find((u) => u.id === primarySellerId);
    order.paymentProof = {
      method: 'BANK_TRANSFER',
      bankName: seller?.bankName || 'Belum diisi Seller',
      bankAccountNo: seller?.bankAccountNo || '-',
      bankAccountName: seller?.bankAccountName || seller?.organization || order.allocations[0]?.supplierName || 'Seller',
      amountUsd: order.totalUsd,
      amountIdr: order.totalIdr,
      proofImage: body.proofImage,
      senderName: String(body.senderName || user.name).trim().slice(0, 80),
      paidAt: nowIso, // System-recorded timestamp, cannot be forged by either side
      note: String(body.note || '').trim().slice(0, 200) || undefined,
    };
    order.paymentStatus = 'WAITING_SELLER_CHECK';
    order.escrowStatus = 'ESCROW_FUNDED';
    order.auditEvents.push({
      at: nowIso,
      actor: user.name,
      role: user.role,
      event: 'PAYMENT_PROOF_UPLOADED',
      detail: `Buyer mengunggah bukti transfer Rp${order.totalIdr.toLocaleString('id-ID')} (${order.paymentProof.bankName}).`,
    });
    await saveDatabase(db);
    return NextResponse.json({ order });
  }

  if (action === 'VERIFY_RECEIVED') {
    if (!isSeller && !isAdmin) {
      return NextResponse.json({ error: 'Hanya Seller terkait atau Admin yang bisa konfirmasi dana masuk.' }, { status: 403 });
    }
    if (!order.paymentProof) {
      return NextResponse.json({ error: 'Buyer belum mengunggah bukti transfer.' }, { status: 400 });
    }
    order.paymentStatus = 'VERIFIED';
    if (order.dispute) {
      order.dispute.status = 'RESOLVED_PAYMENT_VALID';
      order.dispute.resolvedBy = user.name;
      order.dispute.resolvedAt = nowIso;
    }
    order.auditEvents.push({
      at: nowIso,
      actor: user.name,
      role: user.role,
      event: 'PAYMENT_VERIFIED',
      detail: 'Dana transfer terkonfirmasi masuk rekening Seller.',
    });
    await saveDatabase(db);
    return NextResponse.json({ order });
  }

  if (action === 'DISPUTE_NOT_RECEIVED') {
    if (!isSeller) {
      return NextResponse.json({ error: 'Hanya Seller terkait yang bisa mengajukan laporan dana belum masuk.' }, { status: 403 });
    }
    if (!order.paymentProof) {
      return NextResponse.json({ error: 'Belum ada bukti transfer dari Buyer untuk disanggah.' }, { status: 400 });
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
    const paidDate = new Date(order.paymentProof.paidAt);
    order.paymentStatus = 'DISPUTED_NOT_RECEIVED';
    order.dispute = {
      type: 'NOT_RECEIVED',
      raisedById: user.id,
      raisedByRole: 'seller',
      raisedByName: user.name,
      reason,
      mutationProofImage: body.mutationProofImage,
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
    await saveDatabase(db);
    return NextResponse.json({ order });
  }

  if (action === 'REQUEST_REFUND') {
    if (!isBuyer) {
      return NextResponse.json({ error: 'Hanya Buyer pemilik pesanan yang dapat mengajukan refund.' }, { status: 403 });
    }
    if (!order.paymentProof) {
      return NextResponse.json({ error: 'Belum ada pembayaran pada pesanan ini. Gunakan tombol Batalkan Pesanan.' }, { status: 400 });
    }
    const reason = String(body.reason || '').trim();
    if (reason.length < 8) {
      return NextResponse.json({ error: 'Tuliskan alasan pengajuan refund secara jelas (min. 8 karakter).' }, { status: 400 });
    }
    if (!isValidProofImage(body.mutationProofImage)) {
      return NextResponse.json({ error: 'Wajib unggah bukti foto kondisi barang / mutasi untuk pengajuan refund.' }, { status: 400 });
    }
    const paidDate = new Date(order.paymentProof.paidAt);
    order.paymentStatus = 'REFUND_REQUESTED';
    order.dispute = {
      type: 'REFUND',
      raisedById: user.id,
      raisedByRole: 'buyer',
      raisedByName: user.name,
      reason,
      mutationProofImage: body.mutationProofImage,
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
      detail: `Buyer mengajukan refund beserta bukti ke Admin: ${reason}`,
    });
    await saveDatabase(db);
    return NextResponse.json({ order });
  }

  if (action === 'ADMIN_APPROVE_PAYMENT' || action === 'ADMIN_RESOLVE_REFUND') {
    if (!isAdmin) {
      return NextResponse.json({ error: 'Hanya Admin yang dapat memutuskan sengketa pembayaran.' }, { status: 403 });
    }
    const adminNote = String(body.adminNote || '').trim().slice(0, 240);
    if (action === 'ADMIN_APPROVE_PAYMENT') {
      order.paymentStatus = 'VERIFIED';
      if (order.dispute) {
        order.dispute.status = 'RESOLVED_PAYMENT_VALID';
        order.dispute.adminNote = adminNote || 'Bukti transfer Buyer dinyatakan sah setelah pemeriksaan Admin.';
        order.dispute.resolvedBy = user.name;
        order.dispute.resolvedAt = nowIso;
      }
      order.auditEvents.push({
        at: nowIso,
        actor: user.name,
        role: 'admin',
        event: 'ADMIN_RESOLVED_VALID',
        detail: adminNote || 'Admin memutuskan pembayaran sah.',
      });
    } else {
      order.paymentStatus = 'REFUNDED';
      order.status = 'CANCELLED';
      order.escrowStatus = 'UNPAID';
      if (order.dispute) {
        order.dispute.status = 'RESOLVED_REFUNDED';
        order.dispute.adminNote = adminNote || 'Admin menyetujui pengembalian dana (refund) kepada Buyer.';
        order.dispute.resolvedBy = user.name;
        order.dispute.resolvedAt = nowIso;
      }
      order.auditEvents.push({
        at: nowIso,
        actor: user.name,
        role: 'admin',
        event: 'ADMIN_RESOLVED_REFUND',
        detail: adminNote || 'Admin menyetujui refund.',
      });
    }
    await saveDatabase(db);
    return NextResponse.json({ order });
  }

  return NextResponse.json({ error: 'Aksi pembayaran tidak dikenal.' }, { status: 400 });
}
