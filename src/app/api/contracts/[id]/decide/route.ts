import { NextResponse } from 'next/server';
import { getActiveSessionUser } from '@/lib/auth';
import { createNotification, getDatabase, upsertContractRow } from '@/lib/store';

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await getActiveSessionUser();
  if (auth.status !== 'OK') return NextResponse.json({ error: auth.error }, { status: auth.httpStatus });
  const user = auth.user;

  const { id } = await context.params;
  const body = (await req.json().catch(() => ({}))) as { decision?: 'APPROVE' | 'REJECT' | 'CANCEL' };

  const db = await getDatabase();
  const contract = (db.contracts || []).find((c) => c.id === id);
  if (!contract) {
    return NextResponse.json({ error: 'Kontrak tidak ditemukan.' }, { status: 404 });
  }

  const isBuyer = contract.buyerId === user.id;
  const isSeller = contract.sellerId === user.id;
  if (!isBuyer && !isSeller && user.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const nowIso = new Date().toISOString();
  if (contract.status === 'ACTIVE' && (body.decision === 'REJECT' || body.decision === 'CANCEL')) {
    if (user.role !== 'admin') {
      return NextResponse.json(
        { error: 'Kontrak AKTIF tidak dapat dibatalkan sepihak. Hubungi Admin untuk mediasi.' },
        { status: 409 }
      );
    }
  }
  if (body.decision === 'REJECT') {
    contract.status = 'REJECTED';
  } else if (body.decision === 'CANCEL') {
    contract.status = 'CANCELLED';
  } else if (body.decision === 'APPROVE') {
    if (contract.status === 'REJECTED' || contract.status === 'CANCELLED') {
      return NextResponse.json({ error: 'Kontrak sudah ditutup dan tidak dapat disetujui ulang.' }, { status: 409 });
    }
    if (isBuyer) contract.buyerApprovedAt = nowIso;
    if (isSeller) contract.sellerApprovedAt = nowIso;
    // Active ONLY once BOTH parties have approved
    if (contract.buyerApprovedAt && contract.sellerApprovedAt) {
      contract.status = 'ACTIVE';
    } else if (contract.buyerApprovedAt) {
      contract.status = 'PENDING_SELLER';
    } else {
      contract.status = 'PENDING_BUYER';
    }
  } else {
    return NextResponse.json({ error: 'Keputusan tidak valid.' }, { status: 400 });
  }

  contract.updatedAt = nowIso;
  await upsertContractRow(contract, db);
  await createNotification({
    userId: isBuyer ? contract.sellerId : contract.buyerId,
    type: 'ORDER',
    title: `Kontrak ${contract.contractNumber}: ${contract.status}`,
    body: `${user.organization || user.name} memperbarui status kontrak menjadi ${contract.status}.`,
    href: '/dashboard?tab=contracts',
  });
  return NextResponse.json({ contract });
}
