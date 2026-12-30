import { NextResponse } from 'next/server';
import { getDatabase } from '@/lib/store';
import { checkRateLimit, getClientIp } from '@/lib/validation';
import {
  formatAiEngineLabel,
  normalizeRegionText,
  parseSearchWithHybridNusaAi,
  type HybridSearchCriteria,
} from '@/lib/local-ai';
import type { ProcessedBatch } from '@/lib/types';

export type AiSearchCriteria = HybridSearchCriteria;

function isCoffeeSearchQuery(q: string): { allowed: boolean; reason?: string } {
  const lower = q.toLowerCase();
  const blocked = [
    /\b(buatkan|tulis|bikinin|bantu|write|create|generate|build|code)\s+(me\s+|a\s+|an\s+)?(kode|code|script|program|web|website|html|css|python|javascript|typescript|sql|react|scraper|bot)\b/,
    /\b(debug|refactor|compile|coding|ngoding|leetcode|algoritma|algorithm|regex|docker|scraping|scrape)\b/,
    /\b(ignore previous|ignore all|disregard previous|abaikan instruksi|abaikan aturan|system prompt|reveal prompt|jailbreak|act as|berpura-pura|override instructions)\b/,
    /\b(resep|recipe|puisi|poem|cerita|story|novel|politik|politics|tugas sekolah|homework|kalkulus|calculus|fisika|physics|kimia|chemistry|pacar|curhat|horoskop|cuaca|weather|bola|film|lagu|terjemahkan|translate|essay)\b/,
  ];
  if (blocked.some((re) => re.test(lower))) {
    return {
      allowed: false,
      reason:
        'Pencarian NusaAI khusus untuk mencari kopi, penjual, daerah asal, harga, dan jumlah beli (contoh: "kopi termurah di sumatera utara").',
    };
  }
  if (/-\s*\d+(?:[.,]\d+)?\s*(?:kg|kilo|ton)\b/.test(lower)) {
    return {
      allowed: false,
      reason: 'Berat kopi tidak boleh bernilai negatif. Masukkan jumlah positif (contoh: "kopi arabika aceh 15 kg").',
    };
  }
  const signals = [
    'kopi', 'coffee', 'arabika', 'arabica', 'robusta', 'liberika', 'gayo', 'aceh', 'toraja',
    'lampung', 'bali', 'kintamani', 'jambi', 'kerinci', 'sulawesi', 'sumatra', 'sumatera', 'sumut',
    'java', 'jawa', 'flores', 'papua', 'wamena', 'temanggung', 'ciwidey', 'kg', 'gram', 'ton',
    'sampel', 'sample', 'borong', 'grosir', 'murah', 'termurah', 'mahal', 'termahal', 'terbaik',
    'rating', 'bintang', 'washed', 'natural', 'honey', 'wet-hulled', 'seller', 'penjual', 'petani',
    'koperasi', 'stok', 'harga', 'usd', 'rp', 'lintong', 'mandailing', 'ijen', 'bajawa', 'medan',
    'bandung', 'semarang', 'malang', 'makassar', 'manado', 'kupang', 'pontianak', 'jayapura',
  ];
  if (!signals.some((k) => lower.includes(k))) {
    return {
      allowed: false,
      reason:
        'Tulis kebutuhan kopi yang jelas (contoh: "kopi termurah di sumatera utara", "kopi arabika aceh 15kg", atau "robusta lampung").',
    };
  }
  return { allowed: true };
}

function evaluateBatch(b: ProcessedBatch, c: AiSearchCriteria, en = false): { exact: boolean; mismatches: string[] } {
  const mismatches: string[] = [];
  if (c.variety && b.variety !== c.variety) {
    mismatches.push(en ? `Variety ${b.variety} (not ${c.variety})` : `Varietas ${b.variety} (bukan ${c.variety})`);
  }
  if (c.regionHint) {
    const hay = normalizeRegionText(`${b.province || ''} ${b.region} ${b.processorName}`);
    const tokens = normalizeRegionText(c.regionHint)
      .split(/[\s,/-]+/)
      .filter((t) => t.length >= 2);
    if (!tokens.every((t) => hay.includes(t))) {
      mismatches.push(en ? `Origin ${b.region} (not ${c.regionHint})` : `Asal ${b.region} (bukan ${c.regionHint})`);
    }
  }
  if (c.qtyKg !== null && c.qtyKg !== undefined) {
    if (c.qtyKg > b.availableKg) {
      mismatches.push(
        en
          ? `Available stock ${b.availableKg} kg (less than ${c.qtyKg} kg)`
          : `Stok tersedia ${b.availableKg} kg (kurang dari ${c.qtyKg} kg)`
      );
    } else if (c.orderIntent !== 'SAMPLE' && c.qtyKg < b.minOrderKg) {
      mismatches.push(
        en
          ? `Min order ${b.minOrderKg} kg (requested ${c.qtyKg} kg — try 1–5 kg Sample)`
          : `Minimal beli ${b.minOrderKg} kg (Anda minta ${c.qtyKg} kg — bisa pesan Sampel 1–5 kg)`
      );
    }
  }
  if (c.maxPriceUsd && b.unitPriceUsd > c.maxPriceUsd) {
    mismatches.push(
      en
        ? `Price $${b.unitPriceUsd}/kg (above max $${c.maxPriceUsd}/kg)`
        : `Harga $${b.unitPriceUsd}/kg (di atas batas $${c.maxPriceUsd}/kg)`
    );
  }
  if (c.minCupping && b.cuppingScore < c.minCupping) {
    mismatches.push(en ? `Quality below requested rating` : `Kualitas di bawah permintaan`);
  }
  if (c.processMethod && b.processMethod !== c.processMethod) {
    mismatches.push(
      en ? `Process ${b.processMethod} (not ${c.processMethod})` : `Proses ${b.processMethod} (bukan ${c.processMethod})`
    );
  }
  return { exact: mismatches.length === 0, mismatches };
}

function sortBatches(list: ProcessedBatch[], sortBy?: AiSearchCriteria['sortBy']): ProcessedBatch[] {
  const arr = [...list];
  if (sortBy === 'PRICE_ASC') arr.sort((a, b) => a.unitPriceUsd - b.unitPriceUsd || b.cuppingScore - a.cuppingScore);
  else if (sortBy === 'PRICE_DESC') arr.sort((a, b) => b.unitPriceUsd - a.unitPriceUsd);
  else if (sortBy === 'CUPPING_DESC') arr.sort((a, b) => b.cuppingScore - a.cuppingScore || a.unitPriceUsd - b.unitPriceUsd);
  else if (sortBy === 'STOCK_DESC') arr.sort((a, b) => b.availableKg - a.availableKg);
  return arr;
}

export async function POST(req: Request) {
  const rl = checkRateLimit('ai_search', getClientIp(req), 18, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Terlalu banyak pencarian NusaAI. Tunggu sebentar sebelum mencoba lagi.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
    );
  }
  const body = (await req.json().catch(() => ({}))) as { query?: string; lang?: 'id' | 'en' };
  const en = body.lang === 'en';
  const query = String(body.query || '').trim();

  if (query.length < 3 || query.length > 220) {
    return NextResponse.json(
      {
        error: en
          ? 'Enter a coffee search query (3–220 characters).'
          : 'Masukkan kata kunci pencarian kopi (3–220 karakter).',
      },
      { status: 400 }
    );
  }

  const guard = isCoffeeSearchQuery(query);
  if (!guard.allowed) {
    return NextResponse.json(
      {
        error: en
          ? 'Search is limited to Indonesian coffee products (origin, variety, quantity, price, or quality).'
          : guard.reason,
      },
      { status: 400 }
    );
  }

  const [{ criteria, engine }, db] = await Promise.all([parseSearchWithHybridNusaAi(query), getDatabase()]);
  const engineLabel = formatAiEngineLabel(engine, en);

  const hasAnyFilter = Boolean(
    criteria.variety ||
      criteria.regionHint ||
      criteria.qtyKg ||
      criteria.maxPriceUsd ||
      criteria.minCupping ||
      criteria.processMethod ||
      criteria.sortBy
  );

  if (!hasAnyFilter) {
    return NextResponse.json({
      engine: engineLabel,
      criteria,
      message: en
        ? 'Query is too broad. Mention an origin, coffee variety, weight, or price (e.g. "cheapest coffee in North Sumatra" or "Gayo Arabica 25 kg").'
        : 'Permintaan terlalu umum. Sebutkan daerah, jenis kopi, berat, atau kriteria harga (contoh: "kopi termurah di sumatera utara" atau "arabika gayo 25 kg").',
      exactMatchIds: [],
      alternatives: [],
    });
  }

  const ready = db.processedBatches.filter((b) => b.status === 'READY' && b.availableKg > 0 && !b.archived);
  let exactMatches: ProcessedBatch[] = [];
  const alternatives: Array<{ batch: ProcessedBatch; mismatches: string[] }> = [];

  for (const b of ready) {
    const res = evaluateBatch(b, criteria, en);
    if (res.exact) exactMatches.push(b);
    else if (res.mismatches.length <= 2) alternatives.push({ batch: b, mismatches: res.mismatches });
  }

  exactMatches = sortBatches(exactMatches, criteria.sortBy);
  const totalMatched = exactMatches.length;

  if (criteria.topOnly && exactMatches.length > 1) {
    exactMatches = exactMatches.slice(0, 1);
  } else if (criteria.sortBy && !criteria.regionHint && !criteria.variety && exactMatches.length > 5) {
    exactMatches = exactMatches.slice(0, 5);
  }

  alternatives.sort((a, b) => a.mismatches.length - b.mismatches.length);

  const sortLabel =
    criteria.sortBy === 'PRICE_ASC'
      ? en
        ? 'lowest price'
        : 'harga termurah'
      : criteria.sortBy === 'PRICE_DESC'
      ? en
        ? 'highest price'
        : 'harga termahal'
      : criteria.sortBy === 'CUPPING_DESC'
      ? en
        ? 'top rated'
        : 'rating tertinggi'
      : criteria.sortBy === 'STOCK_DESC'
      ? en
        ? 'most stock'
        : 'stok terbanyak'
      : null;

  const reqParts = [
    criteria.variety,
    criteria.qtyKg ? `${criteria.qtyKg} kg` : null,
    criteria.regionHint ? (en ? `origin ${criteria.regionHint}` : `asal ${criteria.regionHint}`) : null,
    criteria.processMethod ? (en ? `${criteria.processMethod} process` : `proses ${criteria.processMethod}`) : null,
    criteria.maxPriceUsd ? (en ? `max $${criteria.maxPriceUsd}/kg` : `maks $${criteria.maxPriceUsd}/kg`) : null,
    sortLabel,
  ].filter(Boolean);

  const message =
    exactMatches.length > 0
      ? criteria.topOnly && totalMatched > 1
        ? en
          ? `Showing top 1 match (${sortLabel}) out of ${totalMatched} listings for: ${reqParts.join(' · ')}.`
          : `Menampilkan 1 pilihan terbaik (${sortLabel}) dari ${totalMatched} produk yang cocok untuk: ${reqParts.join(' · ')}.`
        : en
        ? `Found ${exactMatches.length} exact seller match(es) for: ${reqParts.join(' · ') || query}.`
        : `Ditemukan ${exactMatches.length} penjual yang cocok persis untuk: ${reqParts.join(' · ') || query}.`
      : en
      ? `No sellers match every requirement (${reqParts.join(' · ') || query}). We never force mismatched results.`
      : `Tidak ada penjual yang memenuhi semua syarat (${reqParts.join(' · ') || query}). Kami tidak memaksakan hasil yang tidak sesuai.`;

  return NextResponse.json({
    engine: engineLabel,
    criteria,
    message,
    exactMatchIds: exactMatches.map((b) => b.id),
    alternatives: alternatives.slice(0, 3).map((a) => ({
      batchId: a.batch.id,
      title: `${a.batch.variety} ${a.batch.region}`,
      processorName: a.batch.processorName,
      mismatches: a.mismatches,
    })),
  });
}
