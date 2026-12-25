import { NextResponse } from 'next/server';
import { getSessionUserId } from '@/lib/auth';
import { getDatabase, saveDatabase } from '@/lib/store';
import type { ProcessMethod, ProcessedBatch } from '@/lib/types';

const VALID_METHODS: ProcessMethod[] = ['Washed', 'Wet-Hulled', 'Natural', 'Honey'];

function isSafeImageUrl(url: string): boolean {
  if (url.startsWith('/images/')) return true;
  if (url.startsWith('https://')) return true;
  if (url.startsWith('data:image/') && url.length <= 550_000) return true;
  return false;
}

export async function POST(req: Request) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: 'Silakan login sebagai Petani / Koperasi' }, { status: 401 });

  const db = await getDatabase();
  const producer = db.users.find((u) => u.id === userId);
  if (!producer || (producer.role !== 'supplier' && producer.role !== 'farmer')) {
    return NextResponse.json(
      { error: 'Hanya akun Petani / Koperasi yang dapat merilis batch' },
      { status: 403 }
    );
  }

  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const processMethod = String(body.processMethod || 'Washed') as ProcessMethod;
  const cuppingScore = Number(body.cuppingScore);
  const unitPriceUsd = Number(body.unitPriceUsd);
  const samplePriceUsdRaw = Number(body.samplePriceUsd);
  const samplePriceUsd =
    Number.isFinite(samplePriceUsdRaw) && samplePriceUsdRaw >= 5 && samplePriceUsdRaw <= 150
      ? samplePriceUsdRaw
      : Math.max(12, Math.round(unitPriceUsd * 2.2));
  const minOrderKg = Math.max(10, Math.min(5000, Number(body.minOrderKg) || 25));
  const tier1MinKg = Math.max(minOrderKg, Number(body.tier1MinKg) || 100);
  const tier1Pct = Math.max(0, Math.min(30, Number(body.tier1Pct) || 6));
  const tier2MinKg = Math.max(tier1MinKg + 1, Number(body.tier2MinKg) || 500);
  const tier2Pct = Math.max(tier1Pct, Math.min(35, Number(body.tier2Pct) || 12));
  const tastingNotes = String(body.tastingNotes || '').trim().slice(0, 180) || undefined;
  const screenSize = String(body.screenSize || '').trim().slice(0, 40) || undefined;
  const defectGrade = String(body.defectGrade || '').trim().slice(0, 40) || undefined;
  const certificateName = String(body.certificateName || '').trim().slice(0, 120) || undefined;
  const rawImg = String(body.imageUrl || '/images/slide-mill.jpg').trim();
  const imageUrl = isSafeImageUrl(rawImg) ? rawImg : '/images/slide-mill.jpg';
  const lotIds = Array.isArray(body.lotIds) ? body.lotIds.map(String) : [];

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
    return NextResponse.json({ error: 'Pilih minimal 1 lot panen' }, { status: 400 });
  }

  const approvedFarmerIds = new Set(
    db.partnerships
      .filter(
        (p) =>
          p.type === 'FARMER_TO_SUPPLIER' &&
          p.targetId === producer.id &&
          p.status === 'APPROVED'
      )
      .map((p) => p.applicantId)
  );
  approvedFarmerIds.add(producer.id);

  const selectedLots = db.harvestLots.filter(
    (l) => lotIds.includes(l.id) && l.status === 'AVAILABLE' && approvedFarmerIds.has(l.farmerId)
  );
  if (selectedLots.length === 0) {
    return NextResponse.json(
      { error: 'Lot tidak tersedia atau bukan milik Anda / mitra Anda' },
      { status: 400 }
    );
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
  const prefix = producer.region.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() || 'INA';

  const batch: ProcessedBatch = {
    id: `pb-${Date.now()}`,
    code: `BTC-${prefix}-${String(db.processedBatches.length + 401).padStart(3, '0')}`,
    supplierId: producer.id,
    processorName: producer.organization,
    region: producer.region,
    variety: primary.variety,
    processMethod,
    readyKg,
    availableKg: readyKg,
    minOrderKg,
    moisturePct: avgMoisture,
    cuppingScore,
    unitPriceUsd,
    samplePriceUsd,
    tastingNotes,
    screenSize,
    defectGrade,
    certificateName,
    wholesaleTiers: [
      { minKg: tier1MinKg, discountPct: tier1Pct },
      { minKg: tier2MinKg, discountPct: tier2Pct },
    ],
    featured: false,
    verifiedListing: producer.verified,
    imageUrl,
    status: 'READY',
    links: selectedLots.map((l) => ({
      harvestLotId: l.id,
      farmerId: l.farmerId,
      allocatedKg: Math.round(l.weightKg * 0.85),
    })),
    createdAt: new Date().toISOString(),
  };

  for (const lot of selectedLots) lot.status = 'BATCHED';

  db.processedBatches.unshift(batch);
  await saveDatabase(db);
  return NextResponse.json({ batch }, { status: 201 });
}
