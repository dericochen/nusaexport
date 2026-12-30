import { NextResponse } from 'next/server';
import { getActiveSessionUser } from '@/lib/auth';
import { offloadImageToStorage } from '@/lib/media-storage';
import {
  deleteBatchRow,
  getBatchById,
  getDatabase,
  getStorageMode,
  saveDatabase,
  upsertBatchRow,
} from '@/lib/store';
import type { PackagingVariant, WholesaleTier } from '@/lib/types';

function isSafeImageUrl(url: string): boolean {
  if (url.startsWith('/images/')) return true;
  if (url.startsWith('https://')) return true;
  if (url.startsWith('data:image/') && url.length <= 550_000) return true;
  return false;
}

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
  const isSupabase = getStorageMode() === 'supabase';
  const db = isSupabase ? null : await getDatabase();
  const batch = isSupabase ? await getBatchById(id) : db!.processedBatches.find((b) => b.id === id) || null;
  if (!batch) return NextResponse.json({ error: 'Batch tidak ditemukan' }, { status: 404 });

  if (batch.supplierId !== user.id && user.role !== 'admin') {
    return NextResponse.json({ error: 'Anda tidak berwenang mengubah produk ini' }, { status: 403 });
  }

  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  if (body.unitPriceUsd !== undefined) {
    const p = Number(body.unitPriceUsd);
    if (!Number.isFinite(p) || p < 1 || p > 50) {
      return NextResponse.json({ error: 'Harga USD/kg harus antara 1–50' }, { status: 400 });
    }
    batch.unitPriceUsd = p;
  }
  if (body.availableKg !== undefined) {
    const avail = Math.round(Number(body.availableKg));
    if (!Number.isFinite(avail) || avail < 0 || avail > 100_000) {
      return NextResponse.json({ error: 'Stok tersedia (kg) harus antara 0–100.000' }, { status: 400 });
    }
    batch.availableKg = avail;
    if (avail > batch.readyKg) batch.readyKg = avail;
    if (avail === 0 && batch.status === 'READY') batch.status = 'RESERVED';
    else if (avail > 0 && batch.status === 'RESERVED' && !batch.archived) batch.status = 'READY';
  }
  if (typeof body.archived === 'boolean') {
    batch.archived = body.archived;
  }
  if (body.cuppingScore !== undefined) {
    const c = Number(body.cuppingScore);
    if (!Number.isFinite(c) || c < 70 || c > 98) {
      return NextResponse.json({ error: 'Cupping score harus antara 70–98' }, { status: 400 });
    }
    batch.cuppingScore = c;
  }
  if (body.minOrderKg !== undefined) {
    batch.minOrderKg = Math.max(10, Math.min(5000, Number(body.minOrderKg) || batch.minOrderKg));
  }
  if (body.samplePriceUsd !== undefined) {
    const sp = Number(body.samplePriceUsd);
    batch.samplePriceUsd = Number.isFinite(sp) && sp >= 5 && sp <= 150 ? sp : undefined;
  }
  if (typeof body.tastingNotes === 'string') {
    batch.tastingNotes = body.tastingNotes.trim().slice(0, 180) || undefined;
  }
  if (typeof body.screenSize === 'string') {
    batch.screenSize = body.screenSize.trim().slice(0, 40) || undefined;
  }
  if (typeof body.defectGrade === 'string') {
    batch.defectGrade = body.defectGrade.trim().slice(0, 40) || undefined;
  }
  if (typeof body.certificateName === 'string') {
    batch.certificateName = body.certificateName.trim().slice(0, 120) || undefined;
  }
  if (Array.isArray(body.wholesaleTiers)) {
    const cleaned = (body.wholesaleTiers as WholesaleTier[])
      .map((t) => ({
        minKg: Math.max(batch.minOrderKg, Math.round(Number(t.minKg) || 0)),
        discountPct: Math.max(1, Math.min(35, Math.round(Number(t.discountPct) || 0))),
      }))
      .filter((t) => t.minKg > 0 && t.discountPct > 0)
      .sort((a, b) => a.minKg - b.minKg);
    if (cleaned.length > 0) batch.wholesaleTiers = cleaned;
  }
  if (Array.isArray(body.packagingVariants)) {
    batch.packagingVariants = body.packagingVariants as PackagingVariant[];
  }
  if (typeof body.imageUrl === 'string' && isSafeImageUrl(body.imageUrl.trim())) {
    const raw = body.imageUrl.trim();
    batch.imageUrl = raw.startsWith('data:image/')
      ? await offloadImageToStorage(raw, 'nusa-products', `batches/${user.id}`)
      : raw;
  }
  if (Array.isArray(body.galleryUrls)) {
    const nextGallery: string[] = [];
    for (const g of body.galleryUrls.slice(0, 6)) {
      if (typeof g === 'string' && isSafeImageUrl(g.trim())) {
        nextGallery.push(
          g.trim().startsWith('data:image/')
            ? await offloadImageToStorage(g.trim(), 'nusa-products', `batches/${user.id}`)
            : g.trim()
        );
      }
    }
    batch.galleryUrls = nextGallery;
  }

  await upsertBatchRow(batch, db || undefined);
  return NextResponse.json({ batch });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await getActiveSessionUser();
  if (auth.status !== 'OK') {
    return NextResponse.json({ error: auth.error }, { status: auth.httpStatus });
  }
  const user = auth.user;

  const { id } = await context.params;
  const db = await getDatabase();
  const idx = db.processedBatches.findIndex((b) => b.id === id);
  if (idx === -1) return NextResponse.json({ error: 'Batch tidak ditemukan' }, { status: 404 });

  const batch = db.processedBatches[idx];
  if (batch.supplierId !== user.id && user.role !== 'admin') {
    return NextResponse.json({ error: 'Anda tidak berwenang menghapus batch ini' }, { status: 403 });
  }

  const usedInActivePo = db.purchaseOrders.some(
    (po) => po.status !== 'REJECTED' && po.status !== 'CANCELLED' && po.allocations.some((a) => a.batchId === batch.id)
  );
  if (usedInActivePo) {
    return NextResponse.json(
      { error: 'Produk sedang terikat dengan pesanan aktif. Gunakan tombol Arsipkan untuk menyembunyikannya dari etalase.' },
      { status: 409 }
    );
  }

  for (const link of batch.links) {
    const lot = db.harvestLots.find((h) => h.id === link.harvestLotId);
    if (lot && lot.status === 'BATCHED') lot.status = 'AVAILABLE';
  }

  db.processedBatches.splice(idx, 1);
  await saveDatabase(db);
  await deleteBatchRow(id);
  return NextResponse.json({ ok: true, id });
}
