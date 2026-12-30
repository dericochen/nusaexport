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
import { checkRateLimit, getClientIp, mergeCartItems } from '@/lib/validation';
import type {
  AppLanguage,
  CartItemInput,
  DestinationCountry,
  Incoterms,
  LogisticsQuote,
  ShippingAddress,
  ShippingPriority,
} from '@/lib/types';

const VALID_PRIORITIES: ShippingPriority[] = ['FASTEST', 'CHEAPEST', 'BALANCED'];

export async function POST(req: Request) {
  const rl = checkRateLimit('marketplace_quote', getClientIp(req), 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Terlalu banyak perhitungan ongkir. Tunggu sebentar lalu coba lagi.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
    );
  }

  const body = (await req.json().catch(() => ({}))) as {
    items?: CartItemInput[];
    destinationCountry?: DestinationCountry;
    incoterms?: Incoterms;
    priority?: ShippingPriority | 'ECONOMY';
    selectedPortId?: string;
    shippingAddress?: Partial<ShippingAddress>;
    lang?: AppLanguage;
  };

  const lang: AppLanguage = body.lang === 'en' ? 'en' : 'id';
  const items = Array.isArray(body.items) ? body.items : [];
  const destinationCountry = String(body.destinationCountry || body.shippingAddress?.country || 'DE').trim();
  const incoterms: Incoterms = body.incoterms === 'FOB' ? 'FOB' : 'CIF';
  const rawPriority = String(body.priority || '').toUpperCase();
  const priority: ShippingPriority =
    rawPriority === 'FASTEST'
      ? 'FASTEST'
      : rawPriority === 'ECONOMY' || rawPriority === 'CHEAPEST'
      ? 'CHEAPEST'
      : VALID_PRIORITIES.includes(rawPriority as ShippingPriority)
      ? (rawPriority as ShippingPriority)
      : 'CHEAPEST';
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
    return NextResponse.json({ error: lang === 'en' ? 'Your cart is empty' : 'Keranjang kosong' }, { status: 400 });
  }
  if (destinationCountry.length < 2 || destinationCountry.length > 60) {
    return NextResponse.json(
      { error: lang === 'en' ? 'Enter a valid destination country name or code' : 'Masukkan nama atau kode negara tujuan yang valid' },
      { status: 400 }
    );
  }

  try {
    // Reject mismatched city vs country (e.g. "Medan, Germany")
    if (shippingAddress.city) {
      const check = await validateAddressMatchesCountry(destinationCountry, shippingAddress);
      if (!check.valid) {
        return NextResponse.json({ error: check.error }, { status: 400 });
      }
    }

    const mergedItems = mergeCartItems(items);
    const db = await getDatabase();
    const validBatches = mergedItems.map((item) => {
      const batch = db.processedBatches.find((b) => b.id === item.batchId && b.status === 'READY');
      if (!batch) throw new Error(`Batch ${item.batchId} tidak tersedia`);
      const isSample = item.orderType === 'SAMPLE';
      if (isSample && (item.qtyKg < 0.5 || item.qtyKg > 5)) {
        throw new Error(`Sampel ${batch.code} harus antara 0.5–5 kg`);
      }
      if (!isSample && (item.qtyKg < batch.minOrderKg || item.qtyKg > batch.availableKg)) {
        throw new Error(`Jumlah untuk ${batch.code} harus antara ${batch.minOrderKg}–${batch.availableKg} kg`);
      }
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
      lang,
    });

    const rule = getComplianceRule(destinationCountry);
    const countryLabel = resolveCountryName(destinationCountry);

    let liveEstimate: Parameters<typeof runShippingLogisticsAgent>[6];
    if (geminiEst) {
      const pickedOpt = geminiEst.portOptions.find((o) => o.id === geminiEst.selectedPortId);
      liveEstimate = {
        originPort,
        destinationPort: geminiEst.destinationPort,
        selectedPortId: geminiEst.selectedPortId,
        portOptions: geminiEst.portOptions,
        destinationCountryLabel: countryLabel,
        destinationCoords: destCoords || undefined,
        distanceKm: pickedOpt?.distanceKm ?? distanceKm ?? undefined,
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
        routeLegs: pickedOpt?.routeLegs,
      };
    } else {
      const portOptions = buildFallbackPortOptions({
        originPort,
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
        lang,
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
        routeLegs: picked.routeLegs,
        rationale:
          lang === 'en'
            ? `Compared ${portOptions.length} nearby routes from real coordinates to ${destCoords?.displayName || countryLabel} using ${picked.shippingMode} (${picked.carrierLabel}).`
            : `Perbandingan ${portOptions.length} rute terdekat dihitung dari koordinat nyata ke ${destCoords?.displayName || countryLabel} memakai ${picked.shippingMode} (${picked.carrierLabel}).`,
      };
    }

    const quote = await runShippingLogisticsAgent(
      db,
      mergedItems,
      destinationCountry,
      incoterms,
      priority,
      shippingAddress,
      liveEstimate,
      lang
    );
    return NextResponse.json({ quote });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Agen logistik gagal menghitung tarif' },
      { status: 400 }
    );
  }
}
