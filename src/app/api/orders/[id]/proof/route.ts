import { NextResponse } from 'next/server';
import { getActiveSessionUser } from '@/lib/auth';
import { downloadPrivateStorageImage } from '@/lib/media-storage';
import { getOrderById } from '@/lib/store';

function parseDataUrl(dataUrl: string): { mime: string; buffer: Buffer } | null {
  const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!match) return null;
  return {
    mime: match[1],
    buffer: Buffer.from(match[2], 'base64'),
  };
}

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await getActiveSessionUser();
  if (auth.status !== 'OK') {
    return NextResponse.json({ error: auth.error }, { status: auth.httpStatus });
  }
  const user = auth.user;

  const { id } = await context.params;
  const kind = new URL(req.url).searchParams.get('kind') || 'payment';

  // Targeted single-row lookup (no full 11-table scan!)
  const order = await getOrderById(id);
  if (!order) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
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
    return NextResponse.json({ error: 'Bukti belum tersedia' }, { status: 404 });
  }

  // Serve from private Supabase Storage bucket when offloaded
  if (raw.startsWith('storage://')) {
    const file = await downloadPrivateStorageImage(raw);
    if (!file) {
      return NextResponse.json({ error: 'Berkas bukti tidak ditemukan di storage' }, { status: 404 });
    }
    return new NextResponse(new Uint8Array(file.buffer), {
      status: 200,
      headers: {
        'Content-Type': file.mime,
        'Cache-Control': 'private, max-age=300',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  }

  if (raw.startsWith('https://')) {
    return NextResponse.redirect(raw);
  }

  const parsed = parseDataUrl(raw);
  if (!parsed) {
    return NextResponse.json({ error: 'Format gambar tidak valid' }, { status: 400 });
  }

  return new NextResponse(new Uint8Array(parsed.buffer), {
    status: 200,
    headers: {
      'Content-Type': parsed.mime,
      'Cache-Control': 'private, max-age=300',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
