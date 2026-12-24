import { NextResponse } from 'next/server';
import { getSessionUserId } from '@/lib/auth';
import { buildExportPackPdfBase64 } from '@/lib/pdf';
import { getDatabase } from '@/lib/store';

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: 'Silakan login terlebih dahulu' }, { status: 401 });

  const { id } = await context.params;
  const db = await getDatabase();
  const user = db.users.find((u) => u.id === userId);
  const po = db.purchaseOrders.find((o) => o.id === id);
  if (!user || !po) return NextResponse.json({ error: 'Purchase order tidak ditemukan' }, { status: 404 });

  // Strict authorization: only order owner, allocated supplier, or admin may download
  const isOwner = po.exporterId === user.id;
  const isAllocatedSupplier = po.allocations.some((a) => a.supplierId === user.id);
  const isAdmin = user.role === 'admin';
  if (!isOwner && !isAllocatedSupplier && !isAdmin) {
    return NextResponse.json({ error: 'Anda tidak berwenang mengunduh dokumen PO ini' }, { status: 403 });
  }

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

  // Read-only PDF generation: avoids mutating PO/batch status on HTTP GET
  const base64 = buildExportPackPdfBase64(po, batches, lots);
  const buffer = Buffer.from(base64, 'base64');

  return new NextResponse(buffer, {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${po.poNumber}-export-pack.pdf"`,
      'Cache-Control': 'no-store',
    },
  });
}
