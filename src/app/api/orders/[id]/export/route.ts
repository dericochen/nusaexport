import { NextResponse } from 'next/server';
import { getSessionUserId } from '@/lib/auth';
import { buildExportPackPdfBase64 } from '@/lib/pdf';
import { getDatabase, saveDatabase } from '@/lib/store';

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: 'Silakan login terlebih dahulu' }, { status: 401 });

  const { id } = await context.params;
  const db = await getDatabase();
  const po = db.purchaseOrders.find((o) => o.id === id);
  if (!po) return NextResponse.json({ error: 'Purchase order tidak ditemukan' }, { status: 404 });

  if (!['APPROVED_READY', 'EXPORTED'].includes(po.status)) {
    return NextResponse.json(
      { error: 'Export pack hanya bisa diunduh setelah Gate 1 dan seluruh Gate 2 Supplier disetujui' },
      { status: 409 }
    );
  }

  const batchIds = po.allocations.map((a) => a.batchId);
  const batches = db.processedBatches.filter((b) => batchIds.includes(b.id));
  const lotIds = new Set(batches.flatMap((b) => b.links.map((l) => l.harvestLotId)));
  const lots = db.harvestLots.filter((l) => lotIds.has(l.id));

  if (po.status === 'APPROVED_READY') {
    po.status = 'EXPORTED';
    po.exportedAt = new Date().toISOString();
    for (const b of batches) b.status = 'EXPORTED';
    await saveDatabase(db);
  }

  const base64 = buildExportPackPdfBase64(po, batches, lots);
  const buffer = Buffer.from(base64, 'base64');

  return new NextResponse(buffer, {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${po.poNumber}-export-pack.pdf"`,
    },
  });
}
