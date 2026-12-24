import { NextResponse } from 'next/server';
import { getSessionUserId } from '@/lib/auth';
import { getDatabase, saveDatabase } from '@/lib/store';

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: 'Silakan login terlebih dahulu' }, { status: 401 });

  const { id } = await context.params;
  const body = (await req.json().catch(() => ({}))) as { decision?: 'approve' | 'reject' };
  if (!body.decision || !['approve', 'reject'].includes(body.decision)) {
    return NextResponse.json({ error: 'Decision harus approve atau reject' }, { status: 400 });
  }

  const db = await getDatabase();
  const prt = db.partnerships.find((p) => p.id === id);
  if (!prt) return NextResponse.json({ error: 'Pengajuan tidak ditemukan' }, { status: 404 });

  // Only the receiving target (Supplier for Farmer app, Exporter for Supplier app) may decide
  if (prt.targetId !== userId) {
    return NextResponse.json({ error: 'Hanya pihak tujuan yang berwenang menyetujui pengajuan ini' }, { status: 403 });
  }

  prt.status = body.decision === 'approve' ? 'APPROVED' : 'REJECTED';
  prt.decidedAt = new Date().toISOString();
  await saveDatabase(db);
  return NextResponse.json({ partnership: prt });
}
