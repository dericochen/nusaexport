import crypto from 'crypto';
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
  const body = (await req.json().catch(() => ({}))) as {
    rating?: number;
    comment?: string;
    batchId?: string;
  };

  const rating = Math.round(Number(body.rating));
  const comment = String(body.comment || '').trim().slice(0, 400);
  if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
    return NextResponse.json({ error: 'Rating harus antara 1 sampai 5 bintang.' }, { status: 400 });
  }
  if (comment.length < 3) {
    return NextResponse.json({ error: 'Tulis ulasan singkat minimal 3 karakter.' }, { status: 400 });
  }

  const db = await getDatabase();
  const user = db.users.find((u) => u.id === userId);
  const order = db.purchaseOrders.find((o) => o.id === id);
  if (!user || !order) return NextResponse.json({ error: 'Pesanan tidak ditemukan.' }, { status: 404 });
  if (order.exporterId !== user.id) {
    return NextResponse.json({ error: 'Hanya Buyer pemilik pesanan yang dapat memberi ulasan.' }, { status: 403 });
  }
  if (order.shipmentStage !== 'DELIVERED') {
    return NextResponse.json({ error: 'Ulasan hanya bisa dikirim setelah pesanan diterima (DELIVERED).' }, { status: 409 });
  }

  db.reviews = db.reviews || [];
  const targetAlloc =
    order.allocations.find((a) => a.batchId === body.batchId) || order.allocations[0];
  if (!targetAlloc) {
    return NextResponse.json({ error: 'Produk pada pesanan tidak ditemukan.' }, { status: 400 });
  }

  const already = db.reviews.some((r) => r.orderId === order.id && r.batchId === targetAlloc.batchId);
  if (already) {
    return NextResponse.json({ error: 'Anda sudah memberi ulasan untuk produk di pesanan ini.' }, { status: 409 });
  }

  const review = {
    id: `rev-${crypto.randomBytes(4).toString('hex')}`,
    orderId: order.id,
    batchId: targetAlloc.batchId,
    sellerId: targetAlloc.supplierId,
    buyerId: user.id,
    buyerName: user.name,
    rating,
    comment,
    createdAt: new Date().toISOString(),
  };
  db.reviews.unshift(review);
  order.reviewedAt = review.createdAt;
  await saveDatabase(db);
  return NextResponse.json({ review }, { status: 201 });
}
