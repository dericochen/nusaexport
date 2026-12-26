import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { getSessionUserId, verifyWebhookSignature } from '@/lib/auth';
import { getDatabase, getWebhookEvents, saveWebhookEvent } from '@/lib/store';

export async function POST(req: Request) {
  const rawBody = await req.text();
  const sig = req.headers.get('x-nusaexport-signature');
  if (!verifyWebhookSignature(rawBody, sig)) {
    return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 401 });
  }

  let payload: { event?: string; poNumber?: string; sha256Hash?: string; allocatedKg?: number } = {};
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  const entry = {
    id: `wh-${crypto.randomUUID().slice(0, 8)}`,
    receivedAt: new Date().toISOString(),
    event: String(payload.event || 'PO_FINALIZED').slice(0, 64),
    poNumber: String(payload.poNumber || 'UNKNOWN').slice(0, 64),
    digest: String(payload.sha256Hash || '').slice(0, 128),
  };
  await saveWebhookEvent(entry);
  return NextResponse.json({ ok: true, delivered: entry }, { status: 200 });
}

export async function GET() {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = await getDatabase();
  const user = db.users.find((u) => u.id === userId);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const recent = await getWebhookEvents(20);
  return NextResponse.json({ count: recent.length, recent });
}
