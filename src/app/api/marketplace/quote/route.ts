import { NextResponse } from 'next/server';
import {
  fetchUsdIdrRate,
  getComplianceRule,
  getEffectiveWholesalePrice,
  runShippingLogisticsAgent,
} from '@/lib/agent';
import {
  buildFallbackPortOptions,
  estimateShippingWithGemini,
  geocodeAddress,
  haversineDistanceKm,
  isDomesticIndonesia,
  pickOriginPort,
  resolveCountryName,
  validateAddressMatchesCountry,
} from '@/lib/shipping';
import { getDatabase } from '@/lib/store';
import type {
  CartItemInput,
  DestinationCountry,
  Incoterms,
  LogisticsQuote,
  ShippingAddress,
  ShippingPriority,
} from '@/lib/types';

const VALID_PRIORITIES: ShippingPriority[] = ['BALANCED', 'FASTEST', 'CHEAPEST'];
const ipBuckets = new Map<string, number[]>();
const WINDOW_MS = 60_000;
const MAX_PER_MIN = 20;

export async function POST(req: Request) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'anon';
  const now = Date.now();
  const hits = (ipBuckets.get(ip) || []).filter((ts) => now - ts < WINDOW_MS);
  if (hits.length >= MAX_PER_MIN) {
    return NextResponse.json(
      { error: 'Terlalu banyak perhitungan ongkir. Tunggu sebentar lalu coba lagi.' },
      { status: 429 }
    );
  }
  hits.push(now);
  ipBuckets.set(ip, hits);

  const body = (await req.json().catch(() => ({}))) as {
    items?: CartItemInput[];
    destinationCountry?: DestinationCountry;
    incoterms?: Incoterms;
    priority?: ShippingPriority;
    selectedPortId?: string;
    shippingAddress?: Partial<ShippingAddress>;
  };

  const items = Array.isArray(body.items) ? body.items : [];
  const destinationCountry = String(body.destinationCountry || body.shippingAddress?.country || 'DE').trim();
  const incoterms: Incoterms = body.incoterms === 'FOB' ? 'FOB' : 'CIF';
  const priority: ShippingPriority = VALID_PRIORITIES.includes(body.priority as ShippingPriority)
    ? (body.priority as ShippingPriority)
    : 'BALANCED';
  const selectedPortId = body.selectedPortId ? String(body.selectedPortId).trim() : undefined;
  const shippingAddress: Partial<ShippingAddress> = {
    streetAddress: String(body.shippingAddress?.streetAddress || '').trim(),
    district: String(body.shippingAddress?.district || '').trim() || undefined,
    city: String(body.shippingAddress?.city || '').trim(),
    province: String(body.shippingAddress?.province || '').trim() || undefined,
    postalCode: String(body.shippingAddress?.postalCode || '').trim(),
    country: destinationCountry,
  };

  if (items.length === 0) {
    return NextResponse.json({ error: 'Keranjang kosong' }, { status: 400 });
  }
  if (destinationCountry.length < 2 || destinationCountry.length > 60) {
    return NextResponse.json({ error: 'Masukkan nama atau kode negara tujuan yang valid' }, { status: 400 });
  }

  try {
    // Reject mismatched city vs country (e.g. "Medan, Germany")
    if (shippingAddress.city) {
      const check = await validateAddressMatchesCountry(destinationCountry, shippingAddress);
      if (!check.valid) {
        return NextResponse.json({ error: check.error }, { status: 400 });
      }
    }

    const db = await getDatabase();
    const validBatches = items.map((item) => {
      const batch = db.processedBatches.find((b) => b.id === item.batchId && b.status === 'READY');
      if (!batch) throw new Error(`Batch ${item.batchId} tidak tersedia`);
      const isSample = item.orderType === 'SAMPLE';
      const price = isSample
        ? batch.samplePriceUsd ?? Math.max(12, Math.round(batch.unitPriceUsd * 2.2))
        : getEffectiveWholesalePrice(batch, item.qtyKg).unitPriceUsd;
      return { batch, qtyKg: item.qtyKg, price, isSample };
    });

    const totalKg = validBatches.reduce((s, x) => s + x.qtyKg, 0);
    const grossWeightKg = Math.round(totalKg * 1.03 * 10) / 10;
    const allSample = validBatches.every((x) => x.isSample);
    const bagSize = allSample ? 1 : totalKg >= 300 ? 60 : 25;
    const bagCount = Math.ceil(totalKg / bagSize);
    const subtotalUsd = Number(validBatches.reduce((s, x) => s + x.price * x.qtyKg, 0).toFixed(2));
    const domestic = isDomesticIndonesia(destinationCountry);

    let suggestedMode: LogisticsQuote['shippingMode'] = 'Sea LCL';
    if (domestic) suggestedMode = 'Domestic Cargo';
    else if (allSample || (priority === 'FASTEST' && totalKg <= 1000)) suggestedMode = 'Air Freight';
    else if (totalKg >= 12000) suggestedMode = 'Sea FCL 20ft';
    else if (totalKg <= 80 && priority !== 'CHEAPEST') suggestedMode = 'Air Freight';

    const { portName: originPort, coords: originCoords } = pickOriginPort(
      validBatches.map((x) => x.batch.region)
    );
    const [destCoords, fx] = await Promise.all([
      geocodeAddress(destinationCountry, shippingAddress),
      fetchUsdIdrRate(),
    ]);
    const distanceKm = destCoords
      ? haversineDistanceKm(originCoords.lat, originCoords.lng, destCoords.lat, destCoords.lng)
      : null;

    const geminiEst = await estimateShippingWithGemini({
      originPort,
      originCoords,
      destinationCountry,
      destCoords,
      shippingAddress,
      selectedPortId,
      distanceKm,
      totalKg,
      grossWeightKg,
      bagCount,
      subtotalUsd,
      incoterms,
      priority,
      allSample,
      fxRateIdr: fx.rate,
      suggestedMode,
    });

    const rule = getComplianceRule(destinationCountry);
    const countryLabel = resolveCountryName(destinationCountry);

    let liveEstimate: Parameters<typeof runShippingLogisticsAgent>[6];
    if (geminiEst) {
      liveEstimate = {
        originPort,
        destinationPort: geminiEst.destinationPort,
        selectedPortId: geminiEst.selectedPortId,
        portOptions: geminiEst.portOptions,
        destinationCountryLabel: countryLabel,
        destinationCoords: destCoords || undefined,
        distanceKm:
          geminiEst.portOptions.find((o) => o.id === geminiEst.selectedPortId)?.distanceKm ??
          distanceKm ??
          undefined,
        shippingMode: geminiEst.shippingMode,
        carrierLabel: geminiEst.carrierLabel,
        etaDays: geminiEst.etaDays,
        freightUsd: geminiEst.freightUsd,
        lastMileUsd: geminiEst.lastMileUsd,
        exportHandlingUsd: geminiEst.exportHandlingUsd,
        insuranceUsd: geminiEst.insuranceUsd,
        importDutyPct: geminiEst.importDutyPct,
        vatPct: geminiEst.vatPct,
        tariffScheme: geminiEst.tariffScheme,
        hsCode: geminiEst.hsCode,
        requiredDocs: geminiEst.requiredDocs,
        estimationSource: geminiEst.estimationSource,
        rationale: geminiEst.rationale,
        sources: geminiEst.sources,
      };
    } else {
      const portOptions = buildFallbackPortOptions({
        country: destinationCountry,
        city: shippingAddress.city,
        originCoords,
        destCoords,
        distanceKm,
        totalKg,
        subtotalUsd,
        incoterms,
        priority,
        allSample,
        domestic,
        importDutyPct: rule.importDutyPct,
        vatPct: rule.vatPct,
      });
      const picked =
        (selectedPortId ? portOptions.find((o) => o.id === selectedPortId) : undefined) ||
        portOptions.find((o) => o.recommended) ||
        portOptions[0];
      liveEstimate = {
        originPort,
        destinationPort: picked.portName,
        selectedPortId: picked.id,
        portOptions,
        destinationCountryLabel: countryLabel,
        destinationCoords: destCoords || undefined,
        distanceKm: picked.distanceKm ?? distanceKm ?? undefined,
        shippingMode: picked.shippingMode,
        carrierLabel: picked.carrierLabel,
        etaDays: picked.etaDays,
        freightUsd: picked.freightUsd,
        lastMileUsd: picked.lastMileUsd,
        exportHandlingUsd: picked.exportHandlingUsd,
        insuranceUsd: picked.insuranceUsd,
        importDutyPct: rule.importDutyPct,
        vatPct: rule.vatPct,
        tariffScheme: rule.tariffScheme,
        hsCode: rule.hsCode,
        requiredDocs: rule.docs,
        estimationSource: 'haversine-distance-fallback',
        rationale: `Perbandingan ${portOptions.length} pelabuhan/bandara terdekat dihitung dari koordinat nyata ke ${destCoords?.displayName || countryLabel}.`,
      };
    }

    const quote = await runShippingLogisticsAgent(
      db,
      items,
      destinationCountry,
      incoterms,
      priority,
      shippingAddress,
      liveEstimate
    );
    return NextResponse.json({ quote });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Agen logistik gagal menghitung tarif' },
      { status: 400 }
    );
  }
}
