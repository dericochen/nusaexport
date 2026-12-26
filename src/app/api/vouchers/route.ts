import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { getSessionUserId } from '@/lib/auth';
import { deleteVoucherRow, getDatabase, getStorageMode, saveDatabase } from '@/lib/store';
import { evaluateVoucher, type VoucherCartLine } from '@/lib/vouchers';

export async function GET() {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = await getDatabase();
  const user = db.users.find((u) => u.id === userId);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const all = db.vouchers || [];
  if (user.role === 'admin') return NextResponse.json({ vouchers: all });
  if (user.role === 'supplier' || user.role === 'farmer') {
    return NextResponse.json({ vouchers: all.filter((v) => v.sellerId === user.id) });
  }
  // Buyers see active vouchers with remaining quota (without leaking redeemed user IDs)
  return NextResponse.json({
    vouchers: all
      .filter((v) => v.active && v.usedCount < v.maxUses && new Date(v.expiresAt).getTime() > Date.now())
      .map((v) => ({ ...v, redeemedUserIds: [] })),
  });
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as {
    action?: 'create' | 'validate';
    code?: string;
    description?: string;
    discountType?: 'PERCENT' | 'FIXED_USD';
    discountValue?: number;
    minQtyKg?: number;
    maxUses?: number;
    maxUsers?: number;
    expiresInDays?: number;
    subtotalUsd?: number;
    totalQtyKg?: number;
    sellerIds?: string[];
    lines?: VoucherCartLine[];
  };

  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: 'Silakan masuk terlebih dahulu.' }, { status: 401 });

  const db = await getDatabase();
  const user = db.users.find((u) => u.id === userId);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  if (body.action === 'validate') {
    const res = evaluateVoucher(
      db.vouchers || [],
      String(body.code || ''),
      user.id,
      Number(body.subtotalUsd) || 0,
      Number(body.totalQtyKg) || 0,
      Array.isArray(body.sellerIds) ? body.sellerIds : [],
      Array.isArray(body.lines) ? body.lines : undefined
    );
    if (!res.ok) return NextResponse.json({ error: res.error }, { status: 400 });
    return NextResponse.json({
      valid: true,
      code: res.voucher.code,
      description: res.voucher.description,
      discountUsd: res.discountUsd,
      remainingUses: res.voucher.maxUses - res.voucher.usedCount,
    });
  }

  // Create voucher (Seller / Admin)
  if (user.role !== 'supplier' && user.role !== 'farmer' && user.role !== 'admin') {
    return NextResponse.json({ error: 'Hanya Seller yang dapat membuat voucher.' }, { status: 403 });
  }

  const code = String(body.code || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '');
  if (code.length < 3 || code.length > 24) {
    return NextResponse.json({ error: 'Kode voucher harus 3–24 karakter (huruf/angka).' }, { status: 400 });
  }

  db.vouchers = db.vouchers || [];
  if (db.vouchers.some((v) => v.code.toUpperCase() === code)) {
    return NextResponse.json({ error: `Kode voucher "${code}" sudah ada.` }, { status: 409 });
  }

  const discountType: 'PERCENT' | 'FIXED_USD' = body.discountType === 'FIXED_USD' ? 'FIXED_USD' : 'PERCENT';
  const discountValue = Number(body.discountValue);
  if (!Number.isFinite(discountValue) || discountValue <= 0 || (discountType === 'PERCENT' && discountValue > 70)) {
    return NextResponse.json({ error: 'Nilai diskon tidak valid (persen maks. 70%).' }, { status: 400 });
  }
  const maxUses = Math.max(1, Math.min(1000, Math.round(Number(body.maxUses) || 1)));
  const maxUsers = Math.max(1, Math.min(maxUses, Math.round(Number(body.maxUsers) || 1)));
  const days = Math.max(1, Math.min(365, Math.round(Number(body.expiresInDays) || 30)));

  const voucher = {
    id: `vch-${crypto.randomBytes(4).toString('hex')}`,
    code,
    sellerId: user.id,
    sellerName: user.organization || user.name,
    description: String(body.description || `Diskon nego ${user.organization}`).trim().slice(0, 120),
    discountType,
    discountValue,
    minQtyKg: body.minQtyKg ? Math.max(1, Math.round(Number(body.minQtyKg))) : undefined,
    maxUses,
    maxUsers,
    usedCount: 0,
    redeemedUserIds: [],
    expiresAt: new Date(Date.now() + days * 86_400_000).toISOString(),
    active: true,
    createdAt: new Date().toISOString(),
  };

  db.vouchers.unshift(voucher);
  await saveDatabase(db);
  return NextResponse.json({ voucher }, { status: 201 });
}

export async function DELETE(req: Request) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const id = new URL(req.url).searchParams.get('id') || '';
  const db = await getDatabase();
  const user = db.users.find((u) => u.id === userId);
  const idx = (db.vouchers || []).findIndex((v) => v.id === id);
  if (idx === -1 || !user) return NextResponse.json({ error: 'Voucher tidak ditemukan.' }, { status: 404 });
  if (db.vouchers![idx].sellerId !== user.id && user.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  db.vouchers!.splice(idx, 1);
  if (getStorageMode() === 'supabase') {
    await deleteVoucherRow(id);
  } else {
    await saveDatabase(db);
  }
  return NextResponse.json({ ok: true });
}
