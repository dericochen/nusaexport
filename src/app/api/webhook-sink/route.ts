import { NextResponse } from 'next/server';

const webhookLog: Array<{ receivedAt: string; event: string; poNumber: string; digest: string }> = [];

export async function POST(req: Request) {
  const payload = (await req.json().catch(() => ({}))) as {
    event?: string;
    poNumber?: string;
    sha256Hash?: string;
  };
  const entry = {
    receivedAt: new Date().toISOString(),
    event: String(payload.event || 'PO_FINALIZED'),
    poNumber: String(payload.poNumber || 'UNKNOWN'),
    digest: String(payload.sha256Hash || ''),
  };
  webhookLog.unshift(entry);
  if (webhookLog.length > 50) webhookLog.length = 50;
  return NextResponse.json({ ok: true, delivered: entry }, { status: 200 });
}

export async function GET() {
  return NextResponse.json({ count: webhookLog.length, recent: webhookLog.slice(0, 10) });
}
