import { NextResponse } from 'next/server';
import { getActiveSessionUser } from '@/lib/auth';
import {
  adjustBatchStockInDb,
  createNotification,
  getDatabase,
  getOrderById,
  getStorageMode,
  saveDatabase,
  upsertOrderRow,
} from '@/lib/store';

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
  const body = (await req.json().catch(() => ({}))) as { reason?: string };

  const isSupabase = getStorageMode() === 'supabase';
  const db = isSupabase ? null : await getDatabase();
  const order = isSupabase ? await getOrderById(id) : db!.purchaseOrders.find((o) => o.id === id) || null;
  if (!order) {
    return NextResponse.json({ error: 'Pesanan tidak ditemukan' }, { status: 404 });
  }

  const isBuyer = order.exporterId === user.id;
  const isAdmin = user.role === 'admin';
  if (!isBuyer && !isAdmin) {
    return NextResponse.json({ error: 'Hanya Buyer pemilik pesanan atau Admin yang dapat membatalkan.' }, { status: 403 });
  }

  if (order.status === 'CANCELLED' || order.status === 'REJECTED') {
    return NextResponse.json({ error: 'Pesanan sudah dibatalkan sebelumnya.' }, { status: 409 });
  }

  // Strict Marketplace Rule:
  // Buyer CAN cancel ANY unpaid order while shipmentStage === 'PENDING' (including right after Gate 2 before paying!).
  // Once payment is uploaded/verified OR Seller starts packing/shipping (PREPARING+), direct cancel is locked.
  if (order.shipmentStage !== 'PENDING') {
    return NextResponse.json(
      {
        error:
          'Pesanan tidak dapat dibatalkan karena Seller sudah memproses packing/pengiriman. Gunakan fitur Pengajuan Refund/Komplain jika ada kendala.',
      },
      { status: 409 }
    );
  }
  if (order.paymentStatus && order.paymentStatus !== 'UNPAID') {
    return NextResponse.json(
      {
        error:
          'Pesanan sudah memiliki bukti pembayaran. Gunakan tombol Ajukan Refund agar Admin dapat memverifikasi pengembalian dana.',
      },
      { status: 409 }
    );
  }

  const nowIso = new Date().toISOString();
  const reason = String(body.reason || 'Dibatalkan oleh Buyer sebelum pembayaran & packing').trim().slice(0, 220);

  // Restore stock atomically if Gate 2 had already deducted inventory
  if (order.status === 'APPROVED_READY' || order.status === 'EXPORTED') {
    for (const alloc of order.allocations) {
      if (isSupabase) {
        await adjustBatchStockInDb(alloc.batchId, alloc.allocatedKg);
      } else if (db) {
        const batch = db.processedBatches.find((b) => b.id === alloc.batchId);
        if (batch) {
          batch.availableKg = Math.min(batch.readyKg, batch.availableKg + alloc.allocatedKg);
          if (batch.availableKg > 0 && batch.status === 'RESERVED') {
            batch.status = 'READY';
          }
        }
      }
    }
  }

  order.status = 'CANCELLED';
  order.escrowStatus = 'UNPAID';
  order.cancelledAt = nowIso;
  order.cancelReason = reason;
  order.note = `Pesanan dibatalkan: ${reason}`;
  order.auditEvents = order.auditEvents || [];
  order.auditEvents.push({
    at: nowIso,
    actor: user.name,
    role: user.role,
    event: 'ORDER_CANCELLED',
    detail: `Pesanan dibatalkan sebelum packing (${reason}). Stok dikembalikan secara atomik.`,
  });

  if (isSupabase) {
    await upsertOrderRow(order);
  } else if (db) {
    await saveDatabase(db);
  }

  // Notify allocated sellers
  const sellerIds = Array.from(new Set(order.allocations.map((a) => a.supplierId)));
  await Promise.all(
    sellerIds.map((sid) =>
      createNotification({
        userId: sid,
        type: 'ORDER',
        title: `Pesanan ${order.poNumber} Dibatalkan Pembeli`,
        body: `${user.name} membatalkan pesanan sebelum pembayaran/packing (${reason}). Stok telah dikembalikan.`,
        href: '/dashboard',
      })
    )
  );

  return NextResponse.json({ order });
}
