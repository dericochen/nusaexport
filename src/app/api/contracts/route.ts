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
    durationMonths?: number;
    terms?: string;
  };

  const db = await getDatabase();

  const batch = db.processedBatches.find((b) => b.id === body.batchId);
  if (!batch) return NextResponse.json({ error: 'Produk kopi tidak ditemukan.' }, { status: 404 });

  const price = Number(body.fixedUnitPriceUsd);
  const volume = Number(body.committedKgPerYear);
  const months = Math.max(1, Math.min(36, Math.round(Number(body.durationMonths) || 12)));
  if (!Number.isFinite(price) || price <= 0.5 || price > 200) {
    return NextResponse.json({ error: 'Harga kontrak USD/kg tidak valid.' }, { status: 400 });
  }
  if (!Number.isFinite(volume) || volume < 50) {
    return NextResponse.json({ error: 'Minimal komitmen volume kontrak adalah 50 kg/tahun.' }, { status: 400 });
  }

  const actorIsSeller = actor.role === 'supplier' || actor.role === 'farmer';
  if (actorIsSeller && batch.supplierId !== actor.id) {
    return NextResponse.json(
      { error: 'Anda hanya dapat mengajukan kontrak untuk produk milik Anda sendiri.' },
      { status: 403 }
    );
  }
  const seller = db.users.find((u) => u.id === batch.supplierId);
  const buyer = actorIsSeller
    ? db.users.find((u) => u.id === body.counterpartyId && (u.role === 'buyer' || u.role === 'exporter'))
    : actor;

  if (!seller || !buyer) {
    return NextResponse.json({ error: 'Pilih pihak Buyer/Seller yang valid untuk kontrak.' }, { status: 400 });
  }
  if (seller.id === buyer.id) {
    return NextResponse.json({ error: 'Tidak dapat membuat kontrak dengan akun sendiri.' }, { status: 400 });
  }

  const now = new Date();
  const end = new Date(now.getTime() + months * 30 * 86_400_000);
  const nowIso = now.toISOString();

  const contract: SupplyContract = {
    id: `ctr-${crypto.randomBytes(4).toString('hex')}`,
    contractNumber: `CTR-${now.getFullYear()}-${String((db.contracts?.length || 0) + 1).padStart(4, '0')}`,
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
    startDate: nowIso,
    endDate: end.toISOString(),
    terms: String(
      body.terms ||
        `Harga tetap $${price.toFixed(2)}/kg berlaku selama ${months} bulan penuh untuk kedua belah pihak. Perubahan harga katalog tidak mempengaruhi kontrak ini.`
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
    title: `Usulan Kontrak Harga Tetap ${contract.contractNumber}`,
    body: `${actor.organization || actor.name} mengajukan kontrak $${contract.fixedUnitPriceUsd}/kg (${contract.committedKgPerYear} kg/thn).`,
    href: '/dashboard?tab=contracts',
  });
  return NextResponse.json({ contract }, { status: 201 });
}
