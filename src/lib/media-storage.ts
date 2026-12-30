import crypto from 'crypto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const gMedia = globalThis as unknown as { __nusaMediaSb?: SupabaseClient | null };

function getMediaSupabase(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  if (!gMedia.__nusaMediaSb) {
    gMedia.__nusaMediaSb = createClient(url, key, { auth: { persistSession: false } });
  }
  return gMedia.__nusaMediaSb;
}

export type MediaBucket = 'nusa-products' | 'nusa-proofs';

function parseImageDataUrl(dataUrl: string): { mime: string; ext: string; buffer: Buffer } | null {
  const match = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl.trim());
  if (!match) return null;
  const mime = match[1] === 'image/jpg' ? 'image/jpeg' : match[1];
  const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
  return { mime, ext, buffer: Buffer.from(match[2], 'base64') };
}

/**
 * Offloads base64 image uploads out of Postgres rows into Supabase Storage buckets.
 * - `nusa-products` (public): returns permanent CDN HTTPS URL.
 * - `nusa-proofs` (private): returns `storage://nusa-proofs/<path>`, served exclusively
 *   through authenticated `/api/orders/[id]/proof` route.
 * Falls back gracefully to the original data URL in local JSON mode or if storage upload fails.
 */
export async function offloadImageToStorage(
  dataUrl: string,
  bucket: MediaBucket,
  prefix: string
): Promise<string> {
  if (!dataUrl || !dataUrl.startsWith('data:image/')) return dataUrl;
  const sb = getMediaSupabase();
  if (!sb) return dataUrl;

  const parsed = parseImageDataUrl(dataUrl);
  if (!parsed) return dataUrl;

  const safePrefix = prefix.replace(/[^a-zA-Z0-9/_-]/g, '').slice(0, 60) || 'img';
  const filePath = `${safePrefix}/${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${parsed.ext}`;

  try {
    const { error } = await sb.storage.from(bucket).upload(filePath, parsed.buffer, {
      contentType: parsed.mime,
      upsert: false,
      cacheControl: bucket === 'nusa-products' ? '31536000' : '3600',
    });
    if (error) {
      console.error(`Supabase Storage upload warning (${bucket}):`, error.message);
      return dataUrl;
    }
    if (bucket === 'nusa-products') {
      const { data } = sb.storage.from(bucket).getPublicUrl(filePath);
      if (data?.publicUrl) return data.publicUrl;
    }
    return `storage://${bucket}/${filePath}`;
  } catch (err) {
    console.error('Supabase Storage upload exception:', err);
    return dataUrl;
  }
}

export async function downloadPrivateStorageImage(
  storageRef: string
): Promise<{ buffer: Buffer; mime: string } | null> {
  if (!storageRef.startsWith('storage://')) return null;
  const sb = getMediaSupabase();
  if (!sb) return null;
  const stripped = storageRef.slice('storage://'.length);
  const slashIdx = stripped.indexOf('/');
  if (slashIdx <= 0) return null;
  const bucket = stripped.slice(0, slashIdx);
  const path = stripped.slice(slashIdx + 1);
  try {
    const { data, error } = await sb.storage.from(bucket).download(path);
    if (error || !data) return null;
    const arrayBuf = await data.arrayBuffer();
    const ext = path.split('.').pop()?.toLowerCase();
    const mime =
      data.type ||
      (ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg');
    return { buffer: Buffer.from(arrayBuf), mime };
  } catch {
    return null;
  }
}
