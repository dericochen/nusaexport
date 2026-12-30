import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { getActiveSessionUser } from '@/lib/auth';
import { offloadImageToStorage } from '@/lib/media-storage';
import { getDatabase, getStorageMode, saveDatabase, upsertBatchRow } from '@/lib/store';
import type { PackagingVariant, ProcessMethod, ProcessedBatch, WholesaleTier } from '@/lib/types';

function isSafeImageUrl(url: string): boolean {
  if (url.startsWith('/images/')) return true;
  if (url.startsWith('https://')) return true;
  if (url.startsWith('data:image/') && url.length <= 550_000) return true;
  return false;
}

const DEFAULT_VARIANTS: PackagingVariant[] = [
  { id: 'var-jute-25', label: 'Karung Goni 25 kg (Standard)', bagKg: 25, bagType: 'JUTE', priceMultiplier: 1.0 },
  { id: 'var-grainpro-60', label: 'GrainPro Hermetic 60 kg (Export)', bagKg: 60, bagType: 'GRAINPRO', priceMultiplier: 1.03 },
  { id: 'var-vacuum-10', label: 'Vacuum Sealed 10 kg (Specialty)', bagKg: 10, bagType: 'VACUUM', priceMultiplier: 1.07 },
];

export async function POST(req: Request) {
  const auth = await getActiveSessionUser();
  if (auth.status !== 'OK') {
    return NextResponse.json({ error: auth.error }, { status: auth.httpStatus });
  }
  const user = auth.user;
  if (user.role !== 'supplier' && user.role !== 'farmer') {
    return NextResponse.json({ error: 'Hanya akun Penjual (Petani / Koperasi) yang dapat merilis produk kopi' }, { status: 403 });
  }

  const db = await getDatabase();
  const body = (await req.json().catch(() => ({}))) as {
    harvestLotIds?: string[];
    lotIds?: string[];
    processMethod?: ProcessMethod;
    cuppingScore?: number;
    unitPriceUsd?: number;
    minOrderKg?: number;
    samplePriceUsd?: number;
    tier1MinKg?: number;
    tier1Pct?: number;
    tier2MinKg?: number;
    tier2Pct?: number;
    tastingNotes?: string;
    screenSize?: string;
    defectGrade?: string;
    certificateName?: string;
    wholesaleTiers?: WholesaleTier[];
    packagingVariants?: PackagingVariant[];
    galleryUrls?: string[];
    imageUrl?: string;
  };

  const lotIds = Array.isArray(body.harvestLotIds)
    ? body.harvestLotIds
    : Array.isArray(body.lotIds)
    ? body.lotIds
    : [];
  if (lotIds.length === 0) {
    return NextResponse.json({ error: 'Pilih minimal 1 lot panen kebun terlebih dahulu' }, { status: 400 });
  }

  const approvedFarmerIds = new Set(
    db.partnerships
      .filter((p) => p.type === 'FARMER_TO_SUPPLIER' && p.targetId === user.id && p.status === 'APPROVED')
      .map((p) => p.applicantId)
  );

  const selectedLots = db.harvestLots.filter(
    (l) =>
      lotIds.includes(l.id) &&
      l.status === 'AVAILABLE' &&
      (l.farmerId === user.id || approvedFarmerIds.has(l.farmerId))
  );

  if (selectedLots.length !== lotIds.length) {
    return NextResponse.json(
      { error: 'Beberapa lot panen tidak tersedia atau bukan milik kebun/mitra Anda' },
      { status: 400 }
    );
  }

  const variety = selectedLots[0].variety;
  if (selectedLots.some((l) => l.variety !== variety)) {
    return NextResponse.json(
      { error: 'Semua lot dalam satu produk harus memiliki varietas kopi yang sama' },
      { status: 400 }
    );
  }

  const readyKg = selectedLots.reduce((s, l) => s + l.weightKg, 0);
  const avgMoisture = Number(
    (selectedLots.reduce((s, l) => s + l.moisturePct * l.weightKg, 0) / readyKg).toFixed(1)
  );

  const cuppingScore = Number(body.cuppingScore);
  const unitPriceUsd = Number(body.unitPriceUsd);
  const processMethod: ProcessMethod =
    body.processMethod === 'Wet-Hulled' || body.processMethod === 'Natural' || body.processMethod === 'Honey'
      ? body.processMethod
      : 'Washed';

  if (!Number.isFinite(cuppingScore) || cuppingScore < 70 || cuppingScore > 98) {
    return NextResponse.json({ error: 'Cupping score harus antara 70–98' }, { status: 400 });
  }
  if (!Number.isFinite(unitPriceUsd) || unitPriceUsd < 1 || unitPriceUsd > 50) {
    return NextResponse.json({ error: 'Harga USD/kg harus antara 1–50' }, { status: 400 });
  }

  const minOrderKg = Math.max(
    10,
    Math.min(readyKg, Number.isFinite(Number(body.minOrderKg)) ? Math.round(Number(body.minOrderKg)) : 25)
  );

  let wholesaleTiers: WholesaleTier[] = [
    { minKg: 100, discountPct: 6 },
    { minKg: 500, discountPct: 12 },
  ];
  if (Array.isArray(body.wholesaleTiers) && body.wholesaleTiers.length > 0) {
    const cleaned = body.wholesaleTiers
      .map((t) => ({
        minKg: Math.max(minOrderKg, Math.round(Number(t.minKg) || 0)),
        discountPct: Math.max(1, Math.min(35, Math.round(Number(t.discountPct) || 0))),
      }))
      .filter((t) => t.minKg > 0 && t.discountPct > 0)
      .sort((a, b) => a.minKg - b.minKg);
    if (cleaned.length > 0) wholesaleTiers = cleaned;
  } else if (body.tier1Pct || body.tier2Pct) {
    const built = [
      { minKg: Math.max(minOrderKg, Math.round(Number(body.tier1MinKg) || 100)), discountPct: Math.max(0, Math.min(30, Math.round(Number(body.tier1Pct) || 0))) },
      { minKg: Math.max(minOrderKg, Math.round(Number(body.tier2MinKg) || 500)), discountPct: Math.max(0, Math.min(35, Math.round(Number(body.tier2Pct) || 0))) },
    ].filter((t) => t.discountPct > 0);
    if (built.length > 0) wholesaleTiers = built;
  }

  const rawImg = typeof body.imageUrl === 'string' ? body.imageUrl.trim() : '';
  let imageUrl = rawImg && isSafeImageUrl(rawImg) ? rawImg : '/images/slide-mill.jpg';
  if (imageUrl.startsWith('data:image/')) {
    imageUrl = await offloadImageToStorage(imageUrl, 'nusa-products', `batches/${user.id}`);
  }

  const galleryUrls: string[] = [];
  if (Array.isArray(body.galleryUrls)) {
    for (const g of body.galleryUrls.slice(0, 5)) {
      if (typeof g === 'string' && isSafeImageUrl(g.trim())) {
        const stored = g.trim().startsWith('data:image/')
          ? await offloadImageToStorage(g.trim(), 'nusa-products', `batches/${user.id}`)
          : g.trim();
        galleryUrls.push(stored);
      }
    }
  }
  if (!galleryUrls.includes(imageUrl)) galleryUrls.unshift(imageUrl);

  const samplePriceUsd =
    Number.isFinite(Number(body.samplePriceUsd)) && Number(body.samplePriceUsd) >= 5 && Number(body.samplePriceUsd) <= 150
      ? Number(Number(body.samplePriceUsd).toFixed(2))
      : Math.max(12, Math.round(unitPriceUsd * 2.2));

  // Collision-proof unique batch code (fixes length + 401 duplicate bug!)
  const regionSlug = selectedLots[0].region.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() || 'IDN';
  const uniqueSuffix = crypto.randomBytes(2).toString('hex').toUpperCase();
  const code = `BTC-${regionSlug}-${uniqueSuffix}`;

  const batch: ProcessedBatch = {
    id: `pb-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
    code,
    supplierId: user.id,
    processorName: user.organization || user.name,
    region: selectedLots[0].region,
    variety,
    processMethod,
    readyKg,
    availableKg: readyKg,
    minOrderKg,
    moisturePct: avgMoisture,
    cuppingScore,
    unitPriceUsd,
    samplePriceUsd,
    tastingNotes: body.tastingNotes ? String(body.tastingNotes).trim().slice(0, 180) : undefined,
    screenSize: body.screenSize ? String(body.screenSize).trim().slice(0, 40) : undefined,
    defectGrade: body.defectGrade ? String(body.defectGrade).trim().slice(0, 40) : undefined,
    certificateName: body.certificateName ? String(body.certificateName).trim().slice(0, 120) : undefined,
    wholesaleTiers,
    packagingVariants:
      Array.isArray(body.packagingVariants) && body.packagingVariants.length > 0
        ? body.packagingVariants
        : DEFAULT_VARIANTS,
    galleryUrls,
    archived: false,
    featured: false,
    verifiedListing: user.verified,
    imageUrl,
    status: 'READY',
    links: selectedLots.map((l) => ({
      harvestLotId: l.id,
      farmerId: l.farmerId,
      allocatedKg: l.weightKg,
    })),
    createdAt: new Date().toISOString(),
  };

  for (const lot of selectedLots) {
    lot.status = 'BATCHED';
  }
  db.processedBatches.unshift(batch);

  if (getStorageMode() === 'supabase') {
    await upsertBatchRow(batch);
    // Persist updated harvest_lots status
    await saveDatabase(db);
  } else {
    await saveDatabase(db);
  }

  return NextResponse.json({ batch }, { status: 201 });
}
