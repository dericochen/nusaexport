import type { ReverseGeocodeInfo } from './map-match.ts';

const g = globalThis as unknown as {
  __nusaGeoCache?: Map<string, { data: unknown; ts: number }>;
};
const CACHE = (g.__nusaGeoCache = g.__nusaGeoCache || new Map());
const TTL_MS = 1000 * 60 * 60 * 6; // 6 hours

function getCached<T>(key: string): T | null {
  const hit = CACHE.get(key);
  if (hit && Date.now() - hit.ts < TTL_MS) return hit.data as T;
  return null;
}

function setCached(key: string, data: unknown) {
  CACHE.set(key, { data, ts: Date.now() });
  if (CACHE.size > 1000) {
    const firstKey = CACHE.keys().next().value;
    if (firstKey) CACHE.delete(firstKey);
  }
}

export async function nominatimSearch(q: string): Promise<ReverseGeocodeInfo | null> {
  const cacheKey = `fwd:${q.toLowerCase()}`;
  const cached = getCached<ReverseGeocodeInfo>(cacheKey);
  if (cached) return cached;

  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=1&q=${encodeURIComponent(q)}`,
      {
        signal: AbortSignal.timeout(5000),
        headers: {
          'User-Agent': 'NusaExport/1.0 (https://nusaexport.vercel.app)',
          'Accept-Language': 'id,en',
        },
      }
    );
    if (!res.ok) return null;
    const rows = (await res.json()) as Array<{
      lat: string;
      lon: string;
      display_name: string;
      address?: Record<string, string>;
    }>;
    if (!rows[0]) return null;
    const r = rows[0];
    const a = r.address || {};
    const out: ReverseGeocodeInfo = {
      lat: Number(r.lat),
      lng: Number(r.lon),
      displayName: r.display_name || q,
      country: a.country,
      countryCode: a.country_code,
      state: a.state || a.region || a.province,
      city: a.city || a.town || a.municipality || a.city_district,
      county: a.county || a.regency,
      district: a.suburb || a.city_district || a.village || a.borough,
      postcode: a.postcode,
    };
    if (Number.isFinite(out.lat) && Number.isFinite(out.lng)) {
      setCached(cacheKey, out);
      return out;
    }
  } catch {
    // Non-fatal timeout
  }
  return null;
}

export async function nominatimReverse(lat: number, lng: number): Promise<ReverseGeocodeInfo | null> {
  const roundedKey = `rev:${lat.toFixed(4)},${lng.toFixed(4)}`;
  const cached = getCached<ReverseGeocodeInfo>(roundedKey);
  if (cached) return cached;

  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&addressdetails=1&zoom=16&lat=${lat}&lon=${lng}`,
      {
        signal: AbortSignal.timeout(5000),
        headers: {
          'User-Agent': 'NusaExport/1.0 (https://nusaexport.vercel.app)',
          'Accept-Language': 'id,en',
        },
      }
    );
    if (!res.ok) return null;
    const r = (await res.json()) as {
      lat?: string;
      lon?: string;
      display_name?: string;
      address?: Record<string, string>;
      error?: string;
    };
    if (r.error || !r.display_name) return null;
    const a = r.address || {};
    const out: ReverseGeocodeInfo = {
      lat,
      lng,
      displayName: r.display_name,
      country: a.country,
      countryCode: a.country_code,
      state: a.state || a.region || a.province,
      city: a.city || a.town || a.municipality || a.county,
      county: a.county || a.regency,
      district: a.suburb || a.city_district || a.village || a.borough || a.quarter,
      postcode: a.postcode,
    };
    setCached(roundedKey, out);
    return out;
  } catch {
    return null;
  }
}
