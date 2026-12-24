import { NextResponse } from 'next/server';
import { fetchUsdIdrRate } from '@/lib/agent';
import { getSessionUserId, toPublicUser } from '@/lib/auth';
import { getDatabase, getStorageMode } from '@/lib/store';
import type { PublicUser } from '@/lib/types';

export const dynamic = 'force-dynamic';

function sanitizeDirectoryUser(u: PublicUser, viewerId: string | null, isAdmin: boolean): PublicUser {
  if (isAdmin || u.id === viewerId) return u;
  // Hide personal emails of other accounts from non-admin clients
  return { ...u, email: '' };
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

  const users = db.users
    .map(toPublicUser)
    .map((u) => sanitizeDirectoryUser(u, currentUser?.id || null, isAdmin));

  // Strict server-side data isolation by authenticated user & role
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
      harvestLots: db.harvestLots.filter((h) => publicBatchLotIds.has(h.id)),
      processedBatches: db.processedBatches.filter((b) => b.status === 'READY'),
      purchaseOrders: [],
      agentRuns: [],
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
      purchaseOrders: db.purchaseOrders,
      agentRuns: db.agentRuns,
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

  return NextResponse.json({
    currentUser,
    users,
    partnerships,
    harvestLots: db.harvestLots,
    processedBatches: db.processedBatches,
    purchaseOrders,
    agentRuns,
    fx,
    storageMode: getStorageMode(),
  });
}
