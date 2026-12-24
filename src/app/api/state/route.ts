import { NextResponse } from 'next/server';
import { fetchUsdIdrRate } from '@/lib/agent';
import { getSessionUserId, toPublicUser } from '@/lib/auth';
import { getDatabase, getStorageMode, resetDatabase } from '@/lib/store';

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

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { action?: string };
  if (body.action === 'reset') {
    const db = await resetDatabase();
    const fx = await fetchUsdIdrRate();
    const sessionUserId = await getSessionUserId();
    const currentUser = sessionUserId ? db.users.find((u) => u.id === sessionUserId) || null : null;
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
  return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
}
