import { NextResponse } from 'next/server';
import { getDatabase, saveDatabase } from '@/lib/store';
import { ProcessMethod, ProcessedBatch } from '@/lib/types';

const VALID_METHODS: ProcessMethod[] = ['Washed', 'Wet-Hulled', 'Natural', 'Honey'];

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const processorName = String(body.processorName || '').trim();
  const processMethod = String(body.processMethod || 'Washed') as ProcessMethod;
  const cuppingScore = Number(body.cuppingScore);
  const unitPriceUsd = Number(body.unitPriceUsd);
  const lotIds = Array.isArray(body.lotIds) ? body.lotIds.map(String) : [];

  if (!processorName) {
    return NextResponse.json({ error: 'Nama pengelola wajib diisi' }, { status: 400 });
  }
  if (!VALID_METHODS.includes(processMethod)) {
    return NextResponse.json({ error: 'Metode proses tidak valid' }, { status: 400 });
  }
  if (!Number.isFinite(cuppingScore) || cuppingScore < 70 || cuppingScore > 98) {
    return NextResponse.json({ error: 'Cupping score harus 70–98' }, { status: 400 });
  }
  if (!Number.isFinite(unitPriceUsd) || unitPriceUsd < 1 || unitPriceUsd > 50) {
    return NextResponse.json({ error: 'Harga USD/kg harus antara 1–50' }, { status: 400 });
  }
  if (lotIds.length === 0) {
    return NextResponse.json({ error: 'Pilih minimal 1 lot panen petani' }, { status: 400 });
  }

  const db = await getDatabase();
  const selectedLots = db.harvestLots.filter((l) => lotIds.includes(l.id) && l.status === 'AVAILABLE');
  if (selectedLots.length === 0) {
    return NextResponse.json({ error: 'Lot yang dipilih tidak tersedia untuk dibatch' }, { status: 400 });
  }

  const varieties = new Set(selectedLots.map((l) => l.variety));
  if (varieties.size > 1) {
    return NextResponse.json({ error: 'Satu batch harus berasal dari varietas yang sama' }, { status: 400 });
  }

  const totalWeight = selectedLots.reduce((s, l) => s + l.weightKg, 0);
  const readyKg = Math.round(totalWeight * 0.85);
  const avgMoisture = Number(
    (selectedLots.reduce((s, l) => s + l.moisturePct, 0) / selectedLots.length).toFixed(1)
  );
  const primary = selectedLots[0];
  const prefix = primary.region.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() || 'INA';

  const batch: ProcessedBatch = {
    id: `pb-${Date.now()}`,
    code: `BTC-${prefix}-${String(db.processedBatches.length + 401).padStart(3, '0')}`,
    processorName,
    region: primary.region,
    variety: primary.variety,
    processMethod,
    readyKg,
    availableKg: readyKg,
    moisturePct: avgMoisture,
    cuppingScore,
    unitPriceUsd,
    status: 'READY',
    links: selectedLots.map((l) => ({
      harvestLotId: l.id,
      allocatedKg: Math.round(l.weightKg * 0.85),
    })),
    createdAt: new Date().toISOString(),
  };

  for (const lot of selectedLots) {
    lot.status = 'BATCHED';
  }

  db.processedBatches.unshift(batch);
  await saveDatabase(db);
  return NextResponse.json({ batch }, { status: 201 });
}
