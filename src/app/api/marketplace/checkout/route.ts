import { NextResponse } from 'next/server';
import {
  fetchUsdIdrRate,
  getComplianceRule,
  getEffectiveWholesalePrice,
  runMarketplaceCheckoutAgent,
} from '@/lib/agent';
import { getActiveSessionUser } from '@/lib/auth';
import { sendOrderEventEmail } from '@/lib/email';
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
import {
  createNotification,
  getDatabase,
  getStorageMode,
  getUserById,
  insertAgentRunRow,
  redeemVoucherInDb,
  saveDatabase,
  upsertContractRow,
  upsertOrderRow,
} from '@/lib/store';
import { mergeCartItems, validateFullShippingAddress } from '@/lib/validation';
import {
  computeDiscountForSeller,
  evaluateVoucher,
  findActiveContract,
  redeemVoucherAtomic,
  withVoucherLock,
} from '@/lib/vouchers';
import type {
  AgentRun,
  AppLanguage,
  CartItemInput,
  DestinationCountry,
  Incoterms,
  LogisticsQuote,
  PurchaseOrder,
  ShippingAddress,
  ShippingPriority,
} from '@/lib/types';

const VALID_PRIORITIES: ShippingPriority[] = ['FASTEST', 'CHEAPEST', 'BALANCED'];

export async function POST(req: Request) {
  const auth = await getActiveSessionUser();
  if (auth.status !== 'OK') {
    return NextResponse.json(
      { error: auth.status === 'SUSPENDED' ? auth.error : 'Silakan masuk atau daftar akun untuk menyelesaikan checkout' },
      { status: auth.httpStatus }
    );
  }
  const user = auth.user;

  const db = await getDatabase();
  const isSupabase = getStorageMode() === 'supabase';

  const body = (await req.json().catch(() => ({}))) as {
    items?: CartItemInput[];
    destinationCountry?: DestinationCountry;
    incoterms?: Incoterms;
    priority?: ShippingPriority | 'ECONOMY';
    selectedPortId?: string;
    voucherCode?: string;
    buyerNote?: string;
    buyerNotesBySeller?: Record<string, string>;
    shippingAddress?: Partial<ShippingAddress>;
    lang?: AppLanguage;
  };

  const lang: AppLanguage = body.lang === 'en' ? 'en' : 'id';
  const items = Array.isArray(body.items) ? body.items : [];
  const voucherCode = body.voucherCode ? String(body.voucherCode).trim().toUpperCase() : undefined;
  const rawAddr = body.shippingAddress || {};
  const destinationCountry = String(body.destinationCountry || rawAddr.country || 'ID').trim();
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
      const batch = db.processedBatches.find((b) => b.id === item.batchId && b.status === 'READY' && !b.archived);
      if (!batch) throw new Error(`Produk ${item.batchId} tidak tersedia atau sedang diarsipkan`);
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
      return { item, batch, qtyKg: item.qtyKg, price, isSample, contractId: activeContract?.id };
    });

    // SHOPEE / TOKOPEDIA SPLIT-ORDER ARCHITECTURE:
    // Automatically group items by Seller (supplierId) so each Seller receives an independent PO
    // with its own origin port, freight quote, bank transfer proof, tracking number, and reviews!
    const groupsBySeller = new Map<string, typeof validBatches>();
    for (const entry of validBatches) {
      const sid = entry.batch.supplierId;
      const arr = groupsBySeller.get(sid) || [];
      arr.push(entry);
      groupsBySeller.set(sid, arr);
    }
    const sellerGroups = Array.from(groupsBySeller.entries());

    const [destCoords, fx] = await Promise.all([
      geocodeAddress(destinationCountry, shippingAddress),
      fetchUsdIdrRate(),
    ]);
    const domestic = isDomesticIndonesia(destinationCountry);
    const rule = getComplianceRule(destinationCountry);

    // Pre-compute live logistics estimate for EACH seller group in parallel
    const preparedGroups = await Promise.all(
      sellerGroups.map(async ([sellerId, entries]) => {
        const totalKg = entries.reduce((s, x) => s + x.qtyKg, 0);
        const grossWeightKg = Math.round(totalKg * 1.03 * 10) / 10;
        const allSample = entries.every((x) => x.isSample);
        const bagSize = allSample ? 1 : totalKg >= 300 ? 60 : 25;
        const bagCount = Math.ceil(totalKg / bagSize);
        const subtotalUsd = Number(entries.reduce((s, x) => s + x.price * x.qtyKg, 0).toFixed(2));

        let suggestedMode: LogisticsQuote['shippingMode'] = 'Sea LCL';
        if (domestic) suggestedMode = 'Domestic Cargo';
        else if (allSample || (priority === 'FASTEST' && totalKg <= 1000)) suggestedMode = 'Air Freight';
        else if (totalKg >= 12000) suggestedMode = 'Sea FCL 20ft';
        else if (totalKg <= 80 && priority !== 'CHEAPEST') suggestedMode = 'Air Freight';

        const { portName: originPort, coords: originCoords } = pickOriginPort(
          entries.map((x) => x.batch.region)
        );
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

        return {
          sellerId,
          entries,
          groupItems: entries.map((e) => e.item),
          subtotalUsd,
          totalKg,
          liveEstimate,
        };
      })
    );

    const allSellerIds = validBatches.map((x) => x.batch.supplierId);
    const allSubtotalUsd = Number(validBatches.reduce((s, x) => s + x.price * x.qtyKg, 0).toFixed(2));
    const allTotalKg = validBatches.reduce((s, x) => s + x.qtyKg, 0);
    const voucherLines = validBatches.map((x) => ({
      sellerId: x.batch.supplierId,
      subtotalUsd: Number((x.price * x.qtyKg).toFixed(2)),
      qtyKg: x.qtyKg,
    }));

    const finalizeOrders = async () => {
      let appliedVoucherSellerId: string | null = null;
      let voucherDiscountUsd = 0;
      let appliedCode: string | undefined;

      if (voucherCode) {
        if (isSupabase) {
          const freshDb = await getDatabase();
          const checkV = evaluateVoucher(
            freshDb.vouchers || [],
            voucherCode,
            user.id,
            allSubtotalUsd,
            allTotalKg,
            allSellerIds,
            voucherLines
          );
          if (!checkV.ok) throw new Error(checkV.error);
          const rpcRes = await redeemVoucherInDb(voucherCode, user.id);
          if (!rpcRes || !rpcRes.ok || !rpcRes.voucher) {
            throw new Error(rpcRes?.error || `Kuota voucher "${voucherCode}" baru saja habis digunakan pembeli lain.`);
          }
          appliedVoucherSellerId = rpcRes.voucher.sellerId;
          const matchedSub = voucherLines
            .filter((l) => l.sellerId === rpcRes.voucher!.sellerId)
            .reduce((s, l) => s + l.subtotalUsd, 0);
          voucherDiscountUsd = computeDiscountForSeller(rpcRes.voucher, matchedSub);
          appliedCode = rpcRes.voucher.code;
        } else {
          const freshDb = await getDatabase();
          const checkV = evaluateVoucher(
            freshDb.vouchers || [],
            voucherCode,
            user.id,
            allSubtotalUsd,
            allTotalKg,
            allSellerIds,
            voucherLines
          );
          if (!checkV.ok) throw new Error(checkV.error);
          const okRedeem = redeemVoucherAtomic(freshDb, voucherCode, user.id);
          if (!okRedeem) {
            throw new Error(`Kuota voucher "${voucherCode}" baru saja habis digunakan pembeli lain.`);
          }
          db.vouchers = freshDb.vouchers;
          appliedVoucherSellerId = checkV.voucher.sellerId;
          voucherDiscountUsd = checkV.discountUsd;
          appliedCode = checkV.voucher.code;
        }
      }

      const orders: PurchaseOrder[] = [];
      const quotes: LogisticsQuote[] = [];
      const runs: AgentRun[] = [];

      for (const group of preparedGroups) {
        const result = await runMarketplaceCheckoutAgent(
          db,
          user,
          group.groupItems,
          destinationCountry,
          incoterms,
          priority,
          shippingAddress,
          group.liveEstimate,
          lang
        );

        // Apply locked annual contract price & increment fulfilledKg on active contracts
        const contractItems = group.entries.filter((x) => x.contractId);
        if (contractItems.length > 0) {
          result.stagedOrder.contractId = contractItems[0].contractId;
          for (const ci of contractItems) {
            const ctr = (db.contracts || []).find((c) => c.id === ci.contractId);
            if (ctr) {
              ctr.fulfilledKg = (ctr.fulfilledKg ?? 0) + ci.qtyKg;
              ctr.updatedAt = new Date().toISOString();
              if (isSupabase) await upsertContractRow(ctr);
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

        // Apply seller-scoped voucher discount strictly to the matching seller's split PO
        if (appliedCode && voucherDiscountUsd > 0 && appliedVoucherSellerId === group.sellerId) {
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
            detail: `Voucher ${appliedCode} berhasil dipakai pada toko ini (hemat $${voucherDiscountUsd.toFixed(2)}).`,
          });
        }

        const perSellerRawNote =
          (body.buyerNotesBySeller && typeof body.buyerNotesBySeller[group.sellerId] === 'string'
            ? body.buyerNotesBySeller[group.sellerId]
            : body.buyerNote) || '';
        const trimmedNote = perSellerRawNote.trim().slice(0, 300);
        if (trimmedNote) {
          result.stagedOrder.buyerNote = trimmedNote;
        }

        if (preparedGroups.length > 1) {
          result.stagedOrder.auditEvents = result.stagedOrder.auditEvents || [];
          result.stagedOrder.auditEvents.push({
            at: new Date().toISOString(),
            actor: 'NusaExport Split-Order Engine',
            role: 'system',
            event: 'SPLIT_ORDER_CREATED',
            detail:
              lang === 'en'
                ? `Automatically split into independent store order (${orders.length + 1}/${preparedGroups.length}) with dedicated origin port ${group.liveEstimate.originPort}.`
                : `Pesanan otomatis dipecah per toko (${orders.length + 1}/${preparedGroups.length}) dengan pelabuhan asal khusus ${group.liveEstimate.originPort}.`,
          });
        }

        result.stagedOrder.paymentStatus = 'UNPAID';
        result.stagedOrder.shipmentStage = 'PENDING';
        result.stagedOrder.totalIdr = Math.round(result.stagedOrder.totalUsd * result.stagedOrder.fxRateIdr);

        if (isSupabase) {
          await upsertOrderRow(result.stagedOrder);
          await insertAgentRunRow(result.run);
        }

        orders.push(result.stagedOrder);
        quotes.push(result.quote);
        runs.push(result.run);

        // Notify each Seller via Bell + best-effort email
        await createNotification({
          userId: group.sellerId,
          type: 'ORDER',
          title: `Pesanan Baru ${result.stagedOrder.poNumber} (${result.stagedOrder.allocatedKg} kg)`,
          body: `${user.name} memesan ${result.stagedOrder.allocatedKg} kg ${result.stagedOrder.variety} ke ${shippingAddress.city}, ${shippingAddress.country}. Mohon konfirmasi stok.`,
          href: '/dashboard',
        });
        const sellerAcc = await getUserById(group.sellerId);
        if (sellerAcc) {
          sendOrderEventEmail({
            to: sellerAcc.email,
            recipientName: sellerAcc.name,
            lang: sellerAcc.preferredLang,
            subjectId: `Pesanan Baru Masuk: ${result.stagedOrder.poNumber}`,
            subjectEn: `New Order Received: ${result.stagedOrder.poNumber}`,
            headingId: `Pesanan Baru (${result.stagedOrder.allocatedKg} kg ${result.stagedOrder.variety})`,
            headingEn: `New Order (${result.stagedOrder.allocatedKg} kg ${result.stagedOrder.variety})`,
            bodyId: `${user.name} membuat pesanan ${result.stagedOrder.poNumber} tujuan ${shippingAddress.city}, ${shippingAddress.country}. Buka dashboard untuk mengonfirmasi ketersediaan stok (Gate 2).`,
            bodyEn: `${user.name} placed order ${result.stagedOrder.poNumber} to ${shippingAddress.city}, ${shippingAddress.country}. Open your Seller dashboard to confirm stock (Gate 2).`,
          }).catch(() => {});
        }
      }

      if (!isSupabase) {
        await saveDatabase(db);
      }

      return {
        stagedOrder: orders[0],
        orders,
        splitCount: orders.length,
        quote: quotes[0],
        quotes,
        run: runs[0],
        runs,
      };
    };

    const result = voucherCode
      ? await withVoucherLock(voucherCode, finalizeOrders)
      : await finalizeOrders();
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Checkout gagal diproses' },
      { status: 400 }
    );
  }
}
