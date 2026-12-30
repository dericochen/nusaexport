// Utility module for language normalization, JSON extraction, thread identity, and hybrid translation.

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

export type TranslationEngine =
  | 'nusaai-local'
  | 'nusaai'
  | 'nusaai-verified'
  | 'gemini-3.5-flash-lite'
  | 'gemini-3.1-flash-lite'
  | 'gemini-3.5-flash'
  | 'passthrough';

export interface TranslationResult {
  detectedLang: string;
  translatedText: string;
  translatedToLang: string;
  engine: TranslationEngine;
  error?: string;
}

const LANG_ALIASES: Record<string, string> = {
  id: 'id',
  in: 'id',
  ind: 'id',
  indonesian: 'id',
  'bahasa indonesia': 'id',
  en: 'en',
  eng: 'en',
  english: 'en',
  de: 'de',
  deu: 'de',
  ger: 'de',
  german: 'de',
  deutsch: 'de',
  ja: 'ja',
  jp: 'ja',
  jpn: 'ja',
  japanese: 'ja',
  ar: 'ar',
  ara: 'ar',
  arabic: 'ar',
  fr: 'fr',
  fra: 'fr',
  fre: 'fr',
  french: 'fr',
  zh: 'zh',
  cn: 'zh',
  zho: 'zh',
  chinese: 'zh',
  mandarin: 'zh',
  ko: 'ko',
  kr: 'ko',
  kor: 'ko',
  korean: 'ko',
  nl: 'nl',
  nld: 'nl',
  dut: 'nl',
  dutch: 'nl',
  es: 'es',
  spa: 'es',
  spanish: 'es',
  ms: 'ms',
  malay: 'ms',
  vi: 'vi',
  vietnamese: 'vi',
  th: 'th',
  thai: 'th',
  it: 'it',
  italian: 'it',
  pt: 'pt',
  portuguese: 'pt',
  ru: 'ru',
  russian: 'ru',
};

export function normalizeLangCode(raw: string | null | undefined, fallback = 'auto'): string {
  const cleaned = String(raw || '')
    .trim()
    .toLowerCase();
  if (!cleaned) return fallback;
  if (LANG_ALIASES[cleaned]) return LANG_ALIASES[cleaned];
  // Handle BCP-47 locales like "en-US", "id_ID", "zh-Hans-CN"
  const primary = cleaned.split(/[-_\s/]/)[0];
  if (LANG_ALIASES[primary]) return LANG_ALIASES[primary];
  if (/^[a-z]{2,3}$/.test(primary)) return primary;
  return fallback;
}

export function normalizeTargetLang(raw: string | null | undefined): string {
  const code = normalizeLangCode(raw, 'id');
  if (SUPPORTED_CHAT_LANGS.some((l) => l.code === code)) return code;
  return 'id';
}

export function getTargetLangName(code: string): string {
  const found = SUPPORTED_CHAT_LANGS.find((l) => l.code === code);
  return found ? found.englishName : 'Indonesian (Bahasa Indonesia)';
}

/** Robust JSON parser that handles plain JSON, markdown code fences, or leading/trailing prose. */
export function extractJsonObject(raw: string | undefined | null): Record<string, unknown> | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  const candidates: string[] = [trimmed];

  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch?.[1]) candidates.push(fenceMatch[1].trim());

  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    candidates.push(trimmed.slice(firstBrace, lastBrace + 1));
  }

  for (const c of candidates) {
    try {
      const parsed = JSON.parse(c);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      // Try next candidate
    }
  }
  return null;
}

/**
 * Canonical thread identity that works consistently for Buyer<->Seller,
 * Exporter<->Seller, AND same-role Seller<->Seller or Buyer<->Buyer chats.
 */
export function canonicalThreadId(
  userA: { id: string; role: string },
  userB: { id: string; role: string }
): { threadId: string; buyerId: string; sellerId: string } {
  const isSellerA = userA.role === 'supplier' || userA.role === 'farmer';
  const isSellerB = userB.role === 'supplier' || userB.role === 'farmer';

  if (isSellerA !== isSellerB) {
    const buyerId = isSellerA ? userB.id : userA.id;
    const sellerId = isSellerA ? userA.id : userB.id;
    return { threadId: `${buyerId}__${sellerId}`, buyerId, sellerId };
  }

  // Same-side pair (e.g. Seller<->Seller or Buyer<->Buyer): deterministic sorted order
  const [first, second] = [userA.id, userB.id].sort();
  return { threadId: `${first}__${second}`, buyerId: first, sellerId: second };
}

export async function detectAndTranslateMessage(
  rawText: string,
  rawTargetLang: string
): Promise<TranslationResult> {
  const { runHybridTranslate } = await import('./local-ai.ts');
  const res = await runHybridTranslate(rawText, rawTargetLang);
  return {
    detectedLang: res.detectedLang,
    translatedText: res.translatedText,
    translatedToLang: res.translatedToLang,
    engine: res.engine,
    error: res.error,
  };
}
