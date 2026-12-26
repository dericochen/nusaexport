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

  // Only the receiving party (never the initiator) may approve or reject the partnership
  const approverId = prt.initiatedBy === 'target' ? prt.applicantId : prt.targetId;
  if (approverId !== userId) {
    return NextResponse.json({ error: 'Hanya pihak yang menerima pengajuan yang berwenang memutuskan kemitraan ini' }, { status: 403 });
  }
  if (prt.status !== 'PENDING') {
    return NextResponse.json({ error: 'Pengajuan kemitraan ini sudah diputuskan sebelumnya' }, { status: 409 });
  }

  prt.status = body.decision === 'approve' ? 'APPROVED' : 'REJECTED';
  prt.decidedAt = new Date().toISOString();
  await saveDatabase(db);
  return NextResponse.json({ partnership: prt });
}
