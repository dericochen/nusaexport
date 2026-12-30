import { haversineDistanceKm, resolveCountryName } from './shipping.ts';

export interface ReverseGeocodeInfo {
  lat: number;
  lng: number;
  displayName: string;
  country?: string;
  countryCode?: string;
  state?: string;
  city?: string;
  county?: string;
  district?: string;
  postcode?: string;
}

export interface ExpectedAddressTarget {
  country: string;
  province?: string;
  city: string;
  district?: string;
  expectedCenter?: { lat: number; lng: number } | null;
}

const COUNTRY_ISO_MAP: Record<string, string> = {
  indonesia: 'id',
  id: 'id',
  germany: 'de',
  deutschland: 'de',
  de: 'de',
  japan: 'jp',
  jp: 'jp',
  'united states': 'us',
  'united states of america': 'us',
  usa: 'us',
  us: 'us',
  singapore: 'sg',
  singapura: 'sg',
  sg: 'sg',
  australia: 'au',
  au: 'au',
  netherlands: 'nl',
  nederland: 'nl',
  belanda: 'nl',
  nl: 'nl',
  'united kingdom': 'gb',
  uk: 'gb',
  gb: 'gb',
  france: 'fr',
  prancis: 'fr',
  fr: 'fr',
  italy: 'it',
  italia: 'it',
  it: 'it',
  malaysia: 'my',
  my: 'my',
  'south korea': 'kr',
  korea: 'kr',
  kr: 'kr',
  'united arab emirates': 'ae',
  uae: 'ae',
  ae: 'ae',
  'saudi arabia': 'sa',
  sa: 'sa',
  canada: 'ca',
  ca: 'ca',
};

function cleanAdminText(raw: string | undefined): string {
  return String(raw || '')
    .toLowerCase()
    .replace(/\b(kabupaten|kab\.?|kota|kota adm\.?|provinsi|prov\.?|daerah khusus ibukota|dki|daerah istimewa|di|regency|municipality|city of|special region of|prefecture|state of|kecamatan|kec\.?)\b/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function getIsoCode(countryRaw: string | undefined): string | null {
  const norm = resolveCountryName(countryRaw || '').toLowerCase();
  return COUNTRY_ISO_MAP[norm] || COUNTRY_ISO_MAP[String(countryRaw || '').trim().toLowerCase()] || null;
}

/**
 * Verifies that a user-selected OpenStreetMap pin genuinely matches the selected address
 * (same country AND matching city/regency/province OR within 55 km of the geocoded city center).
 */
export function verifyMapPinMatchesAddress(
  pin: ReverseGeocodeInfo,
  expected: ExpectedAddressTarget,
  lang: 'id' | 'en' = 'id'
): { valid: boolean; reason?: string; distanceKm?: number } {
  const en = lang === 'en';

  const expIso = getIsoCode(expected.country);
  const pinIso = pin.countryCode?.trim().toLowerCase() || getIsoCode(pin.country);

  const expCountryNorm = resolveCountryName(expected.country).toLowerCase();
  const pinCountryNorm = resolveCountryName(pin.country || '').toLowerCase();

  const countryMatches =
    (expIso && pinIso && expIso === pinIso) ||
    (expCountryNorm && pinCountryNorm && (pinCountryNorm.includes(expCountryNorm) || expCountryNorm.includes(pinCountryNorm)));

  if (!countryMatches) {
    const pinPlace = pin.country || pin.displayName || 'lokasi lain';
    return {
      valid: false,
      reason: en
        ? `Map pin is in ${pinPlace}, which does not match your selected country (${expected.country}). Move the pin or click "Snap Pin to Address".`
        : `Titik peta berada di ${pinPlace}, tidak sesuai dengan negara yang dipilih (${expected.country}). Geser pin atau klik "Sesuaikan Pin ke Alamat".`,
    };
  }

  // Build normalized haystack from reverse-geocoded OSM address fields
  const pinHaystack = cleanAdminText(
    [pin.city, pin.county, pin.district, pin.state, pin.displayName].filter(Boolean).join(' ')
  );
  const expCity = cleanAdminText(expected.city);
  const expProv = cleanAdminText(expected.province);
  const expCityTokens = expCity.split(' ').filter((w) => w.length >= 3);

  const cityTokenMatch =
    expCity.length >= 2 &&
    (pinHaystack.includes(expCity) ||
      (expCityTokens.length > 0 && expCityTokens.every((t) => pinHaystack.includes(t))));

  if (cityTokenMatch) {
    return { valid: true };
  }

  // Allow nearby suburban pins within 55 km of the geocoded city center (e.g., Kab. Bandung / Cimahi / Sleman)
  if (expected.expectedCenter) {
    const dist = Math.round(
      haversineDistanceKm(pin.lat, pin.lng, expected.expectedCenter.lat, expected.expectedCenter.lng)
    );
    if (dist <= 55) {
      return { valid: true, distanceKm: dist };
    }
    const pinArea = [pin.city || pin.county || pin.district, pin.state].filter(Boolean).join(', ') || pin.displayName;
    return {
      valid: false,
      distanceKm: dist,
      reason: en
        ? `Map pin is ~${dist} km away (${pinArea}), which does not match ${expected.city}. Please place the pin inside ${expected.city}.`
        : `Titik peta melenceng ~${dist} km (${pinArea}), tidak sesuai dengan ${expected.city}. Geser pin ke wilayah ${expected.city} atau klik "Sesuaikan Pin ke Alamat".`,
    };
  }

  // If no expectedCenter provided, require at least city or province match
  if (expProv.length >= 3 && pinHaystack.includes(expProv)) {
    return { valid: true };
  }

  const pinArea = [pin.city || pin.county, pin.state].filter(Boolean).join(', ') || pin.displayName;
  return {
    valid: false,
    reason: en
      ? `Map pin is at "${pinArea}", which does not match ${expected.city}${expected.province ? `, ${expected.province}` : ''}.`
      : `Titik peta berada di "${pinArea}", tidak sesuai dengan alamat ${expected.city}${expected.province ? `, ${expected.province}` : ''}.`,
  };
}
