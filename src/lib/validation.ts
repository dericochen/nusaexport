// Shared validation, HTML escaping, URL sanitization, and lightweight sliding-window rate limiting helpers.

export function escapeHtml(input: string): string {
  return String(input)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function isSafeHttpsUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isSafeImageUrl(url: string, maxDataLen = 550_000): boolean {
  const trimmed = url.trim();
  if (trimmed.startsWith('/images/')) return true;
  if (isSafeHttpsUrl(trimmed)) return true;
  if (/^data:image\/(jpeg|jpg|png|webp);base64,/i.test(trimmed) && trimmed.length <= maxDataLen) {
    return true;
  }
  return false;
}

export function sanitizeFiniteNumber(val: unknown): number | null {
  if (typeof val === 'number') return Number.isFinite(val) ? val : null;
  if (typeof val === 'string' && val.trim() !== '') {
    const n = Number(val);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

export function stripPromptDelimiters(text: string): string {
  return text.replace(/"""/g, "'''").replace(/```/g, "'''").trim();
}

export interface FullAddressInput {
  recipientName?: string | null;
  phone?: string | null;
  country?: string | null;
  province?: string | null;
  city?: string | null;
  postalCode?: string | null;
  streetAddress?: string | null;
  /** Optional: floor, unit, block, landmark / patokan */
  addressDetail?: string | null;
}

/**
 * Validates that all mandatory full-address fields are present.
 * `addressDetail` (landmark, floor, unit, block) is strictly optional.
 */
export function validateFullShippingAddress(
  addr: FullAddressInput | null | undefined,
  lang: 'id' | 'en' = 'id'
): { valid: true } | { valid: false; missing: string[]; error: string } {
  const en = lang === 'en';
  const missing: string[] = [];
  if (!addr || String(addr.recipientName || '').trim().length < 2) {
    missing.push(en ? 'Recipient name' : 'Nama penerima');
  }
  if (!addr || String(addr.phone || '').trim().length < 7) {
    missing.push(en ? 'Phone number' : 'No. telepon');
  }
  if (!addr || String(addr.country || '').trim().length < 2) {
    missing.push(en ? 'Country' : 'Negara');
  }
  if (!addr || String(addr.province || '').trim().length < 2) {
    missing.push(en ? 'Province / State' : 'Provinsi / Negara bagian');
  }
  if (!addr || String(addr.city || '').trim().length < 2) {
    missing.push(en ? 'City' : 'Kota / Kabupaten');
  }
  if (!addr || String(addr.postalCode || '').trim().length < 3) {
    missing.push(en ? 'Postal code' : 'Kode pos');
  }
  if (!addr || String(addr.streetAddress || '').trim().length < 8) {
    missing.push(en ? 'Full street address' : 'Alamat lengkap (nama jalan & nomor)');
  }
  if (missing.length > 0) {
    return {
      valid: false,
      missing,
      error: en
        ? `Full shipping address is required before ordering. Missing: ${missing.join(', ')}. (Address detail / landmark is optional.)`
        : `Alamat lengkap wajib diisi sebelum dapat memesan. Belum lengkap: ${missing.join(', ')}. (Detail alamat / patokan bersifat opsional.)`,
    };
  }
  return { valid: true };
}

export function getClientIp(req: Request): string {
  const xff = req.headers.get('x-forwarded-for');
  if (xff) return xff.split(',')[0].trim();
  return req.headers.get('x-real-ip')?.trim() || 'anon';
}

const g = globalThis as unknown as {
  __nusaRateBuckets?: Map<string, number[]>;
};
const buckets: Map<string, number[]> = (g.__nusaRateBuckets = g.__nusaRateBuckets || new Map<string, number[]>());

/**
 * Sliding-window rate limiter keyed by scope + identifier.
 * Cleans expired entries periodically to prevent unbounded memory growth.
 */
export function checkRateLimit(
  scope: string,
  key: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const bucketKey = `${scope}:${key}`;
  const existing = (buckets.get(bucketKey) || []).filter((ts) => now - ts < windowMs);

  if (existing.length >= maxRequests) {
    const oldest = existing[0];
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    buckets.set(bucketKey, existing);
    return { allowed: false, retryAfterSec };
  }

  existing.push(now);
  buckets.set(bucketKey, existing);

  if (buckets.size > 2000) {
    for (const [k, list] of buckets.entries()) {
      const alive = list.filter((ts) => now - ts < windowMs);
      if (alive.length === 0) buckets.delete(k);
      else buckets.set(k, alive);
    }
  }

  return { allowed: true, retryAfterSec: 0 };
}

/** Merge duplicate batchId+orderType cart lines so availableKg is checked against the true combined quantity. */
export function mergeCartItems<T extends { batchId: string; qtyKg: number; orderType?: 'BULK' | 'SAMPLE' }>(
  items: T[]
): Array<{ batchId: string; qtyKg: number; orderType: 'BULK' | 'SAMPLE' }> {
  const merged = new Map<string, { batchId: string; qtyKg: number; orderType: 'BULK' | 'SAMPLE' }>();
  for (const raw of items) {
    if (!raw || typeof raw.batchId !== 'string' || !raw.batchId.trim()) {
      throw new Error('Item keranjang tidak valid');
    }
    const qty = sanitizeFiniteNumber(raw.qtyKg);
    if (qty === null || qty <= 0) {
      throw new Error(`Jumlah untuk batch ${raw.batchId} harus berupa angka positif yang valid`);
    }
    const orderType: 'BULK' | 'SAMPLE' = raw.orderType === 'SAMPLE' ? 'SAMPLE' : 'BULK';
    const key = `${raw.batchId.trim()}::${orderType}`;
    const prev = merged.get(key);
    if (prev) prev.qtyKg = Number((prev.qtyKg + qty).toFixed(3));
    else merged.set(key, { batchId: raw.batchId.trim(), qtyKg: qty, orderType });
  }
  return Array.from(merged.values());
}
