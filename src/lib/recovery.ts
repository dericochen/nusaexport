import type { FallbackReallocationProposal, ProcessedBatch, PurchaseOrder } from './types';

/**
 * Autonomous AI Failure Recovery helper:
 * When a Seller rejects Gate 2, scans READY non-archived batches of the same coffee variety
 * with sufficient stock from other Sellers and proposes the best replacement for human approval.
 */
export function buildFallbackReallocationProposal(
  po: PurchaseOrder,
  rejectedSupplierId: string,
  rejectedSupplierName: string,
  allBatches: ProcessedBatch[]
): FallbackReallocationProposal | null {
  const rejectedAlloc = po.allocations.find((a) => a.supplierId === rejectedSupplierId);
  if (!rejectedAlloc) return null;
  const neededKg = rejectedAlloc.allocatedKg;

  const candidates = allBatches
    .filter(
      (b) =>
        b.status === 'READY' &&
        !b.archived &&
        b.supplierId !== rejectedSupplierId &&
        b.variety === po.variety &&
        b.availableKg >= neededKg
    )
    .sort((a, b) => {
      const verDiff = Number(b.verifiedListing) - Number(a.verifiedListing);
      if (verDiff !== 0) return verDiff;
      const priceDiff = a.unitPriceUsd - b.unitPriceUsd;
      if (Math.abs(priceDiff) > 0.4) return priceDiff;
      return b.cuppingScore - a.cuppingScore;
    });

  const best = candidates[0];
  if (!best) return null;

  const oldSub = rejectedAlloc.unitPriceUsd * neededKg;
  const newSub = best.unitPriceUsd * neededKg;
  const priceDiffUsd = Number((newSub - oldSub).toFixed(2));

  return {
    rejectedSupplierId,
    rejectedSupplierName,
    alternativeBatchId: best.id,
    alternativeBatchCode: best.code,
    alternativeSupplierId: best.supplierId,
    alternativeSupplierName: best.processorName,
    alternativeRegion: best.region,
    alternativeUnitPriceUsd: best.unitPriceUsd,
    alternativeCuppingScore: best.cuppingScore,
    availableKg: best.availableKg,
    priceDiffUsd,
    reason: `Agen AI menemukan pengganti terverifikasi untuk ${neededKg} kg ${po.variety}: ${best.processorName} (${best.region}, SCA ${best.cuppingScore}, $${best.unitPriceUsd}/kg, stok ${best.availableKg} kg).`,
    proposedAt: new Date().toISOString(),
    status: 'PROPOSED',
  };
}
