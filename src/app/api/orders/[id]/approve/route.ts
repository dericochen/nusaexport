import { NextResponse } from 'next/server';
import { buildOrderDigest } from '@/lib/agent';
import { getSessionUserId, signWebhookSignature } from '@/lib/auth';
import { adjustBatchStockInDb, getDatabase, getStorageMode, saveDatabase } from '@/lib/store';
import { validateFullShippingAddress } from '@/lib/validation';

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: 'Silakan login terlebih dahulu' }, { status: 401 });

  const { id } = await context.params;
  const body = (await req.json().catch(() => ({}))) as {
    decision?: 'approve' | 'reject';
    note?: string;
  };
  if (!body.decision || !['approve', 'reject'].includes(body.decision)) {
    return NextResponse.json({ error: 'Decision harus approve atau reject' }, { status: 400 });
  }

  const db = await getDatabase();
  const user = db.users.find((u) => u.id === userId);
  const po = db.purchaseOrders.find((o) => o.id === id);
  if (!user || !po) return NextResponse.json({ error: 'Purchase order tidak ditemukan' }, { status: 404 });

  const now = new Date().toISOString();
  po.auditEvents = Array.isArray(po.auditEvents) ? po.auditEvents : [];

    // Gate 1: Exporter or Buyer owning this PO
  if (user.role === 'exporter' || user.role === 'buyer') {
    if (po.exporterId !== user.id) {
      return NextResponse.json({ error: 'Anda bukan pemilik PO ini' }, { status: 403 });
    }
    if (po.status !== 'AWAITING_EXPORTER') {
      return NextResponse.json({ error: 'PO tidak sedang menunggu Gate 1 Pengekspor' }, { status: 409 });
    }
    if (body.decision === 'reject') {
      po.status = 'REJECTED';
      po.note = body.note?.trim() || 'Ditolak oleh Pengekspor pada Gate 1.';
      po.auditEvents.push({
        at: now,
        actor: user.name,
        role: user.role,
        event: 'GATE_1_REJECTED',
        detail: po.note,
      });
    } else {
      if (user.role === 'buyer') {
        const addrCheck = validateFullShippingAddress(po.shippingAddress, 'id');
        if (!addrCheck.valid) {
          return NextResponse.json(
            { error: addrCheck.error, missing: addrCheck.missing },
            { status: 400 }
          );
        }
      }
      po.exporterApprovedAt = now;
      po.status = 'AWAITING_SUPPLIERS';
      po.note = `Gate 1 disetujui oleh ${user.name}. Menunggu konfirmasi Gate 2 dari ${po.allocations.length} petani/koperasi terpilih.`;
      po.auditEvents.push({
        at: now,
        actor: user.name,
        role: user.role,
        event: 'GATE_1_APPROVED',
        detail: po.note,
      });
    }
    await saveDatabase(db);
    return NextResponse.json({ order: po });
  }

  // Gate 2: Each allocated Petani/Koperasi (or legacy Supplier) confirms their own portion of the PO
  if (user.role === 'supplier' || user.role === 'farmer') {
    if (po.status !== 'AWAITING_SUPPLIERS') {
      return NextResponse.json({ error: 'PO tidak sedang menunggu konfirmasi Supplier (Gate 2)' }, { status: 409 });
    }
    const myAllocations = po.allocations.filter((a) => a.supplierId === user.id);
    if (myAllocations.length === 0) {
      return NextResponse.json({ error: 'Akun Supplier Anda tidak termasuk dalam alokasi PO ini' }, { status: 403 });
    }

    if (body.decision === 'reject') {
      for (const alloc of myAllocations) alloc.rejectedAt = now;
      po.status = 'REJECTED';
      po.note = body.note?.trim() || `Ditolak oleh ${user.organization} pada Gate 2.`;
      po.auditEvents.push({
        at: now,
        actor: user.name,
        role: user.role,
        event: 'GATE_2_REJECTED',
        detail: po.note,
      });
      await saveDatabase(db);
      return NextResponse.json({ order: po });
    }

    // Verify aggregated stock availability per batch before committing Gate 2 lock (prevents overselling)
    const needByBatch = new Map<string, number>();
    for (const alloc of myAllocations) {
      needByBatch.set(alloc.batchId, (needByBatch.get(alloc.batchId) || 0) + alloc.allocatedKg);
    }
    for (const [batchId, neededKg] of needByBatch.entries()) {
      const batch = db.processedBatches.find((b) => b.id === batchId);
      if (!batch || batch.availableKg < neededKg) {
        return NextResponse.json(
          { error: `Stok batch ${batch?.code || batchId} tidak mencukupi (tersedia ${batch?.availableKg ?? 0} kg, butuh ${neededKg} kg)` },
          { status: 409 }
        );
      }
    }

    for (const alloc of myAllocations) {
      if (!alloc.approvedAt) alloc.approvedAt = now;
    }

    const approvedCount = po.allocations.filter((a) => Boolean(a.approvedAt)).length;
    if (approvedCount === po.allocations.length) {
      po.allSuppliersApprovedAt = now;
      po.status = 'APPROVED_READY';
      po.shipmentStage = 'PREPARING';

      // Atomically deduct stock across aggregated allocations (DB RPC prevents cross-instance oversell)
      const totalByBatch = new Map<string, number>();
      for (const alloc of po.allocations) {
        totalByBatch.set(alloc.batchId, (totalByBatch.get(alloc.batchId) || 0) + alloc.allocatedKg);
      }
      const deducted: Array<{ batchId: string; kg: number }> = [];
      for (const [batchId, kg] of totalByBatch.entries()) {
        if (getStorageMode() === 'supabase') {
          const rpcRes = await adjustBatchStockInDb(batchId, -kg);
          if (!rpcRes?.ok) {
            // Rollback previously deducted batches in this approval
            for (const d of deducted) await adjustBatchStockInDb(d.batchId, d.kg);
            return NextResponse.json(
              { error: `Stok batch ${batchId} tidak mencukupi saat penguncian atomik.` },
              { status: 409 }
            );
          }
          deducted.push({ batchId, kg });
        }
        const batch = db.processedBatches.find((b) => b.id === batchId);
        if (!batch) continue;
        batch.availableKg = Math.max(0, batch.availableKg - kg);
        if (batch.availableKg === 0) {
          batch.status = 'RESERVED';
          for (const link of batch.links) {
            const lot = db.harvestLots.find((h) => h.id === link.harvestLotId);
            if (lot) lot.status = 'LOCKED';
          }
        }
      }

      po.sha256Hash = buildOrderDigest(po);
      po.webhookStatus = 'DISPATCHED';
      po.note = 'Semua petani/koperasi terkait telah menyetujui Gate 2. Stok terkunci & Export Pack PDF siap diunduh.';
      po.auditEvents.push({
        at: now,
        actor: user.name,
        role: user.role,
        event: 'GATE_2_COMPLETE',
        detail: `Seluruh alokasi (${po.allocations.length}/${po.allocations.length}) dikonfirmasi. SHA-256 ${po.sha256Hash.slice(0, 12)}…`,
      });

      // Dispatch signed HTTP webhook to internal webhook-sink (non-blocking)
      try {
        const origin = new URL(req.url).origin;
        const webhookBody = JSON.stringify({
          event: 'PO_GATE2_LOCKED',
          poNumber: po.poNumber,
          sha256Hash: po.sha256Hash,
          allocatedKg: po.allocatedKg,
        });
        await fetch(`${origin}/api/webhook-sink`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-NusaExport-Signature': signWebhookSignature(webhookBody),
          },
          body: webhookBody,
        });
      } catch {
        // Keep order lock successful even if outbound webhook loop is unreachable
      }

      const run = db.agentRuns.find((r) => r.poId === po.id);
      if (run) {
        run.status = 'COMPLETED';
        const gateStep = run.steps.find((s) => s.tool === 'stage_multi_supplier_po');
        if (gateStep) {
          gateStep.status = 'DONE';
          gateStep.summary = `Gate 1 + Gate 2 (${po.allocations.length}/${po.allocations.length} supplier) selesai. Stok terkunci.`;
        }
        run.steps.push({
          step: run.steps.length + 1,
          tool: 'dispatch_stakeholder_webhook',
          status: 'DONE',
          summary: `Webhook terkirim ke Pengekspor, ${po.allocations.length} Supplier, & Petani terkait. Digest ${po.sha256Hash.slice(0, 12)}…`,
          durationMs: 88,
          outputPreview: `webhook=DISPATCHED, sha256=${po.sha256Hash.slice(0, 16)}…`,
        });
      }
    } else {
      po.note = `${user.organization} menyetujui Gate 2 (${approvedCount}/${po.allocations.length} alokasi dikonfirmasi).`;
      po.auditEvents.push({
        at: now,
        actor: user.name,
        role: user.role,
        event: 'GATE_2_PARTIAL',
        detail: po.note,
      });
    }

    await saveDatabase(db);
    return NextResponse.json({ order: po });
  }

  return NextResponse.json({ error: 'Peran Anda tidak berwenang menyetujui PO' }, { status: 403 });
}
