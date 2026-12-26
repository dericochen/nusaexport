import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

interface OptionItem {
  id: string;
  name: string;
}

const g = globalThis as unknown as {
  __nusaLocCache?: Map<string, { data: OptionItem[]; ts: number }>;
};
const CACHE = (g.__nusaLocCache = g.__nusaLocCache || new Map());
const TTL_MS = 1000 * 60 * 60 * 24; // 24 hours

function getCached(key: string): OptionItem[] | null {
  const hit = CACHE.get(key);
  if (hit && Date.now() - hit.ts < TTL_MS) return hit.data;
  return null;
}

function setCached(key: string, data: OptionItem[]) {
  if (data.length > 0) CACHE.set(key, { data, ts: Date.now() });
}

const FALLBACK_COUNTRIES: OptionItem[] = [
  'Indonesia',
  'Germany',
  'Japan',
  'United States',
  'Singapore',
  'Netherlands',
  'United Kingdom',
  'Australia',
  'South Korea',
  'United Arab Emirates',
  'France',
  'Italy',
  'Malaysia',
  'Canada',
  'Saudi Arabia',
  'Switzerland',
  'Norway',
  'Sweden',
  'Spain',
  'Taiwan',
  'Thailand',
  'New Zealand',
  'Belgium',
  'Denmark',
  'Finland',
  'Austria',
  'Poland',
  'Brazil',
  'Vietnam',
  'Philippines',
  'India',
  'China',
  'Hong Kong',
  'Qatar',
  'Kuwait',
].map((name) => ({ id: name, name }));

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const type = (searchParams.get('type') || 'countries').toLowerCase();
  const country = (searchParams.get('country') || '').trim();
  const state = (searchParams.get('state') || '').trim();
  const stateId = (searchParams.get('stateId') || '').trim();
  const city = (searchParams.get('city') || '').trim();
  const cityId = (searchParams.get('cityId') || '').trim();
  const districtId = (searchParams.get('districtId') || '').trim();

  const isIndonesia = country.toLowerCase() === 'indonesia' || country.toLowerCase() === 'id';

  try {
    if (type === 'countries') {
      const key = 'countries';
      const cached = getCached(key);
      if (cached) return NextResponse.json({ items: cached, source: 'cache' });

      const res = await fetch('https://countriesnow.space/api/v0.1/countries/iso', {
        signal: AbortSignal.timeout(5000),
      });
      if (res.ok) {
        const json = (await res.json()) as { data?: Array<{ name?: string; Iso2?: string }> };
        const items = (json.data || [])
          .filter((c) => Boolean(c.name))
          .map((c) => ({ id: c.Iso2 || c.name!, name: c.name! }))
          .sort((a, b) => a.name.localeCompare(b.name));
        if (items.length > 10) {
          setCached(key, items);
          return NextResponse.json({ items, source: 'countriesnow' });
        }
      }
      return NextResponse.json({ items: FALLBACK_COUNTRIES, source: 'fallback' });
    }

    if (type === 'states') {
      if (!country) return NextResponse.json({ items: [] });
      const key = `states:${country.toLowerCase()}`;
      const cached = getCached(key);
      if (cached) return NextResponse.json({ items: cached, source: 'cache' });

      if (isIndonesia) {
        const res = await fetch('https://www.emsifa.com/api-wilayah-indonesia/api/provinces.json', {
          signal: AbortSignal.timeout(5000),
        });
        if (res.ok) {
          const rows = (await res.json()) as Array<{ id: string; name: string }>;
          const items = rows.map((r) => ({ id: String(r.id), name: r.name }));
          setCached(key, items);
          return NextResponse.json({ items, source: 'emsifa' });
        }
      }

      const res = await fetch('https://countriesnow.space/api/v0.1/countries/states', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ country }),
        signal: AbortSignal.timeout(5000),
      });
      if (res.ok) {
        const json = (await res.json()) as { data?: { states?: Array<{ name?: string }> } };
        const items = (json.data?.states || [])
          .filter((s) => Boolean(s.name))
          .map((s) => ({ id: s.name!, name: s.name! }));
        setCached(key, items);
        return NextResponse.json({ items, source: 'countriesnow' });
      }
      return NextResponse.json({ items: [] });
    }

    if (type === 'cities') {
      if (!country || (!state && !stateId)) return NextResponse.json({ items: [] });
      const key = `cities:${country.toLowerCase()}:${(stateId || state).toLowerCase()}`;
      const cached = getCached(key);
      if (cached) return NextResponse.json({ items: cached, source: 'cache' });

      if (isIndonesia && /^\d+$/.test(stateId)) {
        const res = await fetch(
          `https://www.emsifa.com/api-wilayah-indonesia/api/regencies/${encodeURIComponent(stateId)}.json`,
          { signal: AbortSignal.timeout(5000) }
        );
        if (res.ok) {
          const rows = (await res.json()) as Array<{ id: string; name: string }>;
          const items = rows.map((r) => ({ id: String(r.id), name: r.name }));
          setCached(key, items);
          return NextResponse.json({ items, source: 'emsifa' });
        }
      }

      const res = await fetch('https://countriesnow.space/api/v0.1/countries/state/cities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ country, state: state || stateId }),
        signal: AbortSignal.timeout(5000),
      });
      if (res.ok) {
        const json = (await res.json()) as { data?: string[] };
        const items = (json.data || []).map((name) => ({ id: name, name }));
        setCached(key, items);
        return NextResponse.json({ items, source: 'countriesnow' });
      }
      return NextResponse.json({ items: [] });
    }

    if (type === 'villages') {
      if (isIndonesia && /^\d+$/.test(districtId)) {
        const key = `villages:id:${districtId}`;
        const cached = getCached(key);
        if (cached) return NextResponse.json({ items: cached, source: 'cache' });
        const res = await fetch(
          `https://www.emsifa.com/api-wilayah-indonesia/api/villages/${encodeURIComponent(districtId)}.json`,
          { signal: AbortSignal.timeout(5000) }
        );
        if (res.ok) {
          const rows = (await res.json()) as Array<{ id: string; name: string }>;
          const items = rows.map((r) => ({ id: String(r.id), name: r.name }));
          setCached(key, items);
          return NextResponse.json({ items, source: 'emsifa' });
        }
      }
      return NextResponse.json({ items: [] });
    }

    if (type === 'districts') {
      if (!country) return NextResponse.json({ items: [] });
      if (isIndonesia && /^\d+$/.test(cityId)) {
        const key = `districts:id:${cityId}`;
        const cached = getCached(key);
        if (cached) return NextResponse.json({ items: cached, source: 'cache' });
        const res = await fetch(
          `https://www.emsifa.com/api-wilayah-indonesia/api/districts/${encodeURIComponent(cityId)}.json`,
          { signal: AbortSignal.timeout(5000) }
        );
        if (res.ok) {
          const rows = (await res.json()) as Array<{ id: string; name: string }>;
          const items = rows.map((r) => ({ id: String(r.id), name: r.name }));
          setCached(key, items);
          return NextResponse.json({ items, source: 'emsifa' });
        }
      }

      // International districts are optional free-text; return quick hints if Nominatim finds city subdivisions
      if (city) {
        const key = `districts:${country.toLowerCase()}:${city.toLowerCase()}`;
        const cached = getCached(key);
        if (cached) return NextResponse.json({ items: cached, source: 'cache' });
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=6&q=${encodeURIComponent(`${city}, ${state}, ${country}`)}`,
          {
            signal: AbortSignal.timeout(4000),
            headers: {
              'User-Agent': 'NusaExport/1.0 (https://nusaexport.vercel.app)',
              'Accept-Language': 'id,en',
            },
          }
        );
        if (res.ok) {
          const rows = (await res.json()) as Array<{
            address?: { suburb?: string; city_district?: string; borough?: string; quarter?: string };
          }>;
          const seen = new Set<string>();
          const items: OptionItem[] = [];
          for (const r of rows) {
            const label =
              r.address?.city_district ||
              r.address?.borough ||
              r.address?.suburb ||
              r.address?.quarter;
            if (label && !seen.has(label.toLowerCase())) {
              seen.add(label.toLowerCase());
              items.push({ id: label, name: label });
            }
          }
          setCached(key, items);
          return NextResponse.json({ items, source: 'nominatim' });
        }
      }
      return NextResponse.json({ items: [] });
    }

    return NextResponse.json({ error: 'Invalid location query type' }, { status: 400 });
  } catch {
    return NextResponse.json({ items: type === 'countries' ? FALLBACK_COUNTRIES : [], source: 'error' });
  }
}
