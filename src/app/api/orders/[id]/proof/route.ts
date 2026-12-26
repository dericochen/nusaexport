import { NextResponse } from 'next/server';
import { getSessionUserId } from '@/lib/auth';
import { getDatabase } from '@/lib/store';

export const dynamic = 'force-dynamic';

/**
 * Authorized image endpoint for payment transfer proofs and bank mutation screenshots.
 * Keeps large base64 blobs out of bulk GET /api/state payloads while strictly enforcing access control.
 */
export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await context.params;
  const kind = new URL(req.url).searchParams.get('kind') === 'dispute' ? 'dispute' : 'payment';

  const db = await getDatabase();
  const user = db.users.find((u) => u.id === userId);
  const order = db.purchaseOrders.find((o) => o.id === id);
  if (!user || !order) {
    return NextResponse.json({ error: 'Bukti tidak ditemukan' }, { status: 404 });
  }

  const isBuyer = order.exporterId === user.id;
  const isSeller = order.allocations.some((a) => a.supplierId === user.id);
  const isAdmin = user.role === 'admin';
  if (!isBuyer && !isSeller && !isAdmin) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const raw =
    kind === 'dispute' ? order.dispute?.mutationProofImage : order.paymentProof?.proofImage;
  if (!raw) {
    return NextResponse.json({ error: 'Belum ada lampiran bukti' }, { status: 404 });
  }

  if (raw.startsWith('https://')) {
    return NextResponse.redirect(raw, 302);
  }

  const match = raw.match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,(.+)$/i);
  if (!match) {
    return NextResponse.json({ error: 'Format lampiran tidak valid' }, { status: 400 });
  }

  const mime = match[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : match[1].toLowerCase();
  const buffer = Buffer.from(match[2], 'base64');
  return new NextResponse(buffer, {
    status: 200,
    headers: {
      'Content-Type': mime,
      'Cache-Control': 'private, max-age=300',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
