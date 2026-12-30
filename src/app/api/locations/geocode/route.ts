import { NextResponse } from 'next/server';
import { verifyMapPinMatchesAddress } from '@/lib/map-match';
import { nominatimReverse, nominatimSearch } from '@/lib/osm-geocode';
import { checkRateLimit, getClientIp } from '@/lib/validation';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const rl = checkRateLimit('osm_geocode', getClientIp(req), 40, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Terlalu banyak permintaan peta. Tunggu sebentar.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
    );
  }

  const { searchParams } = new URL(req.url);
  const mode = (searchParams.get('mode') || 'search').toLowerCase();
  const lang = searchParams.get('lang') === 'en' ? 'en' : 'id';

  if (mode === 'reverse') {
    const lat = Number(searchParams.get('lat'));
    const lng = Number(searchParams.get('lng'));
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
      return NextResponse.json({ error: 'Koordinat peta tidak valid.' }, { status: 400 });
    }
    const expectedCountry = (searchParams.get('country') || '').trim();
    const expectedProvince = (searchParams.get('province') || '').trim();
    const expectedCity = (searchParams.get('city') || '').trim();

    const pin = await nominatimReverse(lat, lng);
    if (!pin) {
      return NextResponse.json(
        {
          lat,
          lng,
          displayName: `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
          match: {
            valid: false,
            reason:
              lang === 'en'
                ? 'Could not detect a valid land address at this map pin. Please place the pin on a street or city.'
                : 'Tidak dapat membaca alamat di titik peta ini (mungkin di laut/area kosong). Geser pin ke area jalan atau kota.',
          },
        },
        { status: 200 }
      );
    }

    let match: { valid: boolean; reason?: string; distanceKm?: number } = { valid: true };
    if (expectedCountry && expectedCity) {
      const center = await nominatimSearch([expectedCity, expectedProvince, expectedCountry].filter(Boolean).join(', '));
      match = verifyMapPinMatchesAddress(
        pin,
        {
          country: expectedCountry,
          province: expectedProvince,
          city: expectedCity,
          expectedCenter: center ? { lat: center.lat, lng: center.lng } : null,
        },
        lang
      );
    }

    return NextResponse.json({ ...pin, match });
  }

  const country = (searchParams.get('country') || '').trim();
  const province = (searchParams.get('province') || '').trim();
  const city = (searchParams.get('city') || '').trim();
  const district = (searchParams.get('district') || '').trim();
  const village = (searchParams.get('village') || '').trim();
  const postalCode = (searchParams.get('postalCode') || '').trim();
  const street = (searchParams.get('street') || '').trim();

  const queries: Array<{ q: string; zoom: number }> = [];
  const full = [street, village, district, city, province, postalCode, country].filter(Boolean).join(', ');
  const mid = [village, district, city, province, country].filter(Boolean).join(', ');
  const cityQ = [city, province, country].filter(Boolean).join(', ');
  const provQ = [province, country].filter(Boolean).join(', ');

  if (street && city) queries.push({ q: full, zoom: 16 });
  if (district && city && mid !== full) queries.push({ q: mid, zoom: 14 });
  if (city) queries.push({ q: cityQ, zoom: 12 });
  if (province && provQ !== cityQ) queries.push({ q: provQ, zoom: 9 });
  if (country) queries.push({ q: country, zoom: 5 });

  for (const item of queries) {
    const found = await nominatimSearch(item.q);
    if (found) {
      return NextResponse.json({ ...found, zoom: item.zoom });
    }
  }

  return NextResponse.json(
    {
      error:
        lang === 'en'
          ? 'Location not found on OpenStreetMap. Check your city/country spelling.'
          : 'Lokasi tidak ditemukan di OpenStreetMap. Periksa kembali penulisan kota/negara.',
    },
    { status: 404 }
  );
}
