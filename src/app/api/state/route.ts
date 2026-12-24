import { NextResponse } from 'next/server';
import { fetchUsdIdrRate } from '@/lib/agent';
import { getDatabase, getStorageMode, resetDatabase } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function GET() {
  const [db, fx] = await Promise.all([getDatabase(), fetchUsdIdrRate()]);
  return NextResponse.json({ ...db, fx, storageMode: getStorageMode() });
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { action?: string };
  if (body.action === 'reset') {
    const db = await resetDatabase();
    const fx = await fetchUsdIdrRate();
    return NextResponse.json({ ...db, fx, storageMode: getStorageMode() });
  }
  return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
}
