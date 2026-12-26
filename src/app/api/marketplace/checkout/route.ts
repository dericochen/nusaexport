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
import { getDatabase, saveDatabase } from '@/lib/store';
import {
  evaluateVoucher,
  findActiveContract,
  redeemVoucherAtomic,
  withVoucherLock,
} from '@/lib/vouchers';
import type {
  CartItemInput,
  DestinationCountry,
  Incoterms,
  LogisticsQuote,
  ShippingAddress,
  ShippingPriority,
} from '@/lib/types';

const VALID_PRIORITIES: ShippingPriority[] = ['BALANCED', 'FASTEST', 'CHEAPEST'];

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
    priority?: ShippingPriority;
    selectedPortId?: string;
    voucherCode?: string;
    shippingAddress?: Partial<ShippingAddress>;
  };

  const items = Array.isArray(body.items) ? body.items : [];
  const voucherCode = body.voucherCode ? String(body.voucherCode).trim().toUpperCase() : undefined;
  const rawAddr = body.shippingAddress || {};
  const destinationCountry = String(body.destinationCountry || rawAddr.country || 'SG').trim();
  const incoterms: Incoterms = body.incoterms === 'FOB' ? 'FOB' : 'CIF';
  const priority: ShippingPriority = VALID_PRIORITIES.includes(body.priority as ShippingPriority)
    ? (body.priority as ShippingPriority)
    : 'BALANCED';
  const selectedPortId = body.selectedPortId ? String(body.selectedPortId).trim() : undefined;

  const shippingAddress: ShippingAddress = {
    recipientName: String(rawAddr.recipientName || '').trim(),
    phone: String(rawAddr.phone || '').trim(),
    streetAddress: String(rawAddr.streetAddress || '').trim(),
    village: String(rawAddr.village || '').trim() || undefined,
    district: String(rawAddr.district || '').trim() || undefined,
    city: String(rawAddr.city || '').trim(),
    province: String(rawAddr.province || '').trim() || undefined,
    postalCode: String(rawAddr.postalCode || '').trim(),
    country: resolveCountryName(destinationCountry),
  };

  if (items.length === 0) {
    return NextResponse.json({ error: 'Keranjang masih kosong' }, { status: 400 });
  }
  if (destinationCountry.length < 2 || destinationCountry.length > 60) {
    return NextResponse.json({ error: 'Negara tujuan tidak valid' }, { status: 400 });
  }
  if (
    shippingAddress.recipientName.length < 2 ||
    shippingAddress.phone.length < 7 ||
    shippingAddress.streetAddress.length < 6 ||
    shippingAddress.city.length < 2 ||
    shippingAddress.postalCode.length < 3
  ) {
    return NextResponse.json(
      { error: 'Lengkapi alamat pengiriman: nama penerima, nomor telepon, alamat jalan, kota, dan kode pos.' },
      { status: 400 }
    );
  }

  try {
    const check = await validateAddressMatchesCountry(destinationCountry, shippingAddress);
    if (!check.valid) {
      return NextResponse.json({ error: check.error }, { status: 400 });
    }

    const validBatches = items.map((item) => {
      const batch = db.processedBatches.find((b) => b.id === item.batchId && b.status === 'READY');
      if (!batch) throw new Error(`Batch ${item.batchId} tidak tersedia`);
      const isSample = item.orderType === 'SAMPLE';
      const activeContract = !isSample ? findActiveContract(db.contracts, user.id, batch.id) : undefined;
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
    });

    const rule = getComplianceRule(destinationCountry);
    let liveEstimate: Parameters<typeof runMarketplaceCheckoutAgent>[7];
    if (geminiEst) {
      liveEstimate = {
        originPort,
        destinationPort: geminiEst.destinationPort,
        selectedPortId: geminiEst.selectedPortId,
        portOptions: geminiEst.portOptions,
        destinationCountryLabel: resolveCountryName(destinationCountry),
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
      };
    }

    // Execute checkout inside atomic voucher lock if a voucher code is supplied
    const sellerIds = validBatches.map((x) => x.batch.supplierId);
    const finalizeOrder = async () => {
      let voucherDiscountUsd = 0;
      let appliedCode: string | undefined;
      if (voucherCode) {
        const freshDb = await getDatabase();
        const checkV = evaluateVoucher(
          freshDb.vouchers || [],
          voucherCode,
          user.id,
          subtotalUsd,
          totalKg,
          sellerIds
        );
        if (!checkV.ok) {
          throw new Error(checkV.error);
        }
        const okRedeem = redeemVoucherAtomic(freshDb, voucherCode, user.id);
        if (!okRedeem) {
          throw new Error(`Kuota voucher "${voucherCode}" baru saja habis digunakan pembeli lain.`);
        }
        // Sync updated voucher counters into our db object before saveDatabase
        db.vouchers = freshDb.vouchers;
        voucherDiscountUsd = checkV.discountUsd;
        appliedCode = checkV.voucher.code;
      }

      const result = await runMarketplaceCheckoutAgent(
        db,
        user,
        items,
        destinationCountry,
        incoterms,
        priority,
        shippingAddress,
        liveEstimate
      );

      // Apply locked contract pricing override if any batch has an ACTIVE annual contract
      const contractItems = validBatches.filter((x) => x.contractId);
      if (contractItems.length > 0) {
        result.stagedOrder.contractId = contractItems[0].contractId;
        const contractSubtotal = validBatches.reduce((s, x) => s + x.price * x.qtyKg, 0);
        const diff = subtotalUsd - contractSubtotal;
        if (Math.abs(diff) > 0.001) {
          result.stagedOrder.totalUsd = Number(Math.max(1, result.stagedOrder.totalUsd - diff).toFixed(2));
        }
        result.stagedOrder.auditEvents = result.stagedOrder.auditEvents || [];
        result.stagedOrder.auditEvents.push({
          at: new Date().toISOString(),
          actor: 'Sistem Kontrak',
          role: 'system',
          event: 'CONTRACT_PRICE_LOCKED',
          detail: `Harga kontrak tahunan aktif (${contractItems[0].contractId}) diterapkan otomatis.`,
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
