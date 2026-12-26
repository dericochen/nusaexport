import { NextResponse } from 'next/server';
import { fetchUsdIdrRate } from '@/lib/agent';
import { getSessionUserId, toPublicUser } from '@/lib/auth';
import { getDatabase, getStorageMode } from '@/lib/store';
import type { HarvestLot, PublicUser } from '@/lib/types';

export const dynamic = 'force-dynamic';

function sanitizeDirectoryUser(
  u: PublicUser,
  viewerId: string | null,
  isAdmin: boolean,
  allowedBankSellerIds?: Set<string>
): PublicUser {
  if (isAdmin || u.id === viewerId) return u;
  const canSeeBank = Boolean(allowedBankSellerIds?.has(u.id));
  // Explicit allowlist projection — never leak phone, savedAddresses, npwp, nib, businessAddress, or bank details to other users
  return {
    id: u.id,
    username: u.username,
    email: '',
    name: u.name,
    organization: u.organization,
    role: u.role,
    region: u.region,
    bio: u.bio,
    preferredLang: u.preferredLang,
    bankName: canSeeBank ? u.bankName : undefined,
    bankAccountNo: canSeeBank ? u.bankAccountNo : undefined,
    bankAccountName: canSeeBank ? u.bankAccountName : undefined,
    verified: u.verified,
    verificationStatus: u.verificationStatus,
    createdAt: u.createdAt,
  };
}

function redactFarmGatePrice(lot: HarvestLot): HarvestLot {
  return { ...lot, farmGateIdrPerKg: 0, geoJsonSnippet: undefined };
}

function stripOrderBase64Proofs<T extends { id: string; paymentProof?: { proofImage: string }; dispute?: { mutationProofImage: string } }>(
  orders: T[]
): T[] {
  return orders.map((o) => {
    const next = { ...o };
    if (next.paymentProof && next.paymentProof.proofImage?.startsWith('data:image/')) {
      next.paymentProof = { ...next.paymentProof, proofImage: `/api/orders/${o.id}/proof?kind=payment` };
    }
    if (next.dispute && next.dispute.mutationProofImage?.startsWith('data:image/')) {
      next.dispute = { ...next.dispute, mutationProofImage: `/api/orders/${o.id}/proof?kind=dispute` };
    }
    return next;
  });
}

export async function GET() {
  const [db, fx, sessionUserId] = await Promise.all([
    getDatabase(),
    fetchUsdIdrRate(),
    getSessionUserId(),
  ]);

  const currentUserAcc = sessionUserId
    ? db.users.find((u) => u.id === sessionUserId) || null
    : null;
  const currentUser = currentUserAcc ? toPublicUser(currentUserAcc) : null;
  const isAdmin = currentUser?.role === 'admin';

  const mySellerIdsWithOrders = new Set(
    currentUser
      ? db.purchaseOrders
          .filter((po) => po.exporterId === currentUser.id)
          .flatMap((po) => po.allocations.map((a) => a.supplierId))
      : []
  );
  const users = db.users
    .map(toPublicUser)
    .map((u) => sanitizeDirectoryUser(u, currentUser?.id || null, isAdmin, mySellerIdsWithOrders));

  if (!currentUser) {
    const publicBatchLotIds = new Set(
      db.processedBatches
        .filter((b) => b.status === 'READY')
        .flatMap((b) => b.links.map((l) => l.harvestLotId))
    );
    return NextResponse.json({
      currentUser: null,
      users: users.filter((u) => u.role === 'supplier' || u.role === 'exporter'),
      partnerships: [],
      harvestLots: db.harvestLots
        .filter((h) => publicBatchLotIds.has(h.id))
        .map(redactFarmGatePrice),
      processedBatches: db.processedBatches.filter((b) => b.status === 'READY'),
      purchaseOrders: [],
      agentRuns: [],
      reviews: db.reviews || [],
      vouchers: [],
      contracts: [],
      fx,
      storageMode: getStorageMode(),
    });
  }

  if (isAdmin) {
    return NextResponse.json({
      currentUser,
      users,
      partnerships: db.partnerships,
      harvestLots: db.harvestLots,
      processedBatches: db.processedBatches,
      purchaseOrders: stripOrderBase64Proofs(db.purchaseOrders),
      agentRuns: db.agentRuns,
      reviews: db.reviews || [],
      vouchers: db.vouchers || [],
      contracts: db.contracts || [],
      fx,
      storageMode: getStorageMode(),
    });
  }

  const partnerships = db.partnerships.filter(
    (p) => p.applicantId === currentUser.id || p.targetId === currentUser.id
  );

  const purchaseOrders = db.purchaseOrders.filter(
    (po) =>
      po.exporterId === currentUser.id ||
      po.allocations.some((a) => a.supplierId === currentUser.id)
  );

  const agentRuns = db.agentRuns.filter((r) => r.exporterId === currentUser.id);

  // Strict harvest lot visibility by role
  let harvestLots: HarvestLot[] = [];
  if (currentUser.role === 'farmer' || currentUser.role === 'supplier') {
    const approvedFarmerIds = new Set(
      partnerships
        .filter((p) => p.type === 'FARMER_TO_SUPPLIER' && p.status === 'APPROVED')
        .map((p) => p.applicantId)
    );
    const myBatchLotIds = new Set(
      db.processedBatches
        .filter((b) => b.supplierId === currentUser.id)
        .flatMap((b) => b.links.map((l) => l.harvestLotId))
    );
    harvestLots = db.harvestLots.filter(
      (l) => l.farmerId === currentUser.id || approvedFarmerIds.has(l.farmerId) || myBatchLotIds.has(l.id)
    );
  } else {
    // Exporters & global buyers see traceability coordinates/codes without private farm-gate prices
    const visibleLotIds = new Set(
      db.processedBatches
        .filter((b) => b.status === 'READY' || purchaseOrders.some((po) => po.allocations.some((a) => a.batchId === b.id)))
        .flatMap((b) => b.links.map((l) => l.harvestLotId))
    );
    harvestLots = db.harvestLots
      .filter((l) => visibleLotIds.has(l.id))
      .map(redactFarmGatePrice);
  }

  return NextResponse.json({
    currentUser,
    users,
    partnerships,
    harvestLots,
    processedBatches: db.processedBatches,
    purchaseOrders: stripOrderBase64Proofs(purchaseOrders),
    agentRuns,
    reviews: db.reviews || [],
    vouchers:
      currentUser.role === 'supplier' || currentUser.role === 'farmer'
        ? (db.vouchers || []).filter((v) => v.sellerId === currentUser.id)
        : [],
    contracts: (db.contracts || []).filter(
      (c) => c.buyerId === currentUser.id || c.sellerId === currentUser.id
    ),
    fx,
    storageMode: getStorageMode(),
  });
}
