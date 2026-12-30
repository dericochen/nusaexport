import { NextResponse } from 'next/server';
import {
  fetchUsdIdrRate,
  getComplianceRule,
  getEffectiveWholesalePrice,
  runMarketplaceCheckoutAgent,
} from '@/lib/agent';
import { getSessionUserId } from '@/lib/auth';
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
import { getDatabase, getStorageMode, redeemVoucherInDb, saveDatabase } from '@/lib/store';
import { mergeCartItems, validateFullShippingAddress } from '@/lib/validation';
import {
  computeDiscountForSeller,
  evaluateVoucher,
  findActiveContract,
  redeemVoucherAtomic,
  withVoucherLock,
} from '@/lib/vouchers';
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
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json(
      { error: 'Silakan masuk atau daftar akun untuk menyelesaikan checkout' },
      { status: 401 }
    );
  }

  const db = await getDatabase();
  const user = db.users.find((u) => u.id === userId);
  if (!user) return NextResponse.json({ error: 'Akun tidak ditemukan' }, { status: 404 });

  const body = (await req.json().catch(() => ({}))) as {
    items?: CartItemInput[];
    destinationCountry?: DestinationCountry;
    incoterms?: Incoterms;
    priority?: ShippingPriority | 'ECONOMY';
    selectedPortId?: string;
    voucherCode?: string;
    buyerNote?: string;
    shippingAddress?: Partial<ShippingAddress>;
    lang?: AppLanguage;
  };

  const lang: AppLanguage = body.lang === 'en' ? 'en' : 'id';
  const items = Array.isArray(body.items) ? body.items : [];
  const voucherCode = body.voucherCode ? String(body.voucherCode).trim().toUpperCase() : undefined;
  const rawAddr = body.shippingAddress || {};
  const destinationCountry = String(body.destinationCountry || rawAddr.country || 'SG').trim();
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

  const shippingAddress: ShippingAddress = {
    recipientName: String(rawAddr.recipientName || '').trim(),
    phone: String(rawAddr.phone || '').trim(),
    streetAddress: String(rawAddr.streetAddress || '').trim(),
    addressDetail: String(rawAddr.addressDetail || '').trim().slice(0, 200) || undefined,
    village: String(rawAddr.village || '').trim() || undefined,
    district: String(rawAddr.district || '').trim() || undefined,
    city: String(rawAddr.city || '').trim(),
    province: String(rawAddr.province || '').trim() || undefined,
    postalCode: String(rawAddr.postalCode || '').trim(),
    country: resolveCountryName(destinationCountry),
  };

  if (items.length === 0) {
    return NextResponse.json(
      { error: lang === 'en' ? 'Your cart is empty' : 'Keranjang masih kosong' },
      { status: 400 }
    );
  }
  if (destinationCountry.length < 2 || destinationCountry.length > 60) {
    return NextResponse.json(
      { error: lang === 'en' ? 'Invalid destination country' : 'Negara tujuan tidak valid' },
      { status: 400 }
    );
  }
  const addrCheck = validateFullShippingAddress(shippingAddress, lang);
  if (!addrCheck.valid) {
    return NextResponse.json(
      { error: addrCheck.error, missing: addrCheck.missing },
      { status: 400 }
    );
  }

  try {
    const check = await validateAddressMatchesCountry(destinationCountry, shippingAddress);
    if (!check.valid) {
      return NextResponse.json({ error: check.error }, { status: 400 });
    }

    const mergedItems = mergeCartItems(items);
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
      const activeContract = !isSample ? findActiveContract(db.contracts, user.id, batch.id, item.qtyKg) : undefined;
      const price = activeContract
        ? activeContract.fixedUnitPriceUsd
        : isSample
        ? batch.samplePriceUsd ?? Math.max(12, Math.round(batch.unitPriceUsd * 2.2))
        : getEffectiveWholesalePrice(batch, item.qtyKg).unitPriceUsd;
      return { batch, qtyKg: item.qtyKg, price, isSample, contractId: activeContract?.id };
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
      lang: body.lang === 'en' ? 'en' : 'id',
    });

    const rule = getComplianceRule(destinationCountry);
    let liveEstimate: Parameters<typeof runMarketplaceCheckoutAgent>[7];
    if (geminiEst) {
      const pickedOpt = geminiEst.portOptions.find((o) => o.id === geminiEst.selectedPortId);
      liveEstimate = {
        originPort,
        destinationPort: geminiEst.destinationPort,
        selectedPortId: geminiEst.selectedPortId,
        portOptions: geminiEst.portOptions,
        destinationCountryLabel: resolveCountryName(destinationCountry),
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
        lang: body.lang === 'en' ? 'en' : 'id',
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
        destinationCountryLabel: resolveCountryName(destinationCountry),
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
      };
    }

    // Execute checkout with cross-instance Postgres atomic voucher RPC (or local mutex fallback)
    const sellerIds = validBatches.map((x) => x.batch.supplierId);
    const voucherLines = validBatches.map((x) => ({
      sellerId: x.batch.supplierId,
      subtotalUsd: Number((x.price * x.qtyKg).toFixed(2)),
      qtyKg: x.qtyKg,
    }));
    const finalizeOrder = async () => {
      let voucherDiscountUsd = 0;
      let appliedCode: string | undefined;
      if (voucherCode) {
        if (getStorageMode() === 'supabase') {
          const freshDb = await getDatabase();
          const checkV = evaluateVoucher(
            freshDb.vouchers || [],
            voucherCode,
            user.id,
            subtotalUsd,
            totalKg,
            sellerIds,
            voucherLines
          );
          if (!checkV.ok) throw new Error(checkV.error);
          const rpcRes = await redeemVoucherInDb(voucherCode, user.id);
          if (!rpcRes || !rpcRes.ok || !rpcRes.voucher) {
            throw new Error(rpcRes?.error || `Kuota voucher "${voucherCode}" baru saja habis digunakan pembeli lain.`);
          }
          const matchedSub = voucherLines
            .filter((l) => l.sellerId === rpcRes.voucher!.sellerId)
            .reduce((s, l) => s + l.subtotalUsd, 0);
          voucherDiscountUsd = computeDiscountForSeller(rpcRes.voucher, matchedSub);
          appliedCode = rpcRes.voucher.code;
          // Sync latest voucher state so saveDatabase never regresses used_count
          const latestDb = await getDatabase();
          db.vouchers = latestDb.vouchers;
        } else {
          const freshDb = await getDatabase();
          const checkV = evaluateVoucher(
            freshDb.vouchers || [],
            voucherCode,
            user.id,
            subtotalUsd,
            totalKg,
            sellerIds,
            voucherLines
          );
          if (!checkV.ok) throw new Error(checkV.error);
          const okRedeem = redeemVoucherAtomic(freshDb, voucherCode, user.id);
          if (!okRedeem) {
            throw new Error(`Kuota voucher "${voucherCode}" baru saja habis digunakan pembeli lain.`);
          }
          db.vouchers = freshDb.vouchers;
          voucherDiscountUsd = checkV.discountUsd;
          appliedCode = checkV.voucher.code;
        }
      }

      const result = await runMarketplaceCheckoutAgent(
        db,
        user,
        mergedItems,
        destinationCountry,
        incoterms,
        priority,
        shippingAddress,
        liveEstimate,
        lang
      );

      // Apply locked contract pricing tracking & increment fulfilledKg on active contracts
      const contractItems = validBatches.filter((x) => x.contractId);
      if (contractItems.length > 0) {
        result.stagedOrder.contractId = contractItems[0].contractId;
        for (const ci of contractItems) {
          const ctr = (db.contracts || []).find((c) => c.id === ci.contractId);
          if (ctr) {
            ctr.fulfilledKg = (ctr.fulfilledKg ?? 0) + ci.qtyKg;
            ctr.updatedAt = new Date().toISOString();
          }
        }
        result.stagedOrder.auditEvents = result.stagedOrder.auditEvents || [];
        result.stagedOrder.auditEvents.push({
          at: new Date().toISOString(),
          actor: 'Sistem Kontrak',
          role: 'system',
          event: 'CONTRACT_PRICE_LOCKED',
          detail: `Harga kontrak tahunan aktif (${contractItems[0].contractId}) diterapkan & kuota kontrak tercatat.`,
        });
      }

      if (appliedCode && voucherDiscountUsd > 0) {
        result.stagedOrder.voucherCode = appliedCode;
        result.stagedOrder.voucherDiscountUsd = voucherDiscountUsd;
        result.stagedOrder.totalUsd = Number(Math.max(1, result.stagedOrder.totalUsd - voucherDiscountUsd).toFixed(2));
        result.stagedOrder.totalIdr = Math.round(result.stagedOrder.totalUsd * result.stagedOrder.fxRateIdr);
        result.stagedOrder.auditEvents = result.stagedOrder.auditEvents || [];
        result.stagedOrder.auditEvents.push({
          at: new Date().toISOString(),
          actor: 'Sistem Voucher',
          role: 'system',
          event: 'VOUCHER_REDEEMED',
          detail: `Voucher ${appliedCode} berhasil dipakai (hemat $${voucherDiscountUsd.toFixed(2)}).`,
        });
      }

      const trimmedNote = typeof body.buyerNote === 'string' ? body.buyerNote.trim().slice(0, 300) : '';
      if (trimmedNote) {
        result.stagedOrder.buyerNote = trimmedNote;
      }

      result.stagedOrder.paymentStatus = 'UNPAID';
      result.stagedOrder.totalIdr = Math.round(result.stagedOrder.totalUsd * result.stagedOrder.fxRateIdr);
      await saveDatabase(db);
      return result;
    };

    const result = voucherCode
      ? await withVoucherLock(voucherCode, finalizeOrder)
      : await finalizeOrder();
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Checkout gagal diproses' },
      { status: 400 }
    );
  }
}
