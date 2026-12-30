import { NextResponse } from 'next/server';
import { getSessionUserId } from '@/lib/auth';
import { getDatabase, saveDatabase } from '@/lib/store';
import { isSafeHttpsUrl } from '@/lib/validation';
import type { ShipmentMeta, ShipmentStage } from '@/lib/types';

const STAGE_ORDER: ShipmentStage[] = [
  'PENDING',
  'PREPARING',
  'CUSTOMS_CLEARANCE',
  'IN_TRANSIT',
  'DELIVERED',
];

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await context.params;
  const body = (await req.json().catch(() => ({}))) as {
    action?: 'fund_escrow' | 'advance_shipment' | 'update_tracking' | 'confirm_delivery';
    shipmentMeta?: ShipmentMeta;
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

  const now = new Date().toISOString();
  po.auditEvents = Array.isArray(po.auditEvents) ? po.auditEvents : [];

  if (body.action === 'fund_escrow') {
    if (po.exporterId !== user.id && user.role !== 'admin') {
      return NextResponse.json(
        { error: 'Hanya pembeli/pengekspor pemilik pesanan yang dapat mendanai escrow' },
        { status: 403 }
      );
    }
    po.escrowStatus = 'ESCROW_FUNDED';
    if (po.shipmentStage === 'PENDING') po.shipmentStage = 'PREPARING';
    po.note =
      'Dana Escrow (L/C / DP) terkonfirmasi. Petani/Koperasi mulai menyiapkan kemasan & dokumen ekspor.';
    po.auditEvents.push({
      at: now,
      actor: user.name,
      role: user.role,
      event: 'ESCROW_FUNDED',
      detail: po.note,
    });
    await saveDatabase(db);
    return NextResponse.json({ order: po });
  }

  if (body.action === 'confirm_delivery') {
    if (po.exporterId !== user.id && user.role !== 'admin') {
      return NextResponse.json(
        { error: 'Hanya pembeli pemilik pesanan yang dapat mengonfirmasi pesanan diterima' },
        { status: 403 }
      );
    }
    if (po.shipmentStage !== 'IN_TRANSIT') {
      return NextResponse.json(
        { error: 'Konfirmasi pesanan diterima hanya tersedia saat pesanan sedang dalam pengiriman (IN_TRANSIT).' },
        { status: 409 }
      );
    }
    po.shipmentStage = 'DELIVERED';
    po.escrowStatus = 'RELEASED';
    po.status = 'EXPORTED';
    po.exportedAt = now;
    po.note =
      'Pembeli mengonfirmasi pesanan diterima (DELIVERED). Transaksi selesai & siap diulas.';
    po.auditEvents.push({
      at: now,
      actor: user.name,
      role: user.role,
      event: 'BUYER_CONFIRMED_DELIVERY',
      detail: po.note,
    });
    await saveDatabase(db);
    return NextResponse.json({ order: po });
  }

  const isAllocatedSupplier = po.allocations.some((a) => a.supplierId === user.id);
  if (!isAllocatedSupplier && user.role !== 'admin') {
    return NextResponse.json(
      { error: 'Hanya petani/koperasi terkait atau admin yang dapat memperbarui status pengiriman' },
      { status: 403 }
    );
  }

  if (body.action === 'update_tracking') {
    const m = body.shipmentMeta || {};
    const rawCarrierUrl = String(m.carrierUrl ?? po.shipmentMeta?.carrierUrl ?? '').trim();
    if (rawCarrierUrl && !isSafeHttpsUrl(rawCarrierUrl)) {
      return NextResponse.json(
        { error: 'URL pelacakan kurir harus menggunakan https:// yang valid.' },
        { status: 400 }
      );
    }
    po.shipmentMeta = {
      vesselName: String(m.vesselName ?? po.shipmentMeta?.vesselName ?? '').trim() || undefined,
      containerNumber:
        String(m.containerNumber ?? po.shipmentMeta?.containerNumber ?? '').trim() || undefined,
      trackingNumber:
        String(m.trackingNumber ?? po.shipmentMeta?.trackingNumber ?? '').trim() || undefined,
      carrierUrl: rawCarrierUrl || undefined,
      updatedAt: now,
    };
    const detail = [
      po.shipmentMeta.trackingNumber ? `B/L/AWB: ${po.shipmentMeta.trackingNumber}` : null,
      po.shipmentMeta.vesselName ? `Kapal/Kurir: ${po.shipmentMeta.vesselName}` : null,
      po.shipmentMeta.containerNumber ? `Kontainer: ${po.shipmentMeta.containerNumber}` : null,
    ]
      .filter(Boolean)
      .join(' · ');
    po.note = detail ? `Data pelacakan diperbarui (${detail}).` : 'Data pelacakan diperbarui.';
    po.auditEvents.push({
      at: now,
      actor: user.name,
      role: user.role,
      event: 'TRACKING_UPDATED',
      detail: po.note,
    });
    await saveDatabase(db);
    return NextResponse.json({ order: po });
  }

  if (body.action === 'advance_shipment') {
    const idx = STAGE_ORDER.indexOf(po.shipmentStage || 'PREPARING');
    const nextStage = STAGE_ORDER[Math.min(STAGE_ORDER.length - 1, idx + 1)];
    po.shipmentStage = nextStage;
    if (body.shipmentMeta) {
      po.shipmentMeta = {
        ...po.shipmentMeta,
        vesselName: body.shipmentMeta.vesselName?.trim() || po.shipmentMeta?.vesselName,
        containerNumber:
          body.shipmentMeta.containerNumber?.trim() || po.shipmentMeta?.containerNumber,
        trackingNumber:
          body.shipmentMeta.trackingNumber?.trim() || po.shipmentMeta?.trackingNumber,
        updatedAt: now,
      };
    }
    if (nextStage === 'DELIVERED') {
      po.escrowStatus = 'RELEASED';
      po.status = 'EXPORTED';
      po.exportedAt = now;
      po.note =
        'Kargo tiba di pelabuhan tujuan (DELIVERED). Dana escrow dilepaskan ke petani/koperasi.';
    } else {
      po.note = `Status logistik diperbarui menjadi ${nextStage}.`;
    }
    po.auditEvents.push({
      at: now,
      actor: user.name,
      role: user.role,
      event: `SHIPMENT_${nextStage}`,
      detail: po.note,
    });
    await saveDatabase(db);
    return NextResponse.json({ order: po });
  }

  return NextResponse.json({ error: 'Action tidak dikenali' }, { status: 400 });
}
