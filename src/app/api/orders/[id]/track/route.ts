import { NextResponse } from 'next/server';
import { getSessionUserId } from '@/lib/auth';
import { getDatabase, saveDatabase } from '@/lib/store';
import type { ShipmentStage } from '@/lib/types';

const STAGE_ORDER: ShipmentStage[] = ['PENDING', 'PREPARING', 'CUSTOMS_CLEARANCE', 'IN_TRANSIT', 'DELIVERED'];

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await context.params;
  const body = (await req.json().catch(() => ({}))) as {
    action?: 'fund_escrow' | 'advance_shipment';
  };

  const db = await getDatabase();
  const user = db.users.find((u) => u.id === userId);
  const po = db.purchaseOrders.find((o) => o.id === id);
  if (!user || !po) return NextResponse.json({ error: 'Pesanan tidak ditemukan' }, { status: 404 });

  if (!['APPROVED_READY', 'EXPORTED'].includes(po.status)) {
    return NextResponse.json(
      { error: 'Escrow & pengiriman hanya aktif setelah Gate 1 & Gate 2 disetujui' },
      { status: 409 }
    );
  }

  if (body.action === 'fund_escrow') {
    if (po.exporterId !== user.id && user.role !== 'admin') {
      return NextResponse.json({ error: 'Hanya pembeli/pengekspor pemilik pesanan yang dapat mendanai escrow' }, { status: 403 });
    }
    po.escrowStatus = 'ESCROW_FUNDED';
    if (po.shipmentStage === 'PENDING') po.shipmentStage = 'PREPARING';
    po.note = 'Dana Escrow (L/C / DP) terkonfirmasi. Supplier mulai menyiapkan kemasan & dokumen ekspor.';
    await saveDatabase(db);
    return NextResponse.json({ order: po });
  }

  if (body.action === 'advance_shipment') {
    const isAllocatedSupplier = po.allocations.some((a) => a.supplierId === user.id);
    if (!isAllocatedSupplier && user.role !== 'admin') {
      return NextResponse.json({ error: 'Hanya supplier terkait atau admin yang dapat memperbarui status pengiriman' }, { status: 403 });
    }
    const idx = STAGE_ORDER.indexOf(po.shipmentStage || 'PREPARING');
    const nextStage = STAGE_ORDER[Math.min(STAGE_ORDER.length - 1, idx + 1)];
    po.shipmentStage = nextStage;
    if (nextStage === 'DELIVERED') {
      po.escrowStatus = 'RELEASED';
      po.status = 'EXPORTED';
      po.note = 'Kargo tiba di pelabuhan tujuan (DELIVERED). Dana escrow dilepaskan ke supplier & petani.';
    } else {
      po.note = `Status logistik diperbarui menjadi ${nextStage}.`;
    }
    await saveDatabase(db);
    return NextResponse.json({ order: po });
  }

  return NextResponse.json({ error: 'Action tidak dikenali' }, { status: 400 });
}
