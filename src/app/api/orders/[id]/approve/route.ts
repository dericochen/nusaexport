import { NextResponse } from 'next/server';
import { buildOrderDigest } from '@/lib/agent';
import { getDatabase, saveDatabase } from '@/lib/store';

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const body = (await req.json().catch(() => ({}))) as {
    actor?: 'exporter' | 'processor';
    decision?: 'approve' | 'reject';
    note?: string;
  };

  const actor = body.actor;
  const decision = body.decision;
  if (!actor || !['exporter', 'processor'].includes(actor)) {
    return NextResponse.json({ error: 'Actor harus exporter atau processor' }, { status: 400 });
  }
  if (!decision || !['approve', 'reject'].includes(decision)) {
    return NextResponse.json({ error: 'Decision harus approve atau reject' }, { status: 400 });
  }

  const db = await getDatabase();
  const po = db.purchaseOrders.find((o) => o.id === id);
  if (!po) return NextResponse.json({ error: 'Purchase order tidak ditemukan' }, { status: 404 });

  const now = new Date().toISOString();

  if (decision === 'reject') {
    po.status = 'REJECTED';
    po.note = body.note?.trim() || `Ditolak oleh ${actor === 'exporter' ? 'Pengekspor' : 'Pengelola'}.`;
    await saveDatabase(db);
    return NextResponse.json({ order: po });
  }

  if (actor === 'exporter') {
    if (po.status !== 'AWAITING_EXPORTER') {
      return NextResponse.json({ error: 'PO tidak sedang menunggu persetujuan Pengekspor' }, { status: 409 });
    }
    po.exporterApprovedAt = now;
    po.status = 'AWAITING_PROCESSOR';
    po.note = 'Disetujui Pengekspor (Gate 1). Menunggu konfirmasi stok fisik Pengelola (Gate 2).';
  } else {
    if (po.status !== 'AWAITING_PROCESSOR') {
      return NextResponse.json({ error: 'PO tidak sedang menunggu persetujuan Pengelola' }, { status: 409 });
    }
    po.processorApprovedAt = now;
    po.status = 'APPROVED_READY';

    // Lock stock across allocated batches and linked farmer lots
    let remaining = po.allocatedKg;
    for (const batchId of po.batchIds) {
      const batch = db.processedBatches.find((b) => b.id === batchId);
      if (!batch) continue;
      const take = Math.min(batch.availableKg, remaining);
      batch.availableKg = Math.max(0, batch.availableKg - take);
      remaining -= take;
      if (batch.availableKg === 0) batch.status = 'RESERVED';
      for (const link of batch.links) {
        const lot = db.harvestLots.find((h) => h.id === link.harvestLotId);
        if (lot) lot.status = 'LOCKED';
      }
    }

    po.sha256Hash = buildOrderDigest(po);
    po.webhookStatus = 'DISPATCHED';
    po.note = 'Kedua gerbang persetujuan selesai. Stok terkunci & siap unduh Export Pack PDF.';

    const run = db.agentRuns.find((r) => r.poId === po.id);
    if (run) {
      run.status = 'COMPLETED';
      const gateStep = run.steps.find((s) => s.tool === 'stage_purchase_order');
      if (gateStep) {
        gateStep.status = 'DONE';
        gateStep.summary = `Approved at Gate 1 & Gate 2. Locked ${po.allocatedKg} kg & generated SHA-256 digest.`;
      }
      run.steps.push({
        step: run.steps.length + 1,
        tool: 'dispatch_stakeholder_webhook',
        status: 'DONE',
        summary: `Dispatched lock confirmation & digest ${po.sha256Hash.slice(0, 12)}… to Exporter & Processor.`,
        durationMs: 92,
        outputPreview: `webhook=DISPATCHED, sha256=${po.sha256Hash.slice(0, 16)}…`,
      });
    }
  }

  await saveDatabase(db);
  return NextResponse.json({ order: po });
}
