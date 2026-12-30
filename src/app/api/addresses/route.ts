import { NextResponse } from 'next/server';
import { getActiveSessionUser } from '@/lib/auth';
import { verifyMapPinMatchesAddress } from '@/lib/map-match';
import { validateAddressMatchesCountry } from '@/lib/shipping';
import { upsertUserRow } from '@/lib/store';
import { validateFullShippingAddress } from '@/lib/validation';
import { nominatimReverse, nominatimSearch } from '@/lib/osm-geocode';
import type { SavedAddress, UserAccount } from '@/lib/types';

function syncDefaultAddressToUserProfile(user: UserAccount) {
  const list = user.savedAddresses || [];
  if (list.length === 0) return;
  let def = list.find((a) => a.isDefault);
  if (!def) {
    list[0].isDefault = true;
    def = list[0];
  }
  // Auto-sync Buyer default address to profile region & full address so Dashboard, AI Assistant & Cart stay aligned
  if (user.role === 'buyer' || user.role === 'exporter') {
    user.region = `${def.city}, ${def.country}`;
    user.businessAddress = [
      def.streetAddress,
      def.addressDetail,
      def.village,
      def.district,
      def.city,
      def.province,
      def.country,
      def.postalCode,
    ]
      .filter(Boolean)
      .join(', ');
    if (def.phone && !user.phone) user.phone = def.phone;
  }
}

export async function GET() {
  const auth = await getActiveSessionUser();
  if (auth.status !== 'OK') return NextResponse.json({ error: auth.error }, { status: auth.httpStatus });
  return NextResponse.json({ addresses: auth.user.savedAddresses || [] });
}

export async function POST(req: Request) {
  const auth = await getActiveSessionUser();
  if (auth.status !== 'OK') return NextResponse.json({ error: auth.error }, { status: auth.httpStatus });
  const user = auth.user;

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
  let latitude = typeof body.latitude === 'number' && Number.isFinite(body.latitude) ? body.latitude : undefined;
  let longitude = typeof body.longitude === 'number' && Number.isFinite(body.longitude) ? body.longitude : undefined;
  let mapLabel = typeof body.mapLabel === 'string' ? body.mapLabel.trim().slice(0, 220) : undefined;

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

  // Verify OpenStreetMap pin matches the selected country & city (auto-geocode if coordinates omitted by legacy callers)
  if (latitude !== undefined && longitude !== undefined) {
    const rev = await nominatimReverse(latitude, longitude);
    if (rev) {
      const center = await nominatimSearch([city, province, country].filter(Boolean).join(', '));
      const pinCheck = verifyMapPinMatchesAddress(
        rev,
        {
          country,
          province,
          city,
          district,
          expectedCenter: center ? { lat: center.lat, lng: center.lng } : null,
        },
        user.preferredLang === 'en' ? 'en' : 'id'
      );
      if (!pinCheck.valid) {
        return NextResponse.json({ error: pinCheck.reason || 'Titik peta OpenStreetMap tidak sesuai dengan alamat yang dipilih.' }, { status: 400 });
      }
      if (!mapLabel) mapLabel = rev.displayName.slice(0, 220);
    }
  } else {
    const geo =
      (await nominatimSearch([streetAddress, district, city, province, postalCode, country].filter(Boolean).join(', '))) ||
      (await nominatimSearch([city, province, country].filter(Boolean).join(', ')));
    if (geo) {
      latitude = geo.lat;
      longitude = geo.lng;
      mapLabel = geo.displayName.slice(0, 220);
    }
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
    latitude,
    longitude,
    mapLabel,
    isDefault: list.length === 0 || Boolean(body.isDefault),
  };

  if (addr.isDefault) {
    for (const item of list) item.isDefault = false;
  }
  list.unshift(addr);
  user.savedAddresses = list.slice(0, 10);
  syncDefaultAddressToUserProfile(user);
  await upsertUserRow(user);

  return NextResponse.json({ address: addr, addresses: user.savedAddresses }, { status: 201 });
}

export async function PATCH(req: Request) {
  const auth = await getActiveSessionUser();
  if (auth.status !== 'OK') return NextResponse.json({ error: auth.error }, { status: auth.httpStatus });
  const user = auth.user;

  const body = (await req.json().catch(() => ({}))) as { id?: string; setDefault?: boolean };
  const id = String(body.id || '').trim();
  if (!id) return NextResponse.json({ error: 'ID alamat tidak valid' }, { status: 400 });

  const list = user.savedAddresses || [];
  if (!list.some((a) => a.id === id)) {
    return NextResponse.json({ error: 'Alamat tidak ditemukan' }, { status: 404 });
  }
  if (body.setDefault) {
    for (const a of list) a.isDefault = a.id === id;
  }
  syncDefaultAddressToUserProfile(user);
  await upsertUserRow(user);
  return NextResponse.json({ ok: true, addresses: list });
}

export async function DELETE(req: Request) {
  const auth = await getActiveSessionUser();
  if (auth.status !== 'OK') return NextResponse.json({ error: auth.error }, { status: auth.httpStatus });
  const user = auth.user;

  const { searchParams } = new URL(req.url);
  const id = (searchParams.get('id') || '').trim();
  if (!id) return NextResponse.json({ error: 'ID alamat tidak valid' }, { status: 400 });

  user.savedAddresses = (user.savedAddresses || []).filter((a) => a.id !== id);
  syncDefaultAddressToUserProfile(user);
  await upsertUserRow(user);
  return NextResponse.json({ ok: true, addresses: user.savedAddresses });
}
