import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { getActiveSessionUser } from '@/lib/auth';
import { createNotification, getDatabase, upsertContractRow } from '@/lib/store';
import type { SupplyContract } from '@/lib/types';

export async function GET() {
  const auth = await getActiveSessionUser();
  if (auth.status !== 'OK') return NextResponse.json({ error: auth.error }, { status: auth.httpStatus });
  const user = auth.user;

  const db = await getDatabase();
  const all = db.contracts || [];
  if (user.role === 'admin') return NextResponse.json({ contracts: all });
  return NextResponse.json({
    contracts: all.filter((c) => c.buyerId === user.id || c.sellerId === user.id),
  });
}

export async function POST(req: Request) {
  const auth = await getActiveSessionUser();
  if (auth.status !== 'OK') return NextResponse.json({ error: auth.error }, { status: auth.httpStatus });
  const actor = auth.user;

  const body = (await req.json().catch(() => ({}))) as {
    batchId?: string;
    counterpartyId?: string;
    fixedUnitPriceUsd?: number;
    committedKgPerYear?: number;
    qtyPerDeliveryKg?: number;
    deliverySchedule?: 'MONTHLY' | 'BI_MONTHLY' | 'HARVEST';
    paymentTerms?: string;
    durationMonths?: number;
    terms?: string;
  };

  const db = await getDatabase();

  const batch = db.processedBatches.find((b) => b.id === body.batchId);
  if (!batch) return NextResponse.json({ error: 'Produk kopi tidak ditemukan.' }, { status: 404 });

  const price = Number(body.fixedUnitPriceUsd);
  const months = Math.max(3, Math.min(12, Math.round(Number(body.durationMonths) || 6)));
  const deliverySchedule: 'MONTHLY' | 'BI_MONTHLY' | 'HARVEST' =
    body.deliverySchedule === 'BI_MONTHLY' || body.deliverySchedule === 'HARVEST'
      ? body.deliverySchedule
      : 'MONTHLY';
  const deliveriesCount =
    deliverySchedule === 'MONTHLY'
      ? months
      : deliverySchedule === 'BI_MONTHLY'
      ? Math.max(1, Math.round(months / 2))
      : Math.max(1, Math.round(months / 3));

  const qtyPerDelivery = Number(body.qtyPerDeliveryKg) || Math.round((Number(body.committedKgPerYear) || 0) / deliveriesCount);
  const volume = Number(body.committedKgPerYear) || Math.round(qtyPerDelivery * deliveriesCount);

  if (!Number.isFinite(price) || price <= 0.5 || price > 200) {
    return NextResponse.json({ error: 'Harga kesepakatan per kg tidak valid.' }, { status: 400 });
  }
  // Real-world guardrail: agreed supply price must stay within +-25% of current catalog price
  const minFair = Number((batch.unitPriceUsd * 0.75).toFixed(2));
  const maxFair = Number((batch.unitPriceUsd * 1.25).toFixed(2));
  if (price < minFair || price > maxFair) {
    return NextResponse.json(
      {
        error: `Harga kesepakatan harus berada di kisaran wajar ±25% dari harga katalog ($${minFair} – $${maxFair}/kg).`,
      },
      { status: 400 }
    );
  }
  if (!Number.isFinite(qtyPerDelivery) || qtyPerDelivery < batch.minOrderKg) {
    return NextResponse.json(
      { error: `Volume per pengiriman minimal ${batch.minOrderKg} kg sesuai batas minimal produk.` },
      { status: 400 }
    );
  }
  if (!Number.isFinite(volume) || volume < 50) {
    return NextResponse.json({ error: 'Total komitmen pasokan minimal 50 kg.' }, { status: 400 });
  }

  const actorIsSeller = actor.role === 'supplier' || actor.role === 'farmer';
  if (actorIsSeller && batch.supplierId !== actor.id) {
    return NextResponse.json(
      { error: 'Anda hanya dapat mengajukan langganan pasokan untuk produk milik toko Anda sendiri.' },
      { status: 403 }
    );
  }
  const seller = db.users.find((u) => u.id === batch.supplierId);
  const buyer = actorIsSeller
    ? db.users.find((u) => u.id === body.counterpartyId && (u.role === 'buyer' || u.role === 'exporter'))
    : actor;

  if (!seller || !buyer) {
    return NextResponse.json({ error: 'Pilih pihak Pembeli dan Penjual yang valid.' }, { status: 400 });
  }
  if (seller.id === buyer.id) {
    return NextResponse.json({ error: 'Tidak dapat membuat kesepakatan pasokan dengan akun sendiri.' }, { status: 400 });
  }

  const now = new Date();
  const end = new Date(now.getTime() + months * 30 * 86_400_000);
  const nowIso = now.toISOString();
  const paymentTerms =
    String(body.paymentTerms || 'Transfer bank 100% sebelum barang dikirim').trim().slice(0, 120);
  const scheduleLabel =
    deliverySchedule === 'MONTHLY'
      ? 'Setiap Bulan'
      : deliverySchedule === 'BI_MONTHLY'
      ? 'Setiap 2 Bulan'
      : 'Per Musim Panen (3 Bulan)';

  const contract: SupplyContract = {
    id: `ctr-${crypto.randomBytes(4).toString('hex')}`,
    contractNumber: `PASOK-${now.getFullYear()}-${String((db.contracts?.length || 0) + 1).padStart(4, '0')}`,
    batchId: batch.id,
    batchCode: batch.code,
    batchTitle: `${batch.variety} ${batch.region}`,
    buyerId: buyer.id,
    buyerName: buyer.organization || buyer.name,
    sellerId: seller.id,
    sellerName: seller.organization || seller.name,
    initiatedBy: actorIsSeller ? 'seller' : 'buyer',
    fixedUnitPriceUsd: Number(price.toFixed(2)),
    committedKgPerYear: Math.round(volume),
    fulfilledKg: 0,
    deliverySchedule,
    qtyPerDeliveryKg: Math.round(qtyPerDelivery),
    paymentTerms,
    startDate: nowIso,
    endDate: end.toISOString(),
    terms: String(
      body.terms ||
        `Jadwal ${scheduleLabel} (${Math.round(qtyPerDelivery)} kg per kirim selama ${months} bulan). Pembayaran: ${paymentTerms}.`
    )
      .trim()
      .slice(0, 500),
    status: actorIsSeller ? 'PENDING_BUYER' : 'PENDING_SELLER',
    buyerApprovedAt: actorIsSeller ? null : nowIso,
    sellerApprovedAt: actorIsSeller ? nowIso : null,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  await upsertContractRow(contract, db);
  await createNotification({
    userId: actorIsSeller ? buyer.id : seller.id,
    type: 'ORDER',
    title: `Usulan Langganan Pasokan ${contract.contractNumber}`,
    body: `${actor.organization || actor.name} mengusulkan pasokan rutin ${Math.round(qtyPerDelivery)} kg (${scheduleLabel}) seharga $${contract.fixedUnitPriceUsd}/kg.`,
    href: '/dashboard?tab=contracts',
  });
  return NextResponse.json({ contract }, { status: 201 });
}
