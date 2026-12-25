import { NextResponse } from 'next/server';
import { getSessionUserId } from '@/lib/auth';
import { getDatabase, saveDatabase } from '@/lib/store';
import type { CoffeeVariety, HarvestLot } from '@/lib/types';

const VALID_VARIETIES: CoffeeVariety[] = ['Arabika', 'Robusta', 'Liberika'];

export async function POST(req: Request) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: 'Silakan login sebagai Petani' }, { status: 401 });

  const db = await getDatabase();
  const farmer = db.users.find((u) => u.id === userId);
  if (!farmer || (farmer.role !== 'farmer' && farmer.role !== 'supplier')) {
    return NextResponse.json(
      { error: 'Hanya akun Petani / Koperasi yang dapat mencatat lot panen' },
      { status: 403 }
    );
  }

  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const variety = String(body.variety || 'Arabika') as CoffeeVariety;
  const weightKg = Number(body.weightKg);
  const moisturePct = Number(body.moisturePct);
  const farmGateIdrPerKg = Number(body.farmGateIdrPerKg);
  const latitude = Number(body.latitude);
  const longitude = Number(body.longitude);
  const eudrVerified = Boolean(body.eudrVerified);
  const geoJsonName = String(body.geoJsonName || '').trim().slice(0, 120) || undefined;
  const geoJsonSnippet = String(body.geoJsonSnippet || '').trim().slice(0, 2000) || undefined;

  if (!VALID_VARIETIES.includes(variety)) {
    return NextResponse.json({ error: 'Varietas tidak valid' }, { status: 400 });
  }
  if (!Number.isFinite(weightKg) || weightKg < 50 || weightKg > 20000) {
    return NextResponse.json({ error: 'Berat panen harus antara 50–20.000 kg' }, { status: 400 });
  }
  if (!Number.isFinite(moisturePct) || moisturePct < 8 || moisturePct > 20) {
    return NextResponse.json({ error: 'Kadar air harus antara 8–20%' }, { status: 400 });
  }
  if (!Number.isFinite(farmGateIdrPerKg) || farmGateIdrPerKg < 10000) {
    return NextResponse.json({ error: 'Harga petani minimal Rp10.000/kg' }, { status: 400 });
  }
  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -11.5 ||
    latitude > 6.5 ||
    longitude < 94.5 ||
    longitude > 141.5
  ) {
    return NextResponse.json(
      { error: 'Koordinat GPS harus berada di wilayah Indonesia (lat -11.5..6.5, lng 94.5..141.5)' },
      { status: 400 }
    );
  }

  const prefix = farmer.region.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() || 'INA';
  const lot: HarvestLot = {
    id: `hl-${Date.now()}`,
    code: `LOT-${prefix}-${String(db.harvestLots.length + 101).padStart(3, '0')}`,
    farmerId: farmer.id,
    farmerName: farmer.name,
    cooperative: farmer.organization,
    region: farmer.region,
    variety,
    weightKg,
    moisturePct,
    farmGateIdrPerKg,
    latitude,
    longitude,
    eudrVerified,
    geoJsonName,
    geoJsonSnippet,
    status: 'AVAILABLE',
    harvestedAt: new Date().toISOString(),
  };

  db.harvestLots.unshift(lot);
  await saveDatabase(db);
  return NextResponse.json({ lot }, { status: 201 });
}
