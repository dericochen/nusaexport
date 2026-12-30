import { NextResponse } from 'next/server';
import { getActiveSessionUser } from '@/lib/auth';
import { sendOrderEventEmail } from '@/lib/email';
import {
  createNotification,
  getDatabase,
  getOrderById,
  getStorageMode,
  getUserById,
  saveDatabase,
  upsertOrderRow,
} from '@/lib/store';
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
  const auth = await getActiveSessionUser();
  if (auth.status !== 'OK') {
    return NextResponse.json({ error: auth.error }, { status: auth.httpStatus });
  }
  const user = auth.user;

  const { id } = await context.params;
  const body = (await req.json().catch(() => ({}))) as {
    action?: 'fund_escrow' | 'advance_shipment' | 'update_tracking' | 'confirm_delivery';
    shipmentMeta?: ShipmentMeta;
  };

  const isSupabase = getStorageMode() === 'supabase';
  const db = isSupabase ? null : await getDatabase();
  const po = isSupabase ? await getOrderById(id) : db!.purchaseOrders.find((o) => o.id === id) || null;
  if (!po) return NextResponse.json({ error: 'Pesanan tidak ditemukan' }, { status: 404 });

  if (!['APPROVED_READY', 'EXPORTED'].includes(po.status)) {
    return NextResponse.json(
      { error: 'Pembayaran & pengiriman hanya aktif setelah Gate 1 & Gate 2 disetujui' },
      { status: 409 }
    );
  }

  const now = new Date().toISOString();
  po.auditEvents = Array.isArray(po.auditEvents) ? po.auditEvents : [];

  const persistOrder = async () => {
    if (isSupabase) await upsertOrderRow(po);
    else if (db) await saveDatabase(db);
  };

  // SECURITY FIX: Prevent unverified payment bypass via fund_escrow!
  if (body.action === 'fund_escrow') {
    if (po.exporterId !== user.id && user.role !== 'admin') {
      return NextResponse.json(
        { error: 'Hanya pembeli pemilik pesanan atau Admin yang dapat mengakses aksi ini.' },
        { status: 403 }
      );
    }
    if (po.paymentStatus !== 'VERIFIED' && user.role !== 'admin') {
      return NextResponse.json(
        {
          error:
            'Pembayaran belum terverifikasi. Unggah bukti transfer bank dan tunggu konfirmasi Seller terlebih dahulu (bypass pembayaran diblokir).',
        },
        { status: 409 }
      );
    }
    po.escrowStatus = 'ESCROW_FUNDED';
    if (po.shipmentStage === 'PENDING') po.shipmentStage = 'PREPARING';
    po.note =
      'Pembayaran transfer bank terverifikasi. Penjual mulai menyiapkan kemasan & dokumen pengiriman.';
    po.auditEvents.push({
      at: now,
      actor: user.name,
      role: user.role,
      event: 'PAYMENT_PROTECTION_ACTIVE',
      detail: po.note,
    });
    await persistOrder();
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
    po.deliveredAt = now;
    po.note =
      'Pembeli mengonfirmasi pesanan diterima (DELIVERED). Transaksi selesai & siap diulas.';
    po.auditEvents.push({
      at: now,
      actor: user.name,
      role: user.role,
      event: 'BUYER_CONFIRMED_DELIVERY',
      detail: po.note,
    });
    await persistOrder();

    const sellerIds = Array.from(new Set(po.allocations.map((a) => a.supplierId)));
    await Promise.all(
      sellerIds.map((sid) =>
        createNotification({
          userId: sid,
          type: 'SHIPMENT',
          title: `Pesanan ${po.poNumber} Diterima Pembeli`,
          body: `${po.buyerName} telah menekan Pesanan Diterima. Transaksi selesai!`,
          href: '/dashboard',
        })
      )
    );
    return NextResponse.json({ order: po });
  }

  const isAllocatedSupplier = po.allocations.some((a) => a.supplierId === user.id);
  if (!isAllocatedSupplier && user.role !== 'admin') {
    return NextResponse.json(
      { error: 'Hanya penjual terkait atau admin yang dapat memperbarui status pengiriman' },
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
      po.shipmentMeta.trackingNumber ? `Resi/AWB/B/L: ${po.shipmentMeta.trackingNumber}` : null,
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
    await persistOrder();
    await createNotification({
      userId: po.exporterId,
      type: 'SHIPMENT',
      title: `Resi Pengiriman ${po.poNumber} Diperbarui`,
      body: po.note,
      href: '/dashboard',
    });
    return NextResponse.json({ order: po });
  }

  if (body.action === 'advance_shipment') {
    // SECURITY FIX: Seller cannot ship an unpaid or disputed order!
    if (po.paymentStatus !== 'VERIFIED' && user.role !== 'admin') {
      return NextResponse.json(
        {
          error:
            'Tidak dapat memproses pengiriman sebelum pembayaran Buyer terverifikasi (VERIFIED). Konfirmasi Dana Masuk terlebih dahulu.',
        },
        { status: 409 }
      );
    }

    const idx = STAGE_ORDER.indexOf(po.shipmentStage || 'PENDING');
    const nextStage = STAGE_ORDER[Math.min(STAGE_ORDER.length - 1, idx + 1)];

    // SECURITY FIX: Seller cannot self-mark DELIVERED — only Buyer (confirm_delivery), Admin, or SLA auto-complete can!
    if (nextStage === 'DELIVERED' && user.role !== 'admin') {
      return NextResponse.json(
        {
          error:
            'Status Diterima (DELIVERED) hanya dapat dikonfirmasi oleh Pembeli melalui tombol "Pesanan Diterima" atau otomatis setelah batas waktu konfirmasi.',
        },
        { status: 403 }
      );
    }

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

    po.shipmentStage = nextStage;
    if (nextStage === 'DELIVERED') {
      po.escrowStatus = 'RELEASED';
      po.status = 'EXPORTED';
      po.exportedAt = now;
      po.deliveredAt = now;
      po.note = 'Pesanan tiba di alamat tujuan (DELIVERED). Transaksi selesai.';
    } else if (nextStage === 'IN_TRANSIT') {
      po.note = `Pesanan sedang dikirim (IN_TRANSIT)${po.shipmentMeta?.trackingNumber ? ` · Resi: ${po.shipmentMeta.trackingNumber}` : ''}.`;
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
    await persistOrder();

    // Notify buyer (bell + best-effort email)
    await createNotification({
      userId: po.exporterId,
      type: 'SHIPMENT',
      title: `Status Kirim ${po.poNumber}: ${nextStage}`,
      body: po.note,
      href: '/dashboard',
    });
    const buyerAcc = await getUserById(po.exporterId);
    if (buyerAcc) {
      sendOrderEventEmail({
        to: buyerAcc.email,
        recipientName: buyerAcc.name,
        lang: buyerAcc.preferredLang,
        subjectId: `Update Pengiriman ${po.poNumber}: ${nextStage}`,
        subjectEn: `Shipment Update ${po.poNumber}: ${nextStage}`,
        headingId: `Status Pengiriman Diperbarui (${nextStage})`,
        headingEn: `Shipment Status Updated (${nextStage})`,
        bodyId: `${po.note} Pantau detail rute dan konfirmasi penerimaan di dashboard NusaExport.`,
        bodyEn: `${po.note} Track route details and confirm delivery on your NusaExport dashboard.`,
      }).catch(() => {});
    }

    return NextResponse.json({ order: po });
  }

  return NextResponse.json({ error: 'Action tidak dikenali' }, { status: 400 });
}
