import { NextResponse } from 'next/server';
import { getSessionUserId } from '@/lib/auth';
import { getDatabase, saveDatabase } from '@/lib/store';

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const adminId = await getSessionUserId();
  if (!adminId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = await getDatabase();
  const admin = db.users.find((u) => u.id === adminId);
  if (!admin || admin.role !== 'admin') {
    return NextResponse.json({ error: 'Hanya Admin yang dapat memoderasi katalog' }, { status: 403 });
  }

  const { id } = await context.params;
  const body = (await req.json().catch(() => ({}))) as {
    verifiedListing?: boolean;
    featured?: boolean;
  };

  const batch = db.processedBatches.find((b) => b.id === id);
  if (!batch) return NextResponse.json({ error: 'Produk katalog tidak ditemukan' }, { status: 404 });

  if (typeof body.verifiedListing === 'boolean') batch.verifiedListing = body.verifiedListing;
  if (typeof body.featured === 'boolean') batch.featured = body.featured;

  await saveDatabase(db);
  return NextResponse.json({ batch });
}
