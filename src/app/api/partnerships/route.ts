import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { getSessionUserId } from '@/lib/auth';
import { getDatabase, saveDatabase } from '@/lib/store';
import type { Partnership, PartnershipType } from '@/lib/types';

export async function POST(req: Request) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: 'Silakan login terlebih dahulu' }, { status: 401 });

  const body = (await req.json().catch(() => ({}))) as {
    counterpartyId?: string;
    pitch?: string;
    proposedRate?: string;
  };

  const counterpartyId = String(body.counterpartyId || '').trim();
  const pitch = String(body.pitch || '').trim();
  const proposedRate = String(body.proposedRate || '').trim();

  if (!counterpartyId || pitch.length < 5) {
    return NextResponse.json({ error: 'Pilih mitra tujuan dan isi pesan pengajuan (min. 5 karakter)' }, { status: 400 });
  }

  const db = await getDatabase();
  const me = db.users.find((u) => u.id === userId);
  const other = db.users.find((u) => u.id === counterpartyId);
  if (!me || !other) return NextResponse.json({ error: 'Akun mitra tidak ditemukan' }, { status: 404 });

  let type: PartnershipType;
  let applicantId: string;
  let targetId: string;
  let initiatedBy: 'applicant' | 'target';

  const isProducer = (r: string) => r === 'farmer' || r === 'supplier';

  if (me.role === 'farmer' && (other.role === 'supplier' || other.role === 'farmer')) {
    type = 'FARMER_TO_SUPPLIER';
    applicantId = me.id;
    targetId = other.id;
    initiatedBy = 'applicant';
  } else if (me.role === 'supplier' && other.role === 'farmer') {
    type = 'FARMER_TO_SUPPLIER';
    applicantId = other.id;
    targetId = me.id;
    initiatedBy = 'target';
  } else if (isProducer(me.role) && other.role === 'exporter') {
    type = 'SUPPLIER_TO_EXPORTER';
    applicantId = me.id;
    targetId = other.id;
    initiatedBy = 'applicant';
  } else if (me.role === 'exporter' && isProducer(other.role)) {
    type = 'SUPPLIER_TO_EXPORTER';
    applicantId = other.id;
    targetId = me.id;
    initiatedBy = 'target';
  } else {
    return NextResponse.json(
      { error: 'Kemitraan berlaku antara Petani/Koperasi dan Pengekspor' },
      { status: 400 }
    );
  }

  const existing = db.partnerships.find(
    (p) => p.type === type && p.applicantId === applicantId && p.targetId === targetId && p.status !== 'REJECTED'
  );
  if (existing) {
    return NextResponse.json({ error: 'Pengajuan atau kemitraan dengan pihak ini sudah ada' }, { status: 409 });
  }

  // Always require explicit consent from the receiving counterparty before activating access
  const partnership: Partnership = {
    id: `prt-${crypto.randomUUID().slice(0, 8)}`,
    type,
    applicantId,
    targetId,
    initiatedBy,
    status: 'PENDING',
    pitch,
    proposedRate: proposedRate || '-',
    createdAt: new Date().toISOString(),
    decidedAt: null,
  };

  db.partnerships.unshift(partnership);
  await saveDatabase(db);
  return NextResponse.json({ partnership }, { status: 201 });
}
