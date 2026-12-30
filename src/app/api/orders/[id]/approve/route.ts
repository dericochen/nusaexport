import { NextResponse } from 'next/server';
import { buildOrderDigest } from '@/lib/agent';
import { getActiveSessionUser, signWebhookSignature } from '@/lib/auth';
import { sendOrderEventEmail } from '@/lib/email';
import { buildFallbackReallocationProposal } from '@/lib/recovery';
import {
  adjustBatchStockInDb,
  createNotification,
  getDatabase,
  getStorageMode,
  getUserById,
  insertAgentRunRow,
  saveDatabase,
  upsertOrderRow,
} from '@/lib/store';
import { validateFullShippingAddress } from '@/lib/validation';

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
    decision?: 'approve' | 'reject' | 'reallocate_fallback';
    note?: string;
  };
  if (!body.decision || !['approve', 'reject', 'reallocate_fallback'].includes(body.decision)) {
    return NextResponse.json({ error: 'Decision harus approve, reject, atau reallocate_fallback' }, { status: 400 });
  }

  const db = await getDatabase();
  const po = db.purchaseOrders.find((o) => o.id === id);
  if (!po) return NextResponse.json({ error: 'Purchase order tidak ditemukan' }, { status: 404 });

  const now = new Date().toISOString();
  const isSupabase = getStorageMode() === 'supabase';
  po.auditEvents = Array.isArray(po.auditEvents) ? po.auditEvents : [];

  const persistOrder = async () => {
    if (isSupabase) await upsertOrderRow(po);
    else await saveDatabase(db);
  };

  // Human-in-the-Loop Recovery: Buyer approves AI's proposed replacement supplier after Gate 2 rejection
  if (body.decision === 'reallocate_fallback') {
    if (po.exporterId !== user.id && user.role !== 'admin') {
      return NextResponse.json({ error: 'Hanya pembeli pemilik pesanan yang dapat menyetujui re-alokasi AI.' }, { status: 403 });
    }
    const prop = po.fallbackProposal;
    if (!prop || prop.status !== 'PROPOSED' || po.status !== 'REJECTED') {
      return NextResponse.json({ error: 'Tidak ada proposal re-alokasi pengganti yang aktif untuk pesanan ini.' }, { status: 409 });
    }
    const replacementBatch = db.processedBatches.find(
      (b) => b.id === prop.alternativeBatchId && b.status === 'READY' && !b.archived
    );
    if (!replacementBatch || replacementBatch.availableKg < po.allocatedKg) {
      return NextResponse.json(
        { error: 'Stok penjual pengganti baru saja berubah/habis. Silakan pilih produk lain di katalog.' },
        { status: 409 }
      );
    }

    // Swap rejected allocation to replacement supplier & reopen Gate 2
    po.allocations = po.allocations.map((a) =>
      a.supplierId === prop.rejectedSupplierId
        ? {
            supplierId: replacementBatch.supplierId,
            supplierName: replacementBatch.processorName,
            batchId: replacementBatch.id,
            batchCode: replacementBatch.code,
            allocatedKg: a.allocatedKg,
            unitPriceUsd: replacementBatch.unitPriceUsd,
            approvedAt: null,
            rejectedAt: null,
          }
        : a
    );
    const newCoffeeSub = Number(
      po.allocations.reduce((s, a) => s + a.unitPriceUsd * a.allocatedKg, 0).toFixed(2)
    );
    const extraLogistics = po.logisticsBreakdown
      ? (po.logisticsBreakdown.freightUsd || 0) +
        (po.logisticsBreakdown.lastMileUsd || 0) +
        (po.logisticsBreakdown.exportHandlingUsd || 0) +
        (po.logisticsBreakdown.insuranceUsd || 0)
      : 0;
    po.unitPriceUsd = Number((newCoffeeSub / Math.max(1, po.allocatedKg)).toFixed(2));
    po.totalUsd = Number(Math.max(1, newCoffeeSub + extraLogistics - (po.voucherDiscountUsd || 0)).toFixed(2));
    po.totalIdr = Math.round(po.totalUsd * po.fxRateIdr);
    if (po.logisticsBreakdown) {
      po.logisticsBreakdown = {
        ...po.logisticsBreakdown,
        subtotalCoffeeUsd: newCoffeeSub,
      };
    }
    po.status = 'AWAITING_SUPPLIERS';
    po.shipmentStage = 'PENDING';
    po.fallbackProposal = { ...prop, status: 'ACCEPTED' };
    po.note = `Re-alokasi AI disetujui Pembeli → dialihkan ke ${replacementBatch.processorName} (${replacementBatch.code}). Menunggu konfirmasi stok Gate 2.`;
    po.auditEvents.push({
      at: now,
      actor: user.name,
      role: user.role,
      event: 'HUMAN_APPROVED_AI_REALLOCATION',
      detail: po.note,
    });
    await persistOrder();

    await createNotification({
      userId: replacementBatch.supplierId,
      type: 'AI_RECOVERY',
      title: `Pesanan Re-alokasi AI Masuk — ${po.poNumber}`,
      body: `${po.buyerName} menyetujui usulan AI untuk mengalihkan ${po.allocatedKg} kg ${po.variety} ke toko Anda. Mohon konfirmasi stok (Gate 2).`,
      href: '/dashboard',
    });

    return NextResponse.json({ order: po });
  }

  // Gate 1: Exporter or Buyer owning this PO
  if (user.role === 'exporter' || user.role === 'buyer') {
    if (po.exporterId !== user.id) {
      return NextResponse.json({ error: 'Anda bukan pemilik PO ini' }, { status: 403 });
    }
    if (po.status !== 'AWAITING_EXPORTER') {
      return NextResponse.json({ error: 'PO tidak sedang menunggu Gate 1 Pembeli/Pengekspor' }, { status: 409 });
    }
    if (body.decision === 'reject') {
      po.status = 'REJECTED';
      po.note = body.note?.trim() || 'Ditolak oleh Pembeli pada Gate 1.';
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
      po.note = `Gate 1 disetujui oleh ${user.name}. Menunggu konfirmasi stok (Gate 2) dari ${po.allocations.length} penjual terpilih.`;
      po.auditEvents.push({
        at: now,
        actor: user.name,
        role: user.role,
        event: 'GATE_1_APPROVED',
        detail: po.note,
      });

      const sellerIds = Array.from(new Set(po.allocations.map((a) => a.supplierId)));
      await Promise.all(
        sellerIds.map((sid) =>
          createNotification({
            userId: sid,
            type: 'ORDER',
            title: `Pesanan Baru Menunggu Konfirmasi Stok — ${po.poNumber}`,
            body: `${po.buyerName} memesan ${po.allocatedKg} kg ${po.variety}. Konfirmasi stok (Gate 2) agar pembeli dapat membayar.`,
            href: '/dashboard',
          })
        )
      );
    }
    await persistOrder();
    return NextResponse.json({ order: po });
  }

  // Gate 2: Allocated Seller confirms stock availability
  if (user.role === 'supplier' || user.role === 'farmer') {
    if (po.status !== 'AWAITING_SUPPLIERS') {
      return NextResponse.json({ error: 'PO tidak sedang menunggu konfirmasi Penjual (Gate 2)' }, { status: 409 });
    }
    const myAllocations = po.allocations.filter((a) => a.supplierId === user.id);
    if (myAllocations.length === 0) {
      return NextResponse.json({ error: 'Akun Penjual Anda tidak termasuk dalam alokasi PO ini' }, { status: 403 });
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

      // Autonomous AI Failure Recovery: immediately search verified fallback supplier!
      const proposal = buildFallbackReallocationProposal(po, user.id, user.organization || user.name, db.processedBatches);
      if (proposal) {
        po.fallbackProposal = proposal;
        po.auditEvents.push({
          at: now,
          actor: 'NusaExport AI Recovery Agent',
          role: 'agent',
          event: 'AI_REALLOCATION_PROPOSED',
          detail: proposal.reason,
        });
      }

      await persistOrder();

      await createNotification({
        userId: po.exporterId,
        type: proposal ? 'AI_RECOVERY' : 'ORDER',
        title: proposal
          ? `Stok Ditolak — AI Menyiapkan Penjual Pengganti (${po.poNumber})`
          : `Pesanan ${po.poNumber} Ditolak Penjual`,
        body: proposal
          ? `${user.organization} menolak stok. Agen AI merekomendasikan ${proposal.alternativeSupplierName} ($${proposal.alternativeUnitPriceUsd}/kg). Klik Setujui Re-alokasi di dashboard.`
          : po.note,
        href: '/dashboard',
      });

      return NextResponse.json({ order: po });
    }

    // Verify aggregated stock availability before committing Gate 2 lock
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
      // DEADLOCK FIX: Keep shipmentStage = 'PENDING' until Buyer pays & Seller verifies payment!
      // That way Buyer can still cancel an UNPAID order, and Seller starts PREPARING after VERIFIED.
      po.shipmentStage = po.paymentStatus === 'VERIFIED' ? 'PREPARING' : 'PENDING';
      // 24-hour payment SLA countdown (Shopee/Tokopedia standard)
      po.paymentDeadlineAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

      // Atomically deduct stock across aggregated allocations
      const totalByBatch = new Map<string, number>();
      for (const alloc of po.allocations) {
        totalByBatch.set(alloc.batchId, (totalByBatch.get(alloc.batchId) || 0) + alloc.allocatedKg);
      }
      const deducted: Array<{ batchId: string; kg: number }> = [];
      for (const [batchId, kg] of totalByBatch.entries()) {
        if (isSupabase) {
          const rpcRes = await adjustBatchStockInDb(batchId, -kg);
          if (!rpcRes?.ok) {
            for (const d of deducted) await adjustBatchStockInDb(d.batchId, d.kg);
            return NextResponse.json(
              { error: `Stok batch ${batchId} tidak mencukupi saat penguncian atomik.` },
              { status: 409 }
            );
          }
          deducted.push({ batchId, kg });
        } else {
          const batch = db.processedBatches.find((b) => b.id === batchId);
          if (batch) {
            batch.availableKg = Math.max(0, batch.availableKg - kg);
            if (batch.availableKg === 0) batch.status = 'RESERVED';
          }
        }
      }

      po.sha256Hash = buildOrderDigest(po);
      po.webhookStatus = 'DISPATCHED';
      po.note =
        'Stok dikonfirmasi penjual (Gate 2). Silakan selesaikan transfer bank & unggah bukti dalam 24 jam agar pesanan segera dikemas.';
      po.auditEvents.push({
        at: now,
        actor: user.name,
        role: user.role,
        event: 'GATE_2_COMPLETE',
        detail: `Alokasi (${po.allocations.length}/${po.allocations.length}) dikonfirmasi. Batas bayar 24 jam aktif. SHA-256 ${po.sha256Hash.slice(0, 12)}…`,
      });

      // Record signed internal audit event webhook (non-blocking)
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
        // Non-blocking audit hook
      }

      const run = db.agentRuns.find((r) => r.poId === po.id);
      if (run) {
        run.status = 'COMPLETED';
        const gateStep = run.steps.find((s) => s.tool === 'stage_multi_supplier_po');
        if (gateStep) {
          gateStep.status = 'DONE';
          gateStep.summary = `Gate 1 + Gate 2 (${po.allocations.length}/${po.allocations.length} penjual) selesai. Stok dikunci atomik.`;
        }
        run.steps.push({
          step: run.steps.length + 1,
          tool: 'record_signed_audit_digest',
          status: 'DONE',
          summary: `Jejak audit SHA-256 (${po.sha256Hash.slice(0, 12)}…) & notifikasi batas bayar 24 jam tercatat.`,
          durationMs: 64,
          outputPreview: `digest=${po.sha256Hash.slice(0, 16)}…, sla=24h`,
        });
        if (isSupabase) await insertAgentRunRow(run);
      }

      await createNotification({
        userId: po.exporterId,
        type: 'PAYMENT',
        title: `Stok Disetujui — Silakan Bayar ${po.poNumber} (24 Jam)`,
        body: `${user.organization} mengonfirmasi stok tersedia. Unggah bukti transfer Rp${po.totalIdr.toLocaleString('id-ID')} dalam 24 jam.`,
        href: '/dashboard',
      });
      const buyerAcc = await getUserById(po.exporterId);
      if (buyerAcc) {
        sendOrderEventEmail({
          to: buyerAcc.email,
          recipientName: buyerAcc.name,
          lang: buyerAcc.preferredLang,
          subjectId: `Stok Disetujui — Selesaikan Pembayaran ${po.poNumber}`,
          subjectEn: `Stock Confirmed — Complete Payment for ${po.poNumber}`,
          headingId: 'Stok Tersedia! Formulir Pembayaran Sudah Dibuka',
          headingEn: 'Stock Confirmed! Bank Transfer Unlocked',
          bodyId: `${user.organization} telah menyetujui stok untuk ${po.poNumber}. Silakan selesaikan transfer bank Rp${po.totalIdr.toLocaleString('id-ID')} dan unggah bukti transfer dalam 24 jam.`,
          bodyEn: `${user.organization} confirmed stock for ${po.poNumber} ($${po.totalUsd}). Please complete your bank transfer and upload proof within 24 hours.`,
        }).catch(() => {});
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

    await persistOrder();
    return NextResponse.json({ order: po });
  }

  return NextResponse.json({ error: 'Peran Anda tidak berwenang menyetujui PO' }, { status: 403 });
}
