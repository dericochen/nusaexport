import type {
  DestinationCountry,
  Incoterms,
  LogisticsQuote,
  ShippingAddress,
  ShippingPriority,
} from './types';

export interface GeoCoords {
  lat: number;
  lng: number;
  displayName: string;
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
  return Math.max(10, Math.round(R * c));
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

const geoCache = new Map<string, { value: GeoCoords | null; ts: number }>();
const GEO_TTL_MS = 1000 * 60 * 60 * 6; // 6 hours

export async function geocodeAddress(
  country: string,
  addr?: Partial<ShippingAddress>
): Promise<GeoCoords | null> {
  const countryName = resolveCountryName(country);
  const city = (addr?.city || '').trim();
  const street = (addr?.streetAddress || '').trim();
  const postal = (addr?.postalCode || '').trim();

  const attempts = [
    [street, city, postal, countryName].filter(Boolean).join(', '),
    [city, postal, countryName].filter(Boolean).join(', '),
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
          'User-Agent': 'NusaExport/1.0 (https://ekspor-atlas.vercel.app)',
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
      // Try broader query on timeout/network failure
    }
  }
  return null;
}

export interface GeminiShippingEstimate {
  destinationPort: string;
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
const QUOTE_TTL_MS = 1000 * 60 * 10; // 10 min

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

function sanitizeEstimate(
  raw: Record<string, unknown>,
  defaults: {
    shippingMode: LogisticsQuote['shippingMode'];
    incoterms: Incoterms;
    totalKg: number;
    subtotalUsd: number;
    domestic: boolean;
    distanceKm?: number | null;
  },
  estimationSource: 'gemini-3.5-flash-lite-live-search' | 'gemini-3.5-flash-lite',
  sources: Array<{ title: string; url: string }>
): GeminiShippingEstimate | null {
  const modeStr = String(raw.shippingMode || defaults.shippingMode);
  const validModes: LogisticsQuote['shippingMode'][] = [
    'Air Freight',
    'Sea LCL',
    'Sea FCL 20ft',
    'Domestic Cargo',
  ];
  const shippingMode = validModes.includes(modeStr as LogisticsQuote['shippingMode'])
    ? (modeStr as LogisticsQuote['shippingMode'])
    : defaults.shippingMode;

  const destinationPort = String(raw.destinationPort || '').trim();
  const carrierLabel = String(raw.carrierLabel || '').trim();
  const etaDays = Number(raw.etaDays);
  const freightRaw = Number(raw.freightUsd);
  const lastMileRaw = Number(raw.lastMileUsd);
  // Sanity floor: on CIF orders, freight must be itemized as a positive real cost (never 0)
  let freightUsd = defaults.incoterms === 'CIF' ? Math.max(0, Number.isFinite(freightRaw) ? freightRaw : 0) : 0;
  let lastMileUsd = defaults.incoterms === 'CIF' ? Math.max(0, Number.isFinite(lastMileRaw) ? lastMileRaw : 0) : 0;
  if (defaults.incoterms === 'CIF' && freightUsd <= 0) {
    const km = Math.max(50, defaults.distanceKm || (defaults.domestic ? 800 : 6000));
    const perKg = defaults.domestic
      ? 0.05 + (km / 1000) * 0.14
      : shippingMode === 'Air Freight'
      ? 1.5 + (km / 1000) * 0.36
      : 0.1 + (km / 1000) * 0.036;
    freightUsd = Number((defaults.totalKg * perKg).toFixed(2));
  }
  if (defaults.incoterms === 'CIF' && lastMileUsd <= 0) {
    lastMileUsd = Number((defaults.domestic ? Math.max(3, defaults.totalKg * 0.12) : Math.min(220, 18 + Math.ceil(defaults.totalKg / 25) * 3)).toFixed(2));
  }
  const exportHandlingUsd = Math.max(0, Number(raw.exportHandlingUsd));
  const importDutyPct = Math.max(0, Math.min(100, Number(raw.importDutyPct)));
  const vatPct = Math.max(0, Math.min(40, Number(raw.vatPct)));

  if (
    !destinationPort ||
    !carrierLabel ||
    !Number.isFinite(etaDays) ||
    etaDays < 1 ||
    !Number.isFinite(freightUsd) ||
    !Number.isFinite(exportHandlingUsd) ||
    !Number.isFinite(importDutyPct) ||
    !Number.isFinite(vatPct)
  ) {
    return null;
  }

  // Compute marine/cargo insurance strictly from subtotal + freight + last mile when CIF
  const rawIns = Number(raw.insuranceUsd);
  const insuranceUsd =
    defaults.incoterms === 'CIF'
      ? Number.isFinite(rawIns) && rawIns > 0
        ? Number(rawIns.toFixed(2))
        : Number(((defaults.subtotalUsd + freightUsd + lastMileUsd) * 0.0065).toFixed(2))
      : 0;

  const docs = Array.isArray(raw.requiredDocs)
    ? raw.requiredDocs.map((d) => String(d).trim()).filter(Boolean).slice(0, 8)
    : [];

  return {
    destinationPort,
    shippingMode,
    carrierLabel,
    etaDays: Math.min(90, Math.max(1, Math.round(etaDays))),
    freightUsd: Number(freightUsd.toFixed(2)),
    lastMileUsd: Number((Number.isFinite(lastMileUsd) ? lastMileUsd : 0).toFixed(2)),
    exportHandlingUsd: Number(exportHandlingUsd.toFixed(2)),
    insuranceUsd,
    importDutyPct: Number(importDutyPct.toFixed(2)),
    vatPct: Number(vatPct.toFixed(2)),
    tariffScheme: String(raw.tariffScheme || (defaults.domestic ? 'Pajak Domestik Indonesia' : 'MFN / Skema Tarif Negara Tujuan')).trim(),
    hsCode: String(raw.hsCode || '0901.11.00').trim(),
    requiredDocs: docs.length > 0 ? docs : ['Commercial Invoice', 'Packing List', 'Certificate of Origin', 'Phytosanitary Certificate'],
    rationale: String(raw.rationale || '').trim().slice(0, 320),
    estimationSource,
    sources: sources.slice(0, 4),
  };
}

export async function estimateShippingWithGemini(params: {
  originPort: string;
  destinationCountry: DestinationCountry;
  shippingAddress?: Partial<ShippingAddress>;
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
}): Promise<GeminiShippingEstimate | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const countryName = resolveCountryName(params.destinationCountry);
  const domestic = isDomesticIndonesia(countryName);
  const fullAddr = [
    params.shippingAddress?.streetAddress,
    params.shippingAddress?.city,
    params.shippingAddress?.postalCode,
    countryName,
  ]
    .filter(Boolean)
    .join(', ');

  const cacheKey = [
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

  const cached = quoteCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < QUOTE_TTL_MS) {
    return cached.value;
  }

  const prompt = [
    `Calculate realistic real-world green coffee (HS 0901.11 unroasted coffee beans) shipping, last-mile delivery, customs duty, and VAT/GST estimate.`,
    `Origin: ${params.originPort}, Indonesia`,
    `Full destination address: ${fullAddr}`,
    params.distanceKm ? `Great-circle distance: ${params.distanceKm} km` : '',
    `Cargo: ${params.totalKg} kg net (${params.grossWeightKg} kg gross, ${params.bagCount} bag(s)), coffee-only value USD ${params.subtotalUsd.toFixed(2)}`,
    `Order type: ${params.allSample ? 'Sample pack (1-5 kg courier/air)' : 'Commercial/wholesale bulk'}`,
    `Incoterms: ${params.incoterms}. IMPORTANT: Because the coffee-only value excludes shipping, when Incoterms is CIF you MUST output SEPARATE POSITIVE USD numbers for freightUsd (main ocean/air/domestic leg), lastMileUsd (port/hub delivery to the exact street & postal code), and insuranceUsd (approx 0.65% of coffee+freight). Do NOT set freightUsd to 0 for CIF! Only set freightUsd=0, lastMileUsd=0, insuranceUsd=0 if Incoterms is FOB.`,
    `Priority: ${params.priority}, Suggested mode: ${params.suggestedMode}, Live FX: 1 USD = ${params.fxRateIdr} IDR`,
    `Is domestic Indonesia: ${domestic ? 'YES (use real domestic Indonesian courier/cargo market rates in USD equivalent like JNE Trucking/Lion Parcel/Pos Indonesia, exportHandlingUsd ~ 0-5 USD, importDutyPct=0, vatPct=11)' : 'NO (international export)'}`,
    `Respond ONLY with a single valid JSON object (no extra prose) matching these keys:`,
    `{`,
    `  "destinationPort": "exact real nearest seaport/airport/city hub to the destination address",`,
    `  "shippingMode": "Air Freight | Sea LCL | Sea FCL 20ft | Domestic Cargo",`,
    `  "carrierLabel": "real carrier names operating this lane",`,
    `  "etaDays": number,`,
    `  "freightUsd": number,`,
    `  "lastMileUsd": number,`,
    `  "exportHandlingUsd": number,`,
    `  "insuranceUsd": number,`,
    `  "importDutyPct": number,`,
    `  "vatPct": number,`,
    `  "tariffScheme": "real tariff/FTA/VAT rule name in Indonesian",`,
    `  "hsCode": "real HS code for unroasted green coffee in destination country",`,
    `  "requiredDocs": ["..."],`,
    `  "rationale": "short 1-2 sentence explanation in plain Indonesian mentioning the real city, route, and why this mode/tariff applies"`,
    `}`,
  ]
    .filter(Boolean)
    .join('\n');

  const systemInstruction =
    'You are the NusaExport Real-World Coffee Logistics & Tariff Specialist. ONLY calculate realistic shipping routes, freight + last-mile costs, import duties, VAT/GST, and export documents for coffee shipments from Indonesia. Refuse any unrelated requests. Always ground rates in realistic current market pricing for the exact destination city, postal code, and country.';

  try {
    const { GoogleGenAI } = await import('@google/genai');
    const ai = new GoogleGenAI({ apiKey });

    // Primary: Gemini 3.5 Flash Lite structured JSON grounded with real Nominatim coordinates & Haversine km
    // (Verified active on free-tier GEMINI_API_KEY where gemini-2.5-flash returns 404 and search grounding returns 429)
    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        temperature: 0.2,
      },
    });
    const rawJson = extractJsonObject(response.text || '');
    if (rawJson) {
      const clean = sanitizeEstimate(
        rawJson,
        {
          shippingMode: params.suggestedMode,
          incoterms: params.incoterms,
          totalKg: params.totalKg,
          subtotalUsd: params.subtotalUsd,
          domestic,
          distanceKm: params.distanceKm,
        },
        'gemini-3.5-flash-lite',
        []
      );
      if (clean) {
        quoteCache.set(cacheKey, { value: clean, ts: Date.now() });
        return clean;
      }
    }
  } catch {
    // Caller falls back honestly to Haversine coordinate calculation
  }
  return null;
}
