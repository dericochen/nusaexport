import { NextResponse } from 'next/server';
import { getSessionUserId } from '@/lib/auth';
import { validateAddressMatchesCountry } from '@/lib/shipping';
import { getDatabase, saveDatabase } from '@/lib/store';
import { validateFullShippingAddress } from '@/lib/validation';
import type { SavedAddress } from '@/lib/types';

export async function GET() {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: 'Silakan masuk terlebih dahulu' }, { status: 401 });
  const db = await getDatabase();
  const user = db.users.find((u) => u.id === userId);
  if (!user) return NextResponse.json({ error: 'Akun tidak ditemukan' }, { status: 404 });
  return NextResponse.json({ addresses: user.savedAddresses || [] });
}

export async function POST(req: Request) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: 'Silakan masuk terlebih dahulu' }, { status: 401 });

  const db = await getDatabase();
  const user = db.users.find((u) => u.id === userId);
  if (!user) return NextResponse.json({ error: 'Akun tidak ditemukan' }, { status: 404 });

  const body = (await req.json().catch(() => ({}))) as Partial<SavedAddress>;
  const label = String(body.label || 'Alamat Utama').trim().slice(0, 40);
  const recipientName = String(body.recipientName || '').trim();
  const phone = String(body.phone || '').trim();
  const country = String(body.country || '').trim();
  const province = String(body.province || '').trim() || undefined;
  const city = String(body.city || '').trim();
  const district = String(body.district || '').trim() || undefined;
  const village = String(body.village || '').trim() || undefined;
  const postalCode = String(body.postalCode || '').trim();
  const streetAddress = String(body.streetAddress || '').trim();
  const addressDetail = String(body.addressDetail || '').trim().slice(0, 200) || undefined;

  const fullAddrCheck = validateFullShippingAddress({
    recipientName,
    phone,
    country,
    province,
    city,
    postalCode,
    streetAddress,
    addressDetail,
  });
  if (!fullAddrCheck.valid) {
    return NextResponse.json({ error: fullAddrCheck.error, missing: fullAddrCheck.missing }, { status: 400 });
  }

  const check = await validateAddressMatchesCountry(country, { city, province, district });
  if (!check.valid) {
    return NextResponse.json({ error: check.error }, { status: 400 });
  }

  const list = Array.isArray(user.savedAddresses) ? [...user.savedAddresses] : [];
  const addr: SavedAddress = {
    id: `addr-${Date.now()}`,
    label,
    recipientName,
    phone,
    country,
    province,
    city,
    district,
    village,
    postalCode,
    streetAddress,
    addressDetail,
    isDefault: list.length === 0 || Boolean(body.isDefault),
  };

  if (addr.isDefault) {
    for (const item of list) item.isDefault = false;
  }
  list.unshift(addr);
  user.savedAddresses = list.slice(0, 10);
  await saveDatabase(db);

  return NextResponse.json({ address: addr, addresses: user.savedAddresses }, { status: 201 });
}

export async function PATCH(req: Request) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: 'Silakan masuk terlebih dahulu' }, { status: 401 });

  const body = (await req.json().catch(() => ({}))) as { id?: string; setDefault?: boolean };
  const id = String(body.id || '').trim();
  if (!id) return NextResponse.json({ error: 'ID alamat tidak valid' }, { status: 400 });

  const db = await getDatabase();
  const user = db.users.find((u) => u.id === userId);
  if (!user) return NextResponse.json({ error: 'Akun tidak ditemukan' }, { status: 404 });

  const list = user.savedAddresses || [];
  if (!list.some((a) => a.id === id)) {
    return NextResponse.json({ error: 'Alamat tidak ditemukan' }, { status: 404 });
  }
  if (body.setDefault) {
    for (const a of list) a.isDefault = a.id === id;
  }
  await saveDatabase(db);
  return NextResponse.json({ ok: true, addresses: list });
}

export async function DELETE(req: Request) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ error: 'Silakan masuk terlebih dahulu' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const id = (searchParams.get('id') || '').trim();
  if (!id) return NextResponse.json({ error: 'ID alamat tidak valid' }, { status: 400 });

  const db = await getDatabase();
  const user = db.users.find((u) => u.id === userId);
  if (!user) return NextResponse.json({ error: 'Akun tidak ditemukan' }, { status: 404 });

  user.savedAddresses = (user.savedAddresses || []).filter((a) => a.id !== id);
  await saveDatabase(db);
  return NextResponse.json({ ok: true, addresses: user.savedAddresses });
}
