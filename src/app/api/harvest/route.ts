import { NextResponse } from 'next/server';
import { getDatabase, saveDatabase } from '@/lib/store';
import { CoffeeVariety, HarvestLot } from '@/lib/types';

const VALID_VARIETIES: CoffeeVariety[] = ['Arabika', 'Robusta', 'Liberika'];

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const farmerName = String(body.farmerName || '').trim();
  const cooperative = String(body.cooperative || '').trim();
  const region = String(body.region || '').trim();
  const variety = String(body.variety || 'Arabika') as CoffeeVariety;
  const weightKg = Number(body.weightKg);
  const moisturePct = Number(body.moisturePct);
  const farmGateIdrPerKg = Number(body.farmGateIdrPerKg);
  const latitude = Number(body.latitude);
  const longitude = Number(body.longitude);
  const eudrVerified = Boolean(body.eudrVerified);

  if (!farmerName || !cooperative || !region) {
    return NextResponse.json({ error: 'Nama petani, koperasi, dan wilayah wajib diisi' }, { status: 400 });
  }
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
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    return NextResponse.json({ error: 'Koordinat GPS tidak valid' }, { status: 400 });
  }

  const db = await getDatabase();
  const prefix = region.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() || 'INA';
  const lot: HarvestLot = {
    id: `hl-${Date.now()}`,
    code: `LOT-${prefix}-${String(db.harvestLots.length + 101).padStart(3, '0')}`,
    farmerName,
    cooperative,
    region,
    variety,
    weightKg,
    moisturePct,
    farmGateIdrPerKg,
    latitude,
    longitude,
    eudrVerified,
    status: 'AVAILABLE',
    harvestedAt: new Date().toISOString(),
  };

  db.harvestLots.unshift(lot);
  await saveDatabase(db);
  return NextResponse.json({ lot }, { status: 201 });
}
