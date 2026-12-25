import { NextResponse } from 'next/server';
import { getSessionUserId } from '@/lib/auth';
import { deleteHarvestLotRow, getDatabase, saveDatabase } from '@/lib/store';
import type { CoffeeVariety } from '@/lib/types';

const VALID_VARIETIES: CoffeeVariety[] = ['Arabika', 'Robusta', 'Liberika'];

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await context.params;
  const db = await getDatabase();
  const user = db.users.find((u) => u.id === userId);
  const lot = db.harvestLots.find((l) => l.id === id);
  if (!user || !lot) return NextResponse.json({ error: 'Lot panen tidak ditemukan' }, { status: 404 });

  if (lot.farmerId !== user.id && user.role !== 'admin') {
    return NextResponse.json({ error: 'Anda tidak berwenang mengubah lot ini' }, { status: 403 });
  }
  if (lot.status === 'LOCKED') {
    return NextResponse.json({ error: 'Lot yang sudah terkunci PO tidak dapat diubah' }, { status: 409 });
  }

  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  if (body.variety && VALID_VARIETIES.includes(body.variety as CoffeeVariety)) {
    lot.variety = body.variety as CoffeeVariety;
  }
  if (body.weightKg !== undefined) {
    const w = Number(body.weightKg);
    if (!Number.isFinite(w) || w < 50 || w > 20000) {
      return NextResponse.json({ error: 'Berat panen harus antara 50–20.000 kg' }, { status: 400 });
    }
    lot.weightKg = w;
  }
  if (body.moisturePct !== undefined) {
    const m = Number(body.moisturePct);
    if (!Number.isFinite(m) || m < 8 || m > 20) {
      return NextResponse.json({ error: 'Kadar air harus antara 8–20%' }, { status: 400 });
    }
    lot.moisturePct = m;
  }
  if (body.farmGateIdrPerKg !== undefined) {
    const p = Number(body.farmGateIdrPerKg);
    if (!Number.isFinite(p) || p < 10000) {
      return NextResponse.json({ error: 'Harga petani minimal Rp10.000/kg' }, { status: 400 });
    }
    lot.farmGateIdrPerKg = p;
  }
  if (body.latitude !== undefined && body.longitude !== undefined) {
    const lat = Number(body.latitude);
    const lng = Number(body.longitude);
    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -11.5 ||
      lat > 6.5 ||
      lng < 94.5 ||
      lng > 141.5
    ) {
      return NextResponse.json(
        { error: 'Koordinat GPS harus berada di wilayah Indonesia' },
        { status: 400 }
      );
    }
    lot.latitude = lat;
    lot.longitude = lng;
  }
  if (typeof body.eudrVerified === 'boolean') lot.eudrVerified = body.eudrVerified;
  if (typeof body.geoJsonName === 'string') {
    lot.geoJsonName = body.geoJsonName.trim().slice(0, 120) || undefined;
  }

  await saveDatabase(db);
  return NextResponse.json({ lot });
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
  const idx = db.harvestLots.findIndex((l) => l.id === id);
  if (!user || idx === -1) return NextResponse.json({ error: 'Lot panen tidak ditemukan' }, { status: 404 });

  const lot = db.harvestLots[idx];
  if (lot.farmerId !== user.id && user.role !== 'admin') {
    return NextResponse.json({ error: 'Anda tidak berwenang menghapus lot ini' }, { status: 403 });
  }
  if (lot.status !== 'AVAILABLE') {
    return NextResponse.json(
      { error: 'Hanya lot berstatus Tersedia (belum dibatch/dikunci) yang dapat dihapus' },
      { status: 409 }
    );
  }

  db.harvestLots.splice(idx, 1);
  await saveDatabase(db);
  await deleteHarvestLotRow(id);
  return NextResponse.json({ ok: true, id });
}
