import { NextResponse } from 'next/server';
import { getSessionUserId } from '@/lib/auth';
import { deleteBatchRow, getDatabase, saveDatabase } from '@/lib/store';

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
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await context.params;
  const db = await getDatabase();
  const user = db.users.find((u) => u.id === userId);
  const batch = db.processedBatches.find((b) => b.id === id);
  if (!user || !batch) return NextResponse.json({ error: 'Batch tidak ditemukan' }, { status: 404 });

  if (batch.supplierId !== user.id && user.role !== 'admin') {
    return NextResponse.json({ error: 'Anda tidak berwenang mengubah batch ini' }, { status: 403 });
  }

  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  if (body.unitPriceUsd !== undefined) {
    const p = Number(body.unitPriceUsd);
    if (!Number.isFinite(p) || p < 1 || p > 50) {
      return NextResponse.json({ error: 'Harga USD/kg harus antara 1–50' }, { status: 400 });
    }
    batch.unitPriceUsd = p;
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
  if (typeof body.imageUrl === 'string' && isSafeImageUrl(body.imageUrl.trim())) {
    batch.imageUrl = body.imageUrl.trim();
  }

  await saveDatabase(db);
  return NextResponse.json({ batch });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await context.params;
  const db = await getDatabase();
  const user = db.users.find((u) => u.id === userId);
  const idx = db.processedBatches.findIndex((b) => b.id === id);
  if (!user || idx === -1) return NextResponse.json({ error: 'Batch tidak ditemukan' }, { status: 404 });

  const batch = db.processedBatches[idx];
  if (batch.supplierId !== user.id && user.role !== 'admin') {
    return NextResponse.json({ error: 'Anda tidak berwenang menghapus batch ini' }, { status: 403 });
  }

  const usedInActivePo = db.purchaseOrders.some(
    (po) => po.status !== 'REJECTED' && po.allocations.some((a) => a.batchId === batch.id)
  );
  if (usedInActivePo) {
    return NextResponse.json(
      { error: 'Batch sedang terikat dengan PO aktif dan tidak dapat dihapus' },
      { status: 409 }
    );
  }

  // Restore linked harvest lots to AVAILABLE
  for (const link of batch.links) {
    const lot = db.harvestLots.find((h) => h.id === link.harvestLotId);
    if (lot && lot.status === 'BATCHED') lot.status = 'AVAILABLE';
  }

  db.processedBatches.splice(idx, 1);
  await saveDatabase(db);
  await deleteBatchRow(id);
  return NextResponse.json({ ok: true, id });
}
