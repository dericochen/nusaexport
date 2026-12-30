import type { ProcessedBatch, ProductReview } from './types';

export interface SupportedChatLang {
  code: string;
  labelId: string;
  labelEn: string;
  englishName: string;
}

export const SUPPORTED_CHAT_LANGS: SupportedChatLang[] = [
  { code: 'id', labelId: 'Bahasa Indonesia (ID)', labelEn: 'Indonesian (ID)', englishName: 'Indonesian (Bahasa Indonesia)' },
  { code: 'en', labelId: 'English (EN)', labelEn: 'English (EN)', englishName: 'English' },
  { code: 'de', labelId: 'Jerman / Deutsch (DE)', labelEn: 'German / Deutsch (DE)', englishName: 'German' },
  { code: 'ja', labelId: 'Jepang / 日本語 (JA)', labelEn: 'Japanese / 日本語 (JA)', englishName: 'Japanese' },
  { code: 'ar', labelId: 'Arab / العربية (AR)', labelEn: 'Arabic / العربية (AR)', englishName: 'Arabic' },
  { code: 'fr', labelId: 'Prancis / Français (FR)', labelEn: 'French / Français (FR)', englishName: 'French' },
  { code: 'zh', labelId: 'Mandarin / 中文 (ZH)', labelEn: 'Chinese / 中文 (ZH)', englishName: 'Simplified Chinese' },
  { code: 'ko', labelId: 'Korea / 한국어 (KO)', labelEn: 'Korean / 한국어 (KO)', englishName: 'Korean' },
  { code: 'nl', labelId: 'Belanda / Nederlands (NL)', labelEn: 'Dutch / Nederlands (NL)', englishName: 'Dutch' },
  { code: 'es', labelId: 'Spanyol / Español (ES)', labelEn: 'Spanish / Español (ES)', englishName: 'Spanish' },
];

/**
 * Pure client-safe helper to brand all AI engines cleanly as "NusaAI" / "NusaAI Lokal"
 * with zero internal model names or technical fallback labels exposed to users.
 */
export function formatAiEngineLabel(engine: string | undefined | null, en = false): string {
  const e = String(engine || '').toLowerCase();
  if (
    e === 'nusaai-local' ||
    e === 'deterministic' ||
    e === 'deterministic-fallback' ||
    e === 'haversine-distance-fallback' ||
    e === 'deterministic-shipping-agent'
  ) {
    return en ? 'NusaAI Local' : 'NusaAI Lokal';
  }
  if (e === 'nusaai-verified') {
    return en ? 'NusaAI (Verified)' : 'NusaAI (Terverifikasi)';
  }
  return 'NusaAI';
}

/**
 * Computes a clean 1.0–5.0 star rating for any coffee listing.
 * Uses real buyer reviews when available, or smoothly maps product quality score to 4.2–5.0.
 */
export function getProductStarRating(
  batch: Pick<ProcessedBatch, 'id' | 'cuppingScore'>,
  reviews?: ProductReview[]
): { rating: number; formatted: string; reviewCount: number } {
  const matched = (reviews || []).filter((r) => r.batchId === batch.id);
  if (matched.length > 0) {
    const avg = matched.reduce((sum, r) => sum + Number(r.rating || 5), 0) / matched.length;
    const clamped = Math.min(5, Math.max(1, Math.round(avg * 10) / 10));
    return {
      rating: clamped,
      formatted: clamped.toFixed(1).replace('.', ','),
      reviewCount: matched.length,
    };
  }
  const raw = 4.2 + ((Math.max(80, Math.min(89, batch.cuppingScore || 84)) - 80) / 9) * 0.8;
  const rounded = Math.min(5, Math.max(4.1, Math.round(raw * 10) / 10));
  return {
    rating: rounded,
    formatted: rounded.toFixed(1).replace('.', ','),
    reviewCount: 0,
  };
}
