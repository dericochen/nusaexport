import type {
  AppLanguage,
  DestinationCountry,
  Incoterms,
  LogisticsQuote,
  PortRouteOption,
  RouteLeg,
  ShippingAddress,
  ShippingPriority,
} from './types';

export const AUTHORITATIVE_TARIFFS: Record<
  string,
  { importDutyPct: number; vatPct: number; tariffScheme: string; hsCode: string }
> = {
  DE: { importDutyPct: 0, vatPct: 7, tariffScheme: 'EU MFN 0% Green Coffee + 7% Reduced Import VAT (UStG Anlage 2)', hsCode: '0901.11.20' },
  NL: { importDutyPct: 0, vatPct: 9, tariffScheme: 'EU MFN 0% Green Coffee + 9% Reduced Import VAT (NL)', hsCode: '0901.11.00' },
  FR: { importDutyPct: 0, vatPct: 5.5, tariffScheme: 'EU MFN 0% Green Coffee + 5.5% Reduced VAT (FR)', hsCode: '0901.11.00' },
  IT: { importDutyPct: 0, vatPct: 22, tariffScheme: 'EU MFN 0% Green Coffee + 22% Standard Import VAT (IT)', hsCode: '0901.11.00' },
  GB: { importDutyPct: 0, vatPct: 0, tariffScheme: 'UK Global Tariff 0% Duty + 0% Zero-Rated Food VAT', hsCode: '0901.11.00' },
  JP: { importDutyPct: 0, vatPct: 8, tariffScheme: 'IJEPA Preferential 0% Duty + 8% Reduced Consumption Tax', hsCode: '0901.11.10' },
  KR: { importDutyPct: 2, vatPct: 10, tariffScheme: 'AKFTA Preferential Duty + 10% VAT (KR)', hsCode: '0901.11.10' },
  US: { importDutyPct: 0, vatPct: 0, tariffScheme: 'US HTS 0901.11.00 Duty-Free (0%)', hsCode: '0901.11.00' },
  SG: { importDutyPct: 0, vatPct: 9, tariffScheme: 'ASEAN ATIGA 0% Duty + 9% GST', hsCode: '0901.11.10' },
  MY: { importDutyPct: 0, vatPct: 0, tariffScheme: 'ASEAN ATIGA 0% Duty (Green Coffee Exempt)', hsCode: '0901.11.10' },
  AU: { importDutyPct: 0, vatPct: 10, tariffScheme: 'IA-CEPA 0% Duty + 10% GST', hsCode: '0901.11.00' },
  AE: { importDutyPct: 5, vatPct: 5, tariffScheme: 'GCC 5% Customs Duty + 5% VAT', hsCode: '0901.11.00' },
  SA: { importDutyPct: 5, vatPct: 15, tariffScheme: 'GCC 5% Customs Duty + 15% VAT', hsCode: '0901.11.00' },
  ID: { importDutyPct: 0, vatPct: 11, tariffScheme: 'Domestik Indonesia 0% Bea Masuk + 11% PPN', hsCode: '0901.11.10' },
};

export interface GeoCoords {
  lat: number;
  lng: number;
  displayName: string;
}

export interface KnownHub {
  id: string;
  portName: string;
  portType: 'SEAPORT' | 'AIRPORT' | 'LAND_HUB';
  lat: number;
  lng: number;
  defaultCarrierSea: string;
  defaultCarrierAir: string;
}

export const ORIGIN_PORT_COORDS: Record<string, GeoCoords> = {
  'Port of Belawan, Medan': { lat: 3.7905, lng: 98.6939, displayName: 'Pelabuhan Belawan, Medan' },
  'Port of Panjang, Lampung': { lat: -5.4744, lng: 105.3175, displayName: 'Pelabuhan Panjang, Lampung' },
  'Port of Makassar, Sulawesi': { lat: -5.1258, lng: 119.4063, displayName: 'Pelabuhan Makassar, Sulawesi' },
  'Port of Benoa, Bali': { lat: -8.7448, lng: 115.2096, displayName: 'Pelabuhan Benoa, Bali' },
  'Tanjung Priok Consolidation Hub, Jakarta': {
    lat: -6.1045,
    lng: 106.8805,
    displayName: 'Pelabuhan Tanjung Priok, Jakarta',
  },
};

export const COUNTRY_NAME_BY_CODE: Record<string, string> = {
  DE: 'Germany',
  JP: 'Japan',
  US: 'United States',
  SG: 'Singapore',
  AU: 'Australia',
  AE: 'United Arab Emirates',
  ID: 'Indonesia',
  NL: 'Netherlands',
  GB: 'United Kingdom',
  FR: 'France',
  IT: 'Italy',
  KR: 'South Korea',
  MY: 'Malaysia',
  CA: 'Canada',
  SA: 'Saudi Arabia',
};

const KNOWN_HUBS_BY_COUNTRY: Record<string, KnownHub[]> = {
  germany: [
    { id: 'de-ham', portName: 'Port of Hamburg', portType: 'SEAPORT', lat: 53.5461, lng: 9.9661, defaultCarrierSea: 'Hapag-Lloyd / Maersk LCL', defaultCarrierAir: 'Lufthansa Cargo' },
    { id: 'de-brv', portName: 'Port of Bremerhaven', portType: 'SEAPORT', lat: 53.5625, lng: 8.5567, defaultCarrierSea: 'MSC / ONE Container', defaultCarrierAir: 'Lufthansa Cargo' },
    { id: 'de-fra', portName: 'Frankfurt Airport (FRA)', portType: 'AIRPORT', lat: 50.0379, lng: 8.5622, defaultCarrierSea: 'Hapag-Lloyd', defaultCarrierAir: 'DHL Express / Lufthansa Cargo' },
  ],
  netherlands: [
    { id: 'nl-rtm', portName: 'Port of Rotterdam (Maasvlakte)', portType: 'SEAPORT', lat: 51.9503, lng: 4.0001, defaultCarrierSea: 'Maersk / Hapag-Lloyd LCL', defaultCarrierAir: 'KLM Cargo' },
    { id: 'nl-ams', portName: 'Port of Amsterdam', portType: 'SEAPORT', lat: 52.4046, lng: 4.8271, defaultCarrierSea: 'MSC / CMA CGM LCL', defaultCarrierAir: 'KLM Cargo' },
    { id: 'nl-sch', portName: 'Amsterdam Schiphol (AMS)', portType: 'AIRPORT', lat: 52.3105, lng: 4.7683, defaultCarrierSea: 'Maersk', defaultCarrierAir: 'KLM / DHL Express Air' },
  ],
  japan: [
    { id: 'jp-kob', portName: 'Port of Kobe', portType: 'SEAPORT', lat: 34.6789, lng: 135.2073, defaultCarrierSea: 'ONE / NYK Line LCL', defaultCarrierAir: 'ANA Cargo' },
    { id: 'jp-yok', portName: 'Port of Yokohama', portType: 'SEAPORT', lat: 35.4437, lng: 139.6562, defaultCarrierSea: 'ONE / K Line LCL', defaultCarrierAir: 'JAL Cargo' },
    { id: 'jp-nrt', portName: 'Narita International Airport (NRT)', portType: 'AIRPORT', lat: 35.772, lng: 140.3929, defaultCarrierSea: 'ONE', defaultCarrierAir: 'Garuda Cargo / DHL Express' },
  ],
  'united states': [
    { id: 'us-sea', portName: 'Port of Seattle', portType: 'SEAPORT', lat: 47.5806, lng: -122.3526, defaultCarrierSea: 'Maersk / ONE Trans-Pacific', defaultCarrierAir: 'FedEx Freight' },
    { id: 'us-oak', portName: 'Port of Oakland', portType: 'SEAPORT', lat: 37.7955, lng: -122.2791, defaultCarrierSea: 'MSC / Evergreen LCL', defaultCarrierAir: 'UPS Air Cargo' },
    { id: 'us-ewr', portName: 'Port of New York / Newark', portType: 'SEAPORT', lat: 40.6681, lng: -74.1494, defaultCarrierSea: 'Hapag-Lloyd / CMA CGM', defaultCarrierAir: 'DHL / FedEx Air' },
  ],
  'united kingdom': [
    { id: 'gb-lgy', portName: 'London Gateway Port', portType: 'SEAPORT', lat: 51.5037, lng: 0.4535, defaultCarrierSea: 'Maersk / MSC LCL', defaultCarrierAir: 'British Airways Cargo' },
    { id: 'gb-fxt', portName: 'Port of Felixstowe', portType: 'SEAPORT', lat: 51.9547, lng: 1.3121, defaultCarrierSea: 'Hapag-Lloyd / ONE', defaultCarrierAir: 'DHL Air UK' },
    { id: 'gb-lhr', portName: 'London Heathrow Airport (LHR)', portType: 'AIRPORT', lat: 51.47, lng: -0.4543, defaultCarrierSea: 'Maersk', defaultCarrierAir: 'DHL Express / BA World Cargo' },
  ],
  singapore: [
    { id: 'sg-psa', portName: 'PSA Port of Singapore', portType: 'SEAPORT', lat: 1.2644, lng: 103.822, defaultCarrierSea: 'Samudera / PIL LCL', defaultCarrierAir: 'SIA Cargo' },
    { id: 'sg-sin', portName: 'Changi Airfreight Centre (SIN)', portType: 'AIRPORT', lat: 1.3644, lng: 103.9915, defaultCarrierSea: 'Samudera', defaultCarrierAir: 'DHL / Garuda Cargo' },
  ],
  australia: [
    { id: 'au-syd', portName: 'Port Botany, Sydney', portType: 'SEAPORT', lat: -33.972, lng: 151.2248, defaultCarrierSea: 'ANL / Maersk LCL', defaultCarrierAir: 'Qantas Freight' },
    { id: 'au-mel', portName: 'Port of Melbourne', portType: 'SEAPORT', lat: -37.8136, lng: 144.9182, defaultCarrierSea: 'MSC / Hapag-Lloyd LCL', defaultCarrierAir: 'Qantas Freight' },
    { id: 'au-syxa', portName: 'Sydney Airport (SYD)', portType: 'AIRPORT', lat: -33.9399, lng: 151.1753, defaultCarrierSea: 'ANL', defaultCarrierAir: 'DHL Express / Qantas' },
  ],
  'south korea': [
    { id: 'kr-pus', portName: 'Port of Busan', portType: 'SEAPORT', lat: 35.1028, lng: 129.0403, defaultCarrierSea: 'HMM / ONE LCL', defaultCarrierAir: 'Korean Air Cargo' },
    { id: 'kr-inc', portName: 'Port of Incheon', portType: 'SEAPORT', lat: 37.4563, lng: 126.6209, defaultCarrierSea: 'Sinokor / Pan Ocean', defaultCarrierAir: 'Korean Air Cargo' },
    { id: 'kr-icn', portName: 'Incheon Airport (ICN)', portType: 'AIRPORT', lat: 37.4602, lng: 126.4407, defaultCarrierSea: 'HMM', defaultCarrierAir: 'DHL / Korean Air Cargo' },
  ],
  'united arab emirates': [
    { id: 'ae-jea', portName: 'Jebel Ali Port, Dubai', portType: 'SEAPORT', lat: 25.0085, lng: 55.0605, defaultCarrierSea: 'Maersk / Hapag-Lloyd LCL', defaultCarrierAir: 'Emirates SkyCargo' },
    { id: 'ae-khl', portName: 'Khalifa Port, Abu Dhabi', portType: 'SEAPORT', lat: 24.8054, lng: 54.6448, defaultCarrierSea: 'MSC / CMA CGM', defaultCarrierAir: 'Etihad Cargo' },
    { id: 'ae-dxb', portName: 'Dubai Airport (DXB)', portType: 'AIRPORT', lat: 25.2532, lng: 55.3657, defaultCarrierSea: 'Maersk', defaultCarrierAir: 'Emirates SkyCargo / DHL' },
  ],
  indonesia: [
    { id: 'id-air-yes', portName: 'Garuda Cargo / JNE YES (Udara Ekspres)', portType: 'AIRPORT', lat: -6.1256, lng: 106.6559, defaultCarrierSea: 'JNE Trucking', defaultCarrierAir: 'Garuda Cargo + JNE YES' },
    { id: 'id-jne-jtr', portName: 'JNE Trucking (JTR Hemat)', portType: 'LAND_HUB', lat: -6.1754, lng: 106.8272, defaultCarrierSea: 'JNE Trucking / JTR Darat', defaultCarrierAir: 'JNE Reguler / YES' },
    { id: 'id-jnt-cargo', portName: 'J&T Cargo (Hemat Darat)', portType: 'LAND_HUB', lat: -6.2088, lng: 106.8456, defaultCarrierSea: 'J&T Cargo / J&T Hemat', defaultCarrierAir: 'J&T Express' },
    { id: 'id-ninja', portName: 'Ninja Xpress (Standard / Cargo)', portType: 'LAND_HUB', lat: -6.2297, lng: 106.8295, defaultCarrierSea: 'Ninja Xpress / Ninja Cargo', defaultCarrierAir: 'Ninja Xpress Next Day' },
    { id: 'id-pos', portName: 'Pos Indonesia (Kargo Ekonomi)', portType: 'LAND_HUB', lat: -6.1714, lng: 106.8351, defaultCarrierSea: 'Pos Kargo / Paket Jumbo', defaultCarrierAir: 'Pos Express' },
  ],
};

export function resolveCountryName(codeOrName: string): string {
  const trimmed = codeOrName.trim();
  const upper = trimmed.toUpperCase();
  return COUNTRY_NAME_BY_CODE[upper] || trimmed;
}

export function isDomesticIndonesia(country: string): boolean {
  const lower = country.trim().toLowerCase();
  return lower === 'id' || lower === 'indonesia';
}

export function haversineDistanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.max(5, Math.round(R * c));
}

export function pickOriginPort(regions: string[]): { portName: string; coords: GeoCoords } {
  const unique = new Set(regions.map((r) => r.toLowerCase()));
  let portName = 'Tanjung Priok Consolidation Hub, Jakarta';
  if (unique.size === 1) {
    const r = Array.from(unique)[0];
    if (r.includes('gayo') || r.includes('aceh') || r.includes('medan') || r.includes('sumatra utara')) {
      portName = 'Port of Belawan, Medan';
    } else if (r.includes('toraja') || r.includes('sulawesi') || r.includes('makassar')) {
      portName = 'Port of Makassar, Sulawesi';
    } else if (r.includes('lampung')) {
      portName = 'Port of Panjang, Lampung';
    } else if (r.includes('bali') || r.includes('kintamani')) {
      portName = 'Port of Benoa, Bali';
    }
  }
  return { portName, coords: ORIGIN_PORT_COORDS[portName] };
}

export function getCandidateHubs(
  country: string,
  originCoords: GeoCoords,
  destCoords: GeoCoords | null
): Array<KnownHub & { distanceKm?: number; lastMileKm?: number }> {
  const key = resolveCountryName(country).trim().toLowerCase();
  const list = KNOWN_HUBS_BY_COUNTRY[key] || [];
  const isDom = isDomesticIndonesia(country);
  return list.map((h) => ({
    ...h,
    distanceKm: isDom && destCoords
      ? haversineDistanceKm(originCoords.lat, originCoords.lng, destCoords.lat, destCoords.lng)
      : haversineDistanceKm(originCoords.lat, originCoords.lng, h.lat, h.lng),
    lastMileKm: isDom
      ? 5
      : destCoords
      ? haversineDistanceKm(h.lat, h.lng, destCoords.lat, destCoords.lng)
      : undefined,
  }));
}

const geoCache = new Map<string, { value: GeoCoords | null; ts: number }>();
const GEO_TTL_MS = 1000 * 60 * 60 * 6;

export const COUNTRY_CODE_BY_NAME: Record<string, string> = {
  indonesia: 'id',
  germany: 'de',
  jerman: 'de',
  japan: 'jp',
  jepang: 'jp',
  'united states': 'us',
  usa: 'us',
  'amerika serikat': 'us',
  singapore: 'sg',
  singapura: 'sg',
  australia: 'au',
  'united arab emirates': 'ae',
  uae: 'ae',
  netherlands: 'nl',
  belanda: 'nl',
  'united kingdom': 'gb',
  uk: 'gb',
  inggris: 'gb',
  france: 'fr',
  prancis: 'fr',
  italy: 'it',
  italia: 'it',
  'south korea': 'kr',
  korea: 'kr',
  malaysia: 'my',
  canada: 'ca',
  'saudi arabia': 'sa',
  switzerland: 'ch',
  norway: 'no',
  sweden: 'se',
  spain: 'es',
  taiwan: 'tw',
  thailand: 'th',
  'new zealand': 'nz',
};

export function resolveCountryIso2(country: string): string | null {
  const lower = country.trim().toLowerCase();
  if (/^[a-z]{2}$/.test(lower)) return lower;
  return COUNTRY_CODE_BY_NAME[lower] || null;
}

/**
 * Cross-checks the entered city against the selected country using OpenStreetMap Nominatim.
 * Catches real mistakes like "City: Medan, Country: Germany".
 */
export async function validateAddressMatchesCountry(
  country: string,
  addr?: Partial<ShippingAddress>
): Promise<{ valid: boolean; error?: string; matchedDisplayName?: string }> {
  const cityRaw = (addr?.city || '').trim();
  // Strip Indonesian prefixes like "KOTA MEDAN" / "KABUPATEN BANDUNG" for cleaner lookup
  const city = cityRaw.replace(/^(kota|kabupaten|kab\.?)\s+/i, '').trim();
  if (!city || city.length < 2) return { valid: true };

  const expectedIso = resolveCountryIso2(country);
  const countryLabel = resolveCountryName(country);
  const province = (addr?.province || '').trim();

  try {
    // 1. Check if the city exists inside the selected country
    const withinQuery = [city, province, countryLabel].filter(Boolean).join(', ');
    const withinRes = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=3&q=${encodeURIComponent(withinQuery)}`,
      {
        signal: AbortSignal.timeout(3500),
        headers: {
          'User-Agent': 'NusaExport/1.0 (https://nusaexport.vercel.app)',
          'Accept-Language': 'id,en',
        },
      }
    );
    if (withinRes.ok) {
      const withinRows = (await withinRes.json()) as Array<{
        type?: string;
        class?: string;
        display_name?: string;
        address?: { country_code?: string; country?: string; city?: string; town?: string; county?: string; state?: string };
      }>;
      const validInCountry = withinRows.find((r) => {
        const cc = r.address?.country_code?.toLowerCase();
        const matchesCountry = !expectedIso || cc === expectedIso;
        const placeName = (
          r.address?.city ||
          r.address?.town ||
          r.address?.county ||
          r.address?.state ||
          ''
        ).toLowerCase();
        const isActualPlace =
          r.class === 'boundary' ||
          r.class === 'place' ||
          placeName.includes(city.toLowerCase());
        return matchesCountry && isActualPlace;
      });
      if (validInCountry) {
        return { valid: true, matchedDisplayName: validInCountry.display_name };
      }
    }

    // 2. If not clearly a real city inside the selected country, check where the city actually lives
    const globalRes = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=2&q=${encodeURIComponent(city)}`,
      {
        signal: AbortSignal.timeout(3500),
        headers: {
          'User-Agent': 'NusaExport/1.0 (https://nusaexport.vercel.app)',
          'Accept-Language': 'id,en',
        },
      }
    );
    if (globalRes.ok) {
      const rows = (await globalRes.json()) as Array<{
        class?: string;
        display_name?: string;
        address?: { country_code?: string; country?: string };
      }>;
      const top = rows.find((r) => r.class === 'boundary' || r.class === 'place') || rows[0];
      const foundCc = top?.address?.country_code?.toLowerCase();
      if (foundCc && expectedIso && foundCc !== expectedIso) {
        const actualCountry = top?.address?.country || foundCc.toUpperCase();
        return {
          valid: false,
          error: `Alamat tidak cocok: kota "${cityRaw}" berada di ${actualCountry}, bukan di ${countryLabel}. Mohon sesuaikan negara atau pilih kota yang benar.`,
        };
      }
    }
  } catch {
    // Do not block checkout if external geocoder times out
  }
  return { valid: true };
}

export async function geocodeAddress(
  country: string,
  addr?: Partial<ShippingAddress>
): Promise<GeoCoords | null> {
  const countryName = resolveCountryName(country);
  const city = (addr?.city || '').replace(/^(kota|kabupaten|kab\.?)\s+/i, '').trim();
  const province = (addr?.province || '').trim();
  const district = (addr?.district || '').trim();
  const street = (addr?.streetAddress || '').trim();
  const postal = (addr?.postalCode || '').trim();

  const attempts = [
    [street, district, city, province, postal, countryName].filter(Boolean).join(', '),
    [district, city, province, postal, countryName].filter(Boolean).join(', '),
    [city, province, postal, countryName].filter(Boolean).join(', '),
    [city, province, countryName].filter(Boolean).join(', '),
    [city, countryName].filter(Boolean).join(', '),
    countryName,
  ].filter((q, idx, arr) => q.length >= 2 && arr.indexOf(q) === idx);

  for (const query of attempts) {
    const key = query.toLowerCase();
    const cached = geoCache.get(key);
    if (cached && Date.now() - cached.ts < GEO_TTL_MS) {
      if (cached.value) return cached.value;
      continue;
    }
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4000);
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query)}`;
      const res = await fetch(url, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'NusaExport/1.0 (https://nusaexport.vercel.app)',
          'Accept-Language': 'id,en',
        },
      });
      clearTimeout(timer);
      if (res.ok) {
        const rows = (await res.json()) as Array<{ lat?: string; lon?: string; display_name?: string }>;
        if (rows[0]?.lat && rows[0]?.lon) {
          const val: GeoCoords = {
            lat: Number(rows[0].lat),
            lng: Number(rows[0].lon),
            displayName: rows[0].display_name || query,
          };
          if (Number.isFinite(val.lat) && Number.isFinite(val.lng)) {
            geoCache.set(key, { value: val, ts: Date.now() });
            return val;
          }
        }
      }
      geoCache.set(key, { value: null, ts: Date.now() });
    } catch {
      // Fall through to broader query
    }
  }
  return null;
}

export interface GeminiShippingEstimate {
  destinationPort: string;
  selectedPortId: string;
  portOptions: PortRouteOption[];
  shippingMode: LogisticsQuote['shippingMode'];
  carrierLabel: string;
  etaDays: number;
  freightUsd: number;
  lastMileUsd: number;
  exportHandlingUsd: number;
  insuranceUsd: number;
  importDutyPct: number;
  vatPct: number;
  tariffScheme: string;
  hsCode: string;
  requiredDocs: string[];
  rationale: string;
  estimationSource: 'gemini-3.5-flash-lite-live-search' | 'gemini-3.5-flash-lite';
  sources: Array<{ title: string; url: string }>;
}

const quoteCache = new Map<string, { value: GeminiShippingEstimate; ts: number }>();
const QUOTE_TTL_MS = 1000 * 60 * 10;

function extractJsonObject(text: string): Record<string, unknown> | null {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : text.trim();
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return JSON.parse(candidate.slice(start, end + 1)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function buildRouteLegs(params: {
  originPort: string;
  destinationPort: string;
  buyerCity?: string;
  countryLabel: string;
  shippingMode: LogisticsQuote['shippingMode'];
  carrierLabel: string;
  etaDays: number;
  domestic: boolean;
  lang?: AppLanguage;
}): RouteLeg[] {
  const en = params.lang === 'en';
  const destAddr = params.buyerCity
    ? `${params.buyerCity}, ${params.countryLabel}`
    : params.countryLabel;
  const isAir = params.shippingMode === 'Air Freight';

  if (params.domestic) {
    if (isAir) {
      return [
        {
          leg: 1,
          mode: 'TRUCK',
          label: en ? 'Express Farm/Warehouse Pickup' : 'Penjemputan Ekspres Gudang Penjual',
          carrier: en ? 'Local Pickup Van' : 'Kurir Jemput Lokal',
          from: en ? 'Seller Warehouse' : 'Gudang Penjual',
          to: en ? `Origin Air Hub (${params.originPort})` : `Bandara Kargo Asal (${params.originPort})`,
          estDays: en ? '0.5 day' : '0,5 hari',
        },
        {
          leg: 2,
          mode: 'PLANE',
          label: en ? 'Domestic Air Cargo Flight' : 'Penerbangan Kargo Udara Domestik',
          carrier: params.carrierLabel,
          from: params.originPort,
          to: params.destinationPort,
          estDays: en ? '1 day' : '1 hari',
        },
        {
          leg: 3,
          mode: 'COURIER',
          label: en ? 'Express Door Delivery' : 'Antar Ekspres ke Alamat Pembeli',
          carrier: params.carrierLabel,
          from: params.destinationPort,
          to: destAddr,
          estDays: en ? '0.5 day' : '0,5 hari',
        },
      ];
    }
    const lineDays = Math.max(2, params.etaDays - 1);
    return [
      {
        leg: 1,
        mode: 'TRUCK',
        label: en ? 'Warehouse Pickup & Cargo Sorting' : 'Jemput Gudang & Sortir Kargo',
        carrier: params.carrierLabel,
        from: en ? 'Seller Warehouse' : 'Gudang Penjual',
        to: params.originPort,
        estDays: en ? '1 day' : '1 hari',
      },
      {
        leg: 2,
        mode: 'TRUCK',
        label: en ? 'Economy Inter-City / Inter-Island Trucking' : 'Truk Kargo Darat / Penyeberangan Ekonomi',
        carrier: params.carrierLabel,
        from: params.originPort,
        to: params.destinationPort,
        estDays: en ? `${lineDays} days` : `${lineDays} hari`,
      },
      {
        leg: 3,
        mode: 'COURIER',
        label: en ? 'Last-Mile Delivery to Street Address' : 'Kurir Lokal ke Alamat Lengkap',
        carrier: params.carrierLabel,
        from: params.destinationPort,
        to: destAddr,
        estDays: en ? '1 day' : '1 hari',
      },
    ];
  }

  if (isAir) {
    const airDays = Math.max(2, params.etaDays - 2);
    return [
      {
        leg: 1,
        mode: 'TRUCK',
        label: en ? 'Origin Pickup & Export Handling' : 'Truk Jemput & Penanganan Ekspor',
        carrier: en ? 'Licensed Export Trucker' : 'Truk Ekspor Terdaftar',
        from: en ? 'Producer Warehouse, Indonesia' : 'Gudang Penjual, Indonesia',
        to: en ? `Origin Air Hub (${params.originPort})` : `Bandara Ekspor (${params.originPort})`,
        estDays: en ? '1 day' : '1 hari',
      },
      {
        leg: 2,
        mode: 'PLANE',
        label: en ? 'International Air Freight' : 'Pesawat Kargo Udara Internasional',
        carrier: params.carrierLabel,
        from: params.originPort,
        to: params.destinationPort,
        estDays: en ? `${airDays} days` : `${airDays} hari`,
      },
      {
        leg: 3,
        mode: 'CUSTOMS',
        label: en ? 'Import Customs & Quarantine Clearance' : 'Bea Cukai & Karantina Negara Tujuan',
        carrier: en ? 'Destination Customs Broker' : 'PPJK / Customs Broker Tujuan',
        from: params.destinationPort,
        to: params.destinationPort,
        estDays: en ? '0.5–1 day' : '0,5–1 hari',
      },
      {
        leg: 4,
        mode: 'COURIER',
        label: en ? 'Express Last-Mile Courier' : 'Kurir Ekspres ke Alamat Tujuan',
        carrier: params.carrierLabel,
        from: params.destinationPort,
        to: destAddr,
        estDays: en ? '1 day' : '1 hari',
      },
    ];
  }

  const seaDays = Math.max(5, params.etaDays - 4);
  return [
    {
      leg: 1,
      mode: 'TRUCK',
      label: en ? 'Origin Trucking & Port Consolidation' : 'Truk Darat & Konsolidasi Pelabuhan Asal',
      carrier: en ? 'Indonesian Port Trucking' : 'Truk Kontainer Pelabuhan',
      from: en ? 'Producer Warehouse, Indonesia' : 'Gudang Penjual, Indonesia',
      to: params.originPort,
      estDays: en ? '1–2 days' : '1–2 hari',
    },
    {
      leg: 2,
      mode: 'SHIP',
      label:
        params.shippingMode === 'Sea FCL 20ft'
          ? en
            ? 'Ocean Freight (20ft FCL Container Vessel)'
            : 'Kapal Kontainer Laut (Sea FCL 20ft)'
          : en
          ? 'Ocean Freight Economy (Sea LCL Vessel)'
          : 'Kapal Laut Ekonomi (Sea LCL Pallet)',
      carrier: params.carrierLabel,
      from: params.originPort,
      to: params.destinationPort,
      estDays: en ? `${seaDays} days` : `${seaDays} hari`,
    },
    {
      leg: 3,
      mode: 'CUSTOMS',
      label: en ? 'Import Customs & Phytosanitary Clearance' : 'Bea Cukai Impor & Karantina Kopi',
      carrier: en ? 'Destination Customs Broker' : 'Customs Broker Tujuan',
      from: params.destinationPort,
      to: params.destinationPort,
      estDays: en ? '1–2 days' : '1–2 hari',
    },
    {
      leg: 4,
      mode: 'COURIER',
      label: en ? 'Inland Trucking to Buyer Address' : 'Truk Darat Last-Mile ke Alamat Pembeli',
      carrier: en ? 'Regional Inland Freight' : 'Ekspedisi Darat Lokal',
      from: params.destinationPort,
      to: destAddr,
      estDays: en ? '1–2 days' : '1–2 hari',
    },
  ];
}

export function buildFallbackPortOptions(params: {
  originPort?: string;
  country: string;
  city?: string;
  originCoords: GeoCoords;
  destCoords: GeoCoords | null;
  distanceKm: number | null;
  totalKg: number;
  subtotalUsd: number;
  incoterms: Incoterms;
  priority: ShippingPriority;
  allSample: boolean;
  domestic: boolean;
  importDutyPct: number;
  vatPct: number;
  lang?: AppLanguage;
}): PortRouteOption[] {
  const en = params.lang === 'en';
  const hubs = getCandidateHubs(params.country, params.originCoords, params.destCoords);
  const countryLabel = resolveCountryName(params.country);
  const originPortLabel = params.originPort || 'Port of Tanjung Priok, Jakarta';
  const fallbackHubs: Array<KnownHub & { distanceKm?: number; lastMileKm?: number }> =
    hubs.length > 0
      ? hubs
      : [
          {
            id: 'auto-sea',
            portName: params.city
              ? en
                ? `Main Seaport near ${params.city}, ${countryLabel}`
                : `Pelabuhan Utama dekat ${params.city}, ${countryLabel}`
              : en
              ? `Main Seaport ${countryLabel}`
              : `Pelabuhan Utama ${countryLabel}`,
            portType: 'SEAPORT',
            lat: params.destCoords?.lat ?? 0,
            lng: params.destCoords?.lng ?? 0,
            defaultCarrierSea: 'Maersk / Hapag-Lloyd LCL',
            defaultCarrierAir: 'DHL Express',
            distanceKm: params.distanceKm ?? 6500,
            lastMileKm: 80,
          },
          {
            id: 'auto-air',
            portName: params.city
              ? en
                ? `Cargo Airport near ${params.city}, ${countryLabel}`
                : `Bandara Kargo dekat ${params.city}, ${countryLabel}`
              : en
              ? `Main Airport ${countryLabel}`
              : `Bandara Utama ${countryLabel}`,
            portType: 'AIRPORT',
            lat: params.destCoords?.lat ?? 0,
            lng: params.destCoords?.lng ?? 0,
            defaultCarrierSea: 'Maersk',
            defaultCarrierAir: 'DHL Express / Garuda Cargo',
            distanceKm: params.distanceKm ?? 6500,
            lastMileKm: 35,
          },
        ];

  const options: PortRouteOption[] = fallbackHubs.map((h) => {
    const isAir = h.portType === 'AIRPORT' || params.allSample;
    const mode: LogisticsQuote['shippingMode'] = params.domestic
      ? h.portType === 'AIRPORT'
        ? 'Air Freight'
        : 'Domestic Cargo'
      : isAir
      ? 'Air Freight'
      : params.totalKg >= 12000
      ? 'Sea FCL 20ft'
      : 'Sea LCL';
    const dKm = Math.max(20, h.distanceKm ?? params.distanceKm ?? 5000);
    const lmKm = Math.max(10, h.lastMileKm ?? (h.portType === 'AIRPORT' ? 35 : 95));
    const perKg = params.domestic
      ? mode === 'Air Freight'
        ? 0.65 + (dKm / 1000) * 0.45
        : 0.05 + (dKm / 1000) * 0.14
      : mode === 'Air Freight'
      ? 1.55 + (dKm / 1000) * 0.36
      : 0.09 + (dKm / 1000) * 0.035;
    const freightUsd = params.incoterms === 'CIF' ? Number((params.totalKg * perKg).toFixed(2)) : 0;
    const lastMileUsd =
      params.incoterms === 'CIF'
        ? Number(((params.domestic ? 3 : 16) + (lmKm / 100) * (params.totalKg * 0.09 + 6)).toFixed(2))
        : 0;
    const exportHandlingUsd = params.allSample
      ? params.domestic
        ? 3
        : 18
      : params.domestic
      ? 5
      : Number((45 + Math.ceil(params.totalKg / 25) * 2.5).toFixed(2));
    const insuranceUsd =
      params.incoterms === 'CIF'
        ? Number(((params.subtotalUsd + freightUsd + lastMileUsd) * 0.0065).toFixed(2))
        : 0;
    const totalPayableUsd = Number(
      (params.subtotalUsd + freightUsd + lastMileUsd + exportHandlingUsd + insuranceUsd).toFixed(2)
    );
    const cifBase = params.subtotalUsd + freightUsd + lastMileUsd + insuranceUsd;
    const duty = (cifBase * params.importDutyPct) / 100;
    const vat = ((cifBase + duty) * params.vatPct) / 100;
    const estimatedLandedUsd = Number((totalPayableUsd + duty + vat).toFixed(2));
    const etaDays = params.domestic
      ? mode === 'Air Freight'
        ? 2
        : Math.max(3, Math.round(dKm / 450) + 1)
      : mode === 'Air Freight'
      ? Math.max(3, Math.round(dKm / 3400) + 2)
      : Math.max(6, Math.round(dKm / 380) + 5);
    const carrierLabel = mode === 'Air Freight' ? h.defaultCarrierAir : h.defaultCarrierSea;

    const displayPortName =
      en && h.id === 'id-air-yes'
        ? 'Garuda Cargo / JNE YES (Air Express)'
        : h.portName;
    return {
      id: h.id,
      portName: displayPortName,
      portType: h.portType,
      shippingMode: mode,
      carrierLabel,
      distanceKm: dKm,
      lastMileKm: lmKm,
      etaDays,
      freightUsd,
      lastMileUsd,
      exportHandlingUsd,
      insuranceUsd,
      totalPayableUsd,
      estimatedLandedUsd,
      recommended: false,
      reason:
        mode === 'Air Freight'
          ? en
            ? `Fastest air route (${etaDays} days) · ~${lmKm} km to final address.`
            : `Tercepat via udara (${etaDays} hari) · jarak ke alamat akhir ±${lmKm} km.`
          : en
          ? `Economy route via ${displayPortName} (${etaDays} days) · ~${lmKm} km to address.`
          : `Ekonomi lebih hemat via ${displayPortName} (${etaDays} hari) · jarak ke alamat ±${lmKm} km.`,
      routeLegs: buildRouteLegs({
        originPort: originPortLabel,
        destinationPort: displayPortName,
        buyerCity: params.city,
        countryLabel,
        shippingMode: mode,
        carrierLabel,
        etaDays,
        domestic: params.domestic,
        lang: params.lang,
      }),
    };
  });

  if (options.length > 0) {
    const bestIdx =
      params.priority === 'FASTEST'
        ? options.reduce((best, cur, i, arr) => (cur.etaDays < arr[best].etaDays ? i : best), 0)
        : options.reduce((best, cur, i, arr) => (cur.totalPayableUsd < arr[best].totalPayableUsd ? i : best), 0);
    options[bestIdx].recommended = true;
  }
  return options;
}

function sanitizePortOption(
  raw: Record<string, unknown>,
  idx: number,
  defaults: {
    incoterms: Incoterms;
    totalKg: number;
    subtotalUsd: number;
    domestic: boolean;
    distanceKm: number | null;
    importDutyPct: number;
    vatPct: number;
    suggestedMode: LogisticsQuote['shippingMode'];
  }
): PortRouteOption | null {
  const portName = String(raw.portName || '').trim();
  if (!portName) return null;

  const rawType = String(raw.portType || 'SEAPORT').toUpperCase();
  const portType: PortRouteOption['portType'] =
    rawType === 'AIRPORT' ? 'AIRPORT' : rawType === 'LAND_HUB' ? 'LAND_HUB' : 'SEAPORT';
  const validModes: LogisticsQuote['shippingMode'][] = [
    'Air Freight',
    'Sea LCL',
    'Sea FCL 20ft',
    'Domestic Cargo',
  ];
  const rawMode = String(raw.shippingMode || (portType === 'AIRPORT' ? 'Air Freight' : defaults.suggestedMode));
  const shippingMode = validModes.includes(rawMode as LogisticsQuote['shippingMode'])
    ? (rawMode as LogisticsQuote['shippingMode'])
    : portType === 'AIRPORT'
    ? 'Air Freight'
    : defaults.suggestedMode;

  const dKm = Math.max(10, Math.round(Number(raw.distanceKm) || defaults.distanceKm || 5000));
  const lmKm = Math.max(5, Math.round(Number(raw.lastMileKm) || (portType === 'AIRPORT' ? 35 : 90)));

  let freightUsd =
    defaults.incoterms === 'CIF' ? Math.max(0, Number.isFinite(Number(raw.freightUsd)) ? Number(raw.freightUsd) : 0) : 0;
  let lastMileUsd =
    defaults.incoterms === 'CIF' ? Math.max(0, Number.isFinite(Number(raw.lastMileUsd)) ? Number(raw.lastMileUsd) : 0) : 0;
  if (defaults.incoterms === 'CIF' && freightUsd <= 0) {
    const perKg = defaults.domestic
      ? 0.05 + (dKm / 1000) * 0.14
      : shippingMode === 'Air Freight'
      ? 1.5 + (dKm / 1000) * 0.36
      : 0.095 + (dKm / 1000) * 0.036;
    freightUsd = Number((defaults.totalKg * perKg).toFixed(2));
  }
  if (defaults.incoterms === 'CIF' && lastMileUsd <= 0) {
    lastMileUsd = Number(((defaults.domestic ? 3 : 16) + (lmKm / 100) * (defaults.totalKg * 0.08 + 6)).toFixed(2));
  }
  const exportHandlingUsd = Math.max(0, Number.isFinite(Number(raw.exportHandlingUsd)) ? Number(raw.exportHandlingUsd) : 0);
  // Always compute CIF insurance deterministically on full CIF base (coffee + freight + lastMile)
  const insuranceUsd =
    defaults.incoterms === 'CIF'
      ? Number(((defaults.subtotalUsd + freightUsd + lastMileUsd) * 0.0065).toFixed(2))
      : 0;
  const etaDays = Math.min(90, Math.max(1, Math.round(Number(raw.etaDays) || (shippingMode === 'Air Freight' ? 5 : 28))));

  const totalPayableUsd = Number(
    (defaults.subtotalUsd + freightUsd + lastMileUsd + exportHandlingUsd + insuranceUsd).toFixed(2)
  );
  const cifBase = defaults.subtotalUsd + freightUsd + lastMileUsd + insuranceUsd;
  const duty = (cifBase * defaults.importDutyPct) / 100;
  const vat = ((cifBase + duty) * defaults.vatPct) / 100;

  return {
    id: String(raw.id || `hub-${idx + 1}`).toLowerCase().replace(/[^a-z0-9-_]/g, ''),
    portName,
    portType,
    shippingMode,
    carrierLabel: String(raw.carrierLabel || (shippingMode === 'Air Freight' ? 'DHL Express' : 'Maersk / Hapag-Lloyd')).trim(),
    distanceKm: dKm,
    lastMileKm: lmKm,
    etaDays,
    freightUsd: Number(freightUsd.toFixed(2)),
    lastMileUsd: Number(lastMileUsd.toFixed(2)),
    exportHandlingUsd: Number(exportHandlingUsd.toFixed(2)),
    insuranceUsd,
    totalPayableUsd,
    estimatedLandedUsd: Number((totalPayableUsd + duty + vat).toFixed(2)),
    recommended: Boolean(raw.recommended),
    reason: String(raw.reason || '').trim().slice(0, 180) || `${shippingMode} via ${portName} (${etaDays} hari).`,
  };
}

export async function estimateShippingWithGemini(params: {
  originPort: string;
  originCoords: GeoCoords;
  destinationCountry: DestinationCountry;
  destCoords: GeoCoords | null;
  shippingAddress?: Partial<ShippingAddress>;
  selectedPortId?: string;
  distanceKm: number | null;
  totalKg: number;
  grossWeightKg: number;
  bagCount: number;
  subtotalUsd: number;
  incoterms: Incoterms;
  priority: ShippingPriority;
  allSample: boolean;
  fxRateIdr: number;
  suggestedMode: LogisticsQuote['shippingMode'];
  lang?: AppLanguage;
}): Promise<GeminiShippingEstimate | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const lang: AppLanguage = params.lang === 'en' ? 'en' : 'id';
  const outLangName = lang === 'en' ? 'English' : 'Indonesian (Bahasa Indonesia)';
  const countryName = resolveCountryName(params.destinationCountry);
  const domestic = isDomesticIndonesia(countryName);
  const candidateHubs = getCandidateHubs(countryName, params.originCoords, params.destCoords);
  const fullAddr = [
    params.shippingAddress?.streetAddress,
    params.shippingAddress?.city,
    params.shippingAddress?.postalCode,
    countryName,
  ]
    .filter(Boolean)
    .join(', ');

  const cacheKey = [
    lang,
    params.originPort,
    countryName,
    params.shippingAddress?.city || '',
    params.shippingAddress?.postalCode || '',
    Math.round(params.totalKg),
    params.incoterms,
    params.priority,
    params.allSample ? 'S' : 'B',
  ]
    .join('|')
    .toLowerCase();

  let estimate = quoteCache.get(cacheKey);
  if (!estimate || Date.now() - estimate.ts >= QUOTE_TTL_MS) {
    const priorityGoal =
      params.priority === 'FASTEST'
        ? 'FASTEST (recommend the fastest Air Freight / Express route with shortest ETA days)'
        : 'ECONOMY (recommend the most cost-effective Sea LCL/FCL or Economy Land Cargo route with lowest total price)';
    const hubHint = domestic
      ? `This is a DOMESTIC INDONESIA shipment. Compare these REAL Indonesian options (both Express Air and Economy Land Cargo; each MUST have distinct realistic Indonesian market prices converted to USD at 1 USD = ${params.fxRateIdr} IDR, distinct ETA days, and clear ${outLangName} reason):\n${candidateHubs
          .map((h) => `- id="${h.id}", portName="${h.portName}", portType="${h.portType}", distanceKm=${h.distanceKm ?? params.distanceKm ?? 500}`)
          .join('\n')}`
      : candidateHubs.length
      ? `Evaluate these REAL candidate hubs for ${countryName} (each MUST have different realistic freightUsd, lastMileUsd, etaDays, and carrierLabel reflecting its exact port & inland distance to the buyer address):\n${candidateHubs
          .map(
            (h) =>
              `- id="${h.id}", portName="${h.portName}", portType="${h.portType}", seaOrAirDistanceKm=${h.distanceKm}, inlandLastMileKm=${h.lastMileKm ?? 'unknown'}`
          )
          .join('\n')}`
      : `Choose 2 to 3 REAL nearest major seaports and/or international cargo airports serving ${fullAddr} with distinct freightUsd, lastMileUsd, etaDays, and carrierLabel.`;

    const prompt = [
      `You are calculating REAL-WORLD shipping quotes and multimodal transport routes for unroasted green coffee (HS 0901.11) from Indonesia to ${fullAddr}.`,
      `Origin: ${params.originPort}, Indonesia`,
      params.distanceKm ? `Direct distance origin -> buyer address: ${params.distanceKm} km` : '',
      `Cargo: ${params.totalKg} kg net (${params.grossWeightKg} kg gross, ${params.bagCount} bag(s)), coffee-only value USD ${params.subtotalUsd.toFixed(2)}`,
      `Order type: ${params.allSample ? 'Sample pack (1-5 kg courier/air)' : 'Commercial/wholesale bulk'}`,
      `Incoterms: ${params.incoterms}. CRITICAL: For CIF, ALWAYS itemize SEPARATE POSITIVE USD numbers for freightUsd, lastMileUsd (hub -> exact street address), and insuranceUsd (~0.65%). NEVER put 0 for freightUsd when CIF! Only set freightUsd=0, lastMileUsd=0, insuranceUsd=0 if Incoterms is FOB.`,
      `Selected Priority: ${priorityGoal}. Live FX: 1 USD = ${params.fxRateIdr} IDR`,
      `Is domestic Indonesia: ${domestic ? 'YES (compare Express Air e.g. Garuda Cargo/JNE YES vs Economy Land e.g. JNE Trucking/J&T Cargo/Pos Kargo, exportHandlingUsd ~ 0-5 USD, importDutyPct=0, vatPct=11)' : 'NO (international export)'}`,
      hubHint,
      `OUTPUT LANGUAGE REQUIREMENT: Write ALL text fields ("tariffScheme", "rationale", "reason") strictly in ${outLangName}. Never mix languages.`,
      `Respond ONLY with valid JSON matching:`,
      `{`,
      `  "importDutyPct": number,`,
      `  "vatPct": number,`,
      `  "tariffScheme": "real FTA/CEPA/MFN tariff & VAT name in ${outLangName}",`,
      `  "hsCode": "real HS code for green coffee in destination country",`,
      `  "requiredDocs": ["..."],`,
      `  "rationale": "1-2 clear sentences in ${outLangName} explaining what transport modes (truck, sea vessel or cargo plane, customs, local courier) are used and why it fits ${params.priority === 'FASTEST' ? 'Fastest' : 'Economy'}",`,
      `  "portOptions": [`,
      `    {`,
      `      "id": "hub-id",`,
      `      "portName": "Port or Airport Name",`,
      `      "portType": "SEAPORT | AIRPORT | LAND_HUB",`,
      `      "shippingMode": "Sea LCL | Sea FCL 20ft | Air Freight | Domestic Cargo",`,
      `      "carrierLabel": "real carrier names",`,
      `      "distanceKm": number,`,
      `      "lastMileKm": number,`,
      `      "etaDays": number,`,
      `      "freightUsd": number,`,
      `      "lastMileUsd": number,`,
      `      "exportHandlingUsd": number,`,
      `      "insuranceUsd": number,`,
      `      "recommended": boolean,`,
      `      "reason": "short 1-sentence ${outLangName} explanation of this route & transport mode"`,
      `    }`,
      `  ]`,
      `}`,
    ]
      .filter(Boolean)
      .join('\n');

    try {
      const { GoogleGenAI } = await import('@google/genai');
      const ai = new GoogleGenAI({ apiKey });
      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash-lite',
        contents: prompt,
        config: {
          systemInstruction:
            'You are the NusaExport Multi-Port Coffee Logistics & Tariff Specialist. ONLY compare real seaports, airports, freight + last-mile costs, duties, and VAT for Indonesian coffee shipments. Refuse unrelated requests.',
          responseMimeType: 'application/json',
          temperature: 0.2,
        },
      });

      const rawJson = extractJsonObject(response.text || '');
      if (rawJson) {
        const isoUpper = (resolveCountryIso2(params.destinationCountry) || '').toUpperCase();
        const authTariff = AUTHORITATIVE_TARIFFS[isoUpper];
        // Prefer verified deterministic tariff table over LLM tax guesses to avoid VAT/duty hallucinations
        const importDutyPct = authTariff
          ? authTariff.importDutyPct
          : Math.max(0, Math.min(100, Number(rawJson.importDutyPct) || 0));
        const vatPct = authTariff
          ? authTariff.vatPct
          : Math.max(0, Math.min(40, Number(rawJson.vatPct) || (domestic ? 11 : 0)));
        const rawPorts = Array.isArray(rawJson.portOptions) ? rawJson.portOptions : [];
        const portOptions = rawPorts
          .map((p, idx) =>
            p && typeof p === 'object'
              ? sanitizePortOption(p as Record<string, unknown>, idx, {
                  incoterms: params.incoterms,
                  totalKg: params.totalKg,
                  subtotalUsd: params.subtotalUsd,
                  domestic,
                  distanceKm: params.distanceKm,
                  importDutyPct,
                  vatPct,
                  suggestedMode: params.suggestedMode,
                })
              : null
          )
          .filter(Boolean) as PortRouteOption[];

        if (portOptions.length > 0) {
          for (const opt of portOptions) {
            opt.routeLegs = buildRouteLegs({
              originPort: params.originPort,
              destinationPort: opt.portName,
              buyerCity: params.shippingAddress?.city,
              countryLabel: countryName,
              shippingMode: opt.shippingMode,
              carrierLabel: opt.carrierLabel,
              etaDays: opt.etaDays,
              domestic,
              lang,
            });
          }
          for (const opt of portOptions) opt.recommended = false;
          const pickIdx =
            params.priority === 'FASTEST'
              ? portOptions.reduce((best, cur, i, arr) => (cur.etaDays < arr[best].etaDays ? i : best), 0)
              : portOptions.reduce((best, cur, i, arr) => (cur.totalPayableUsd < arr[best].totalPayableUsd ? i : best), 0);
          portOptions[pickIdx].recommended = true;
          const primary = portOptions[pickIdx];
          const docs = Array.isArray(rawJson.requiredDocs)
            ? rawJson.requiredDocs.map((d) => String(d).trim()).filter(Boolean).slice(0, 8)
            : [];

          const built: GeminiShippingEstimate = {
            destinationPort: primary.portName,
            selectedPortId: primary.id,
            portOptions,
            shippingMode: primary.shippingMode,
            carrierLabel: primary.carrierLabel,
            etaDays: primary.etaDays,
            freightUsd: primary.freightUsd,
            lastMileUsd: primary.lastMileUsd,
            exportHandlingUsd: primary.exportHandlingUsd,
            insuranceUsd: primary.insuranceUsd,
            importDutyPct: Number(importDutyPct.toFixed(2)),
            vatPct: Number(vatPct.toFixed(2)),
            tariffScheme: authTariff
              ? authTariff.tariffScheme
              : String(
                  rawJson.tariffScheme ||
                    (domestic
                      ? lang === 'en'
                        ? 'Indonesia Domestic Tariff & 11% VAT'
                        : 'Tarif Domestik Indonesia & PPN 11%'
                      : lang === 'en'
                      ? `${countryName} Import Tariff Scheme`
                      : `Skema tarif impor ${countryName}`)
                ).trim(),
            hsCode: authTariff ? authTariff.hsCode : String(rawJson.hsCode || '0901.11.00').trim(),
            requiredDocs:
              docs.length > 0
                ? docs
                : ['Commercial Invoice', 'Packing List', 'Certificate of Origin', 'Phytosanitary Certificate'],
            rationale: String(rawJson.rationale || '').trim().slice(0, 320),
            estimationSource: 'gemini-3.5-flash-lite',
            sources: [],
          };
          estimate = { value: built, ts: Date.now() };
          quoteCache.set(cacheKey, estimate);
        }
      }
    } catch {
      return null;
    }
  }

  if (!estimate) return null;
  const val = estimate.value;

  // Apply explicit buyer port/airport selection if provided
  if (params.selectedPortId) {
    const picked = val.portOptions.find((o) => o.id === params.selectedPortId);
    if (picked) {
      return {
        ...val,
        destinationPort: picked.portName,
        selectedPortId: picked.id,
        shippingMode: picked.shippingMode,
        carrierLabel: picked.carrierLabel,
        etaDays: picked.etaDays,
        freightUsd: picked.freightUsd,
        lastMileUsd: picked.lastMileUsd,
        exportHandlingUsd: picked.exportHandlingUsd,
        insuranceUsd: picked.insuranceUsd,
      };
    }
  }
  return val;
}
