import { NextResponse } from 'next/server';
import {
  adjustBatchStockInDb,
  createNotification,
  getDatabase,
  getStorageMode,
  saveDatabase,
  upsertOrderRow,
} from '@/lib/store';

export const dynamic = 'force-dynamic';

/**
 * Marketplace SLA Automation Cron (Shopee / Tokopedia standard):
 * 1. Auto-cancels Gate-2-approved orders that remain UNPAID past their 24-hour paymentDeadlineAt,
 *    atomically restoring reserved stock to the Seller.
 * 2. Auto-completes IN_TRANSIT orders whose last tracking update is > 3 days old (72h)
 *    when there is no open dispute, transitioning to DELIVERED so funds & reviews finalize cleanly.
 *
 * Protected by CRON_SECRET bearer token or Vercel Cron header.
 */
export async function GET(req: Request) {
  const cronSecret = process.env.CRON_SECRET?.trim();
  const authHeader = req.headers.get('authorization');
  const isVercelCron = req.headers.get('x-vercel-cron') === '1';

  if (cronSecret && authHeader !== `Bearer ${cronSecret}` && !isVercelCron) {
    return NextResponse.json({ error: 'Unauthorized cron caller' }, { status: 401 });
  }

  const db = await getDatabase();
  const isSupabase = getStorageMode() === 'supabase';
  const now = Date.now();
  const nowIso = new Date(now).toISOString();

  let autoCancelled = 0;
  let autoCompleted = 0;

  for (const po of db.purchaseOrders) {
    // 1. 24-hour payment expiry SLA
    if (
      po.status === 'APPROVED_READY' &&
      (po.paymentStatus || 'UNPAID') === 'UNPAID' &&
      po.shipmentStage === 'PENDING' &&
      po.paymentDeadlineAt &&
      new Date(po.paymentDeadlineAt).getTime() <= now
    ) {
      for (const alloc of po.allocations) {
        if (isSupabase) {
          await adjustBatchStockInDb(alloc.batchId, alloc.allocatedKg);
        } else {
          const b = db.processedBatches.find((x) => x.id === alloc.batchId);
          if (b) {
            b.availableKg = Math.min(b.readyKg, b.availableKg + alloc.allocatedKg);
            if (b.availableKg > 0 && b.status === 'RESERVED') b.status = 'READY';
          }
        }
      }
      po.status = 'CANCELLED';
      po.cancelledAt = nowIso;
      po.cancelReason = 'Batas waktu pembayaran 24 jam berakhir (Auto-Cancel SLA).';
      po.note = 'Pesanan dibatalkan otomatis karena melewati batas waktu transfer 24 jam. Stok telah dikembalikan.';
      po.auditEvents = po.auditEvents || [];
      po.auditEvents.push({
        at: nowIso,
        actor: 'NusaExport SLA Engine',
        role: 'system',
        event: 'SLA_PAYMENT_EXPIRED_AUTOCANCEL',
        detail: po.note,
      });
      if (isSupabase) await upsertOrderRow(po);
      await createNotification({
        userId: po.exporterId,
        type: 'ORDER',
        title: `Pesanan ${po.poNumber} Dibatalkan Otomatis (SLA 24 Jam)`,
        body: 'Batas waktu pembayaran 24 jam terlewati. Anda dapat memesan ulang kapan saja dari katalog.',
        href: '/dashboard',
      });
      autoCancelled += 1;
      continue;
    }

    // 2. 3-day auto-complete SLA after IN_TRANSIT when no dispute is open
    const transitRef = po.shipmentMeta?.updatedAt || po.allSuppliersApprovedAt;
    const hasOpenDispute = po.dispute?.status === 'OPEN';
    if (
      po.status === 'APPROVED_READY' &&
      po.shipmentStage === 'IN_TRANSIT' &&
      po.paymentStatus === 'VERIFIED' &&
      !hasOpenDispute &&
      transitRef &&
      now - new Date(transitRef).getTime() >= 72 * 60 * 60 * 1000
    ) {
      po.shipmentStage = 'DELIVERED';
      po.escrowStatus = 'RELEASED';
      po.status = 'EXPORTED';
      po.exportedAt = nowIso;
      po.deliveredAt = nowIso;
      po.note = 'Pesanan selesai otomatis (Auto-Complete SLA 72 jam setelah pengiriman tanpa komplain).';
      po.auditEvents = po.auditEvents || [];
      po.auditEvents.push({
        at: nowIso,
        actor: 'NusaExport SLA Engine',
        role: 'system',
        event: 'SLA_AUTO_COMPLETED',
        detail: po.note,
      });
      if (isSupabase) await upsertOrderRow(po);
      await createNotification({
        userId: po.exporterId,
        type: 'SHIPMENT',
        title: `Pesanan ${po.poNumber} Selesai Otomatis`,
        body: 'Transaksi selesai setelah 3 hari pengiriman tanpa kendala. Silakan berikan ulasan untuk penjual!',
        href: '/dashboard',
      });
      autoCompleted += 1;
    }
  }

  if (!isSupabase && (autoCancelled > 0 || autoCompleted > 0)) {
    await saveDatabase(db);
  }

  return NextResponse.json({
    ok: true,
    checkedAt: nowIso,
    autoCancelled,
    autoCompleted,
  });
}
