import { NextResponse } from 'next/server';
import { getSessionUserId, toPublicUser } from '@/lib/auth';
import { getDatabase, saveDatabase } from '@/lib/store';
import type { VerificationStatus } from '@/lib/types';

const VALID_STATUS: VerificationStatus[] = ['NEW', 'VERIFIED', 'SUSPENDED'];

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const adminId = await getSessionUserId();
  if (!adminId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = await getDatabase();
  const admin = db.users.find((u) => u.id === adminId);
  if (!admin || admin.role !== 'admin') {
    return NextResponse.json({ error: 'Hanya Admin yang dapat memverifikasi akun' }, { status: 403 });
  }

  const { id } = await context.params;
  const body = (await req.json().catch(() => ({}))) as { verificationStatus?: VerificationStatus };
  if (!body.verificationStatus || !VALID_STATUS.includes(body.verificationStatus)) {
    return NextResponse.json({ error: 'Status verifikasi tidak valid' }, { status: 400 });
  }

  const target = db.users.find((u) => u.id === id);
  if (!target) return NextResponse.json({ error: 'Akun tidak ditemukan' }, { status: 404 });
  if (target.id === 'usr-adm-1' || target.username === 'adminkopi123') {
    return NextResponse.json({ error: 'Status akun Admin utama tidak dapat diubah' }, { status: 400 });
  }
  if (target.id === admin.id) {
    return NextResponse.json({ error: 'Anda tidak dapat menonaktifkan akun sendiri' }, { status: 400 });
  }

  target.verificationStatus = body.verificationStatus;
  target.verified = body.verificationStatus === 'VERIFIED';

  await saveDatabase(db);
  return NextResponse.json({ user: toPublicUser(target) });
}
