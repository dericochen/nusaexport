import { NextResponse } from 'next/server';
import { buildExportPackPdfBase64 } from '@/lib/pdf';
import { getDatabase, saveDatabase } from '@/lib/store';

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const db = await getDatabase();
  const po = db.purchaseOrders.find((o) => o.id === id);
  if (!po) return NextResponse.json({ error: 'Purchase order tidak ditemukan' }, { status: 404 });

  if (!['APPROVED_READY', 'EXPORTED'].includes(po.status)) {
    return NextResponse.json(
      { error: 'Export pack hanya bisa diunduh setelah Gate 1 & Gate 2 disetujui' },
      { status: 409 }
    );
  }

  const batches = db.processedBatches.filter((b) => po.batchIds.includes(b.id));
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
