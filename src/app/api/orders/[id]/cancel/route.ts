import { NextResponse } from 'next/server';
import { getSessionUserId } from '@/lib/auth';
import { getDatabase, saveDatabase } from '@/lib/store';

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await context.params;
  const body = (await req.json().catch(() => ({}))) as { reason?: string };

  const db = await getDatabase();
  const user = db.users.find((u) => u.id === userId);
  const order = db.purchaseOrders.find((o) => o.id === id);
  if (!user || !order) return NextResponse.json({ error: 'Pesanan tidak ditemukan' }, { status: 404 });

  if (order.exporterId !== user.id && user.role !== 'admin') {
    return NextResponse.json({ error: 'Hanya Buyer pemilik pesanan yang bisa membatalkan.' }, { status: 403 });
  }

  if (order.status === 'CANCELLED') {
    return NextResponse.json({ error: 'Pesanan sudah dibatalkan.' }, { status: 409 });
  }

  // Strictly block cancellation once Seller marks order as Packing/Preparing or further
  if (order.shipmentStage !== 'PENDING') {
    return NextResponse.json(
      {
        error:
          'Pesanan tidak bisa dibatalkan karena sudah diproses (packing/pengiriman) oleh Seller.',
      },
      { status: 409 }
    );
  }

  // Restore batch stock when cancelled
  for (const alloc of order.allocations) {
    const batch = db.processedBatches.find((b) => b.id === alloc.batchId);
    if (batch) {
      batch.availableKg = Math.min(batch.readyKg, batch.availableKg + alloc.allocatedKg);
      if (batch.availableKg > 0 && batch.status === 'RESERVED') batch.status = 'READY';
    }
  }

  const nowIso = new Date().toISOString();
  order.status = 'CANCELLED';
  order.cancelledAt = nowIso;
  order.cancelReason = String(body.reason || 'Dibatalkan oleh Buyer').trim().slice(0, 200);
  order.auditEvents = order.auditEvents || [];
  order.auditEvents.push({
    at: nowIso,
    actor: user.name,
    role: user.role,
    event: 'ORDER_CANCELLED',
    detail: order.cancelReason,
  });

  await saveDatabase(db);
  return NextResponse.json({ order });
}
