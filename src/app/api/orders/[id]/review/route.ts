import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { getActiveSessionUser } from '@/lib/auth';
import { offloadImageToStorage } from '@/lib/media-storage';
import {
  createNotification,
  getDatabase,
  getOrderById,
  getStorageMode,
  insertReviewRow,
  saveDatabase,
  updateReviewReplyRow,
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
  const body = (await req.json().catch(() => ({}))) as {
    batchId?: string;
    rating?: number;
    comment?: string;
    photoUrl?: string;
  };

  const isSupabase = getStorageMode() === 'supabase';
  const db = await getDatabase();
  const order = isSupabase ? await getOrderById(id) : db.purchaseOrders.find((o) => o.id === id) || null;
  if (!order) {
    return NextResponse.json({ error: 'Pesanan tidak ditemukan.' }, { status: 404 });
  }
  if (order.exporterId !== user.id) {
    return NextResponse.json({ error: 'Hanya Buyer pemilik pesanan yang dapat memberi ulasan.' }, { status: 403 });
  }
  if (order.shipmentStage !== 'DELIVERED') {
    return NextResponse.json({ error: 'Ulasan hanya dapat dikirim setelah pesanan tiba (DELIVERED).' }, { status: 409 });
  }

  const rating = Math.round(Number(body.rating));
  if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
    return NextResponse.json({ error: 'Rating harus antara 1 sampai 5 bintang.' }, { status: 400 });
  }
  const comment = String(body.comment || '').trim().slice(0, 600);
  if (comment.length < 4) {
    return NextResponse.json({ error: 'Tuliskan ulasan minimal 4 karakter.' }, { status: 400 });
  }

  const alloc =
    order.allocations.find((a) => a.batchId === body.batchId) || order.allocations[0];
  if (!alloc) {
    return NextResponse.json({ error: 'Produk pada pesanan tidak ditemukan.' }, { status: 400 });
  }

  db.reviews = db.reviews || [];
  // Per-batch uniqueness (allows reviewing EVERY product in a multi-item order!)
  if (db.reviews.some((r) => r.orderId === order.id && r.batchId === alloc.batchId && r.buyerId === user.id)) {
    return NextResponse.json({ error: 'Anda sudah memberikan ulasan untuk produk ini.' }, { status: 409 });
  }

  let storedPhotoUrl: string | undefined;
  if (typeof body.photoUrl === 'string' && body.photoUrl.startsWith('data:image/') && body.photoUrl.length <= 600_000) {
    storedPhotoUrl = await offloadImageToStorage(body.photoUrl, 'nusa-products', `reviews/${alloc.batchId}`);
  }

  const nowIso = new Date().toISOString();
  const review = {
    id: `rev-${crypto.randomBytes(4).toString('hex')}`,
    orderId: order.id,
    batchId: alloc.batchId,
    sellerId: alloc.supplierId,
    buyerId: user.id,
    buyerName: user.name,
    rating,
    comment,
    photoUrl: storedPhotoUrl,
    createdAt: nowIso,
  };

  // Mark order.reviewedAt only once all distinct batches in the order have been reviewed
  const uniqueBatchIds = Array.from(new Set(order.allocations.map((a) => a.batchId)));
  const reviewedBatchIds = new Set(
    db.reviews.filter((r) => r.orderId === order.id && r.buyerId === user.id).map((r) => r.batchId)
  );
  reviewedBatchIds.add(alloc.batchId);
  if (uniqueBatchIds.every((bid) => reviewedBatchIds.has(bid))) {
    order.reviewedAt = nowIso;
  }

  if (isSupabase) {
    await insertReviewRow(review);
    if (order.reviewedAt) await upsertOrderRow(order);
  } else {
    db.reviews.unshift(review);
    await saveDatabase(db);
  }

  await createNotification({
    userId: alloc.supplierId,
    type: 'ORDER',
    title: `Ulasan Baru ${rating}★ untuk ${alloc.batchCode}`,
    body: `${user.name}: "${comment.slice(0, 100)}"`,
    href: `/product/${alloc.batchId}`,
  });

  return NextResponse.json({ review }, { status: 201 });
}

/** Seller reply to a buyer product review (Shopee / Tokopedia style) */
export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await getActiveSessionUser();
  if (auth.status !== 'OK') {
    return NextResponse.json({ error: auth.error }, { status: auth.httpStatus });
  }
  const user = auth.user;
  const { id } = await context.params;
  const body = (await req.json().catch(() => ({}))) as { reviewId?: string; sellerReply?: string };
  const reply = String(body.sellerReply || '').trim().slice(0, 500);
  if (reply.length < 3) {
    return NextResponse.json({ error: 'Tuliskan balasan minimal 3 karakter.' }, { status: 400 });
  }

  const db = await getDatabase();
  const rev = (db.reviews || []).find(
    (r) => r.id === body.reviewId || (r.orderId === id && r.sellerId === user.id)
  );
  if (!rev) {
    return NextResponse.json({ error: 'Ulasan tidak ditemukan.' }, { status: 404 });
  }
  if (rev.sellerId !== user.id && user.role !== 'admin') {
    return NextResponse.json({ error: 'Hanya penjual pemilik produk yang dapat membalas ulasan ini.' }, { status: 403 });
  }

  const nowIso = new Date().toISOString();
  await updateReviewReplyRow(rev.id, reply, nowIso);

  await createNotification({
    userId: rev.buyerId,
    type: 'ORDER',
    title: `Penjual Membalas Ulasan Anda`,
    body: `${user.organization || user.name}: "${reply.slice(0, 110)}"`,
    href: `/product/${rev.batchId}`,
  });

  return NextResponse.json({ ok: true, reviewId: rev.id, sellerReply: reply, sellerRepliedAt: nowIso });
}
