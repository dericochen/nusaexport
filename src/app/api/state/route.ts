import { NextResponse } from 'next/server';
import { fetchUsdIdrRate } from '@/lib/agent';
import { getSessionUserId, toPublicUser } from '@/lib/auth';
import { getDatabase, getStorageMode } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function GET() {
  const [db, fx, sessionUserId] = await Promise.all([
    getDatabase(),
    fetchUsdIdrRate(),
    getSessionUserId(),
  ]);

  const currentUser = sessionUserId
    ? db.users.find((u) => u.id === sessionUserId) || null
    : null;

  return NextResponse.json({
    currentUser: currentUser ? toPublicUser(currentUser) : null,
    users: db.users.map(toPublicUser),
    partnerships: db.partnerships,
    harvestLots: db.harvestLots,
    processedBatches: db.processedBatches,
    purchaseOrders: db.purchaseOrders,
    agentRuns: db.agentRuns,
    fx,
    storageMode: getStorageMode(),
  });
}
