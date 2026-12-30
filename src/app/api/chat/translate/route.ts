import { NextResponse } from 'next/server';
import { getActiveSessionUser } from '@/lib/auth';
import { getChatMessagesForUser, updateChatMessageTranslationInDb } from '@/lib/store';
import { detectAndTranslateMessage, normalizeTargetLang, type TranslationResult } from '@/lib/translate';
import { checkRateLimit } from '@/lib/validation';

/**
 * On-demand live chat message translation & retry endpoint.
 * - Strictly enforces thread membership (only buyer/seller in the thread can translate its messages).
 * - Supports 10 international trade languages (id, en, de, ja, ar, fr, zh, ko, nl, es).
 * - Persists recipient translations back to DB so re-opening threads is instant.
 */
export async function POST(req: Request) {
  const auth = await getActiveSessionUser();
  if (auth.status !== 'OK') {
    return NextResponse.json({ error: auth.error }, { status: auth.httpStatus });
  }
  const user = auth.user;

  const rl = checkRateLimit('chat_translate', user.id, 45, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Terlalu banyak permintaan terjemahan. Tunggu sebentar lalu coba lagi.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
    );
  }

  const body = (await req.json().catch(() => ({}))) as {
    messageIds?: string[];
    messageId?: string;
    targetLang?: string;
    force?: boolean;
  };

  const rawIds = Array.isArray(body.messageIds)
    ? body.messageIds
    : body.messageId
    ? [body.messageId]
    : [];
  const requestedIds = Array.from(
    new Set(rawIds.map((id) => String(id || '').trim()).filter(Boolean))
  ).slice(0, 20);

  if (requestedIds.length === 0) {
    return NextResponse.json({ error: 'Pilih minimal satu pesan untuk diterjemahkan.' }, { status: 400 });
  }

  const targetLang = normalizeTargetLang(body.targetLang || user.preferredLang || 'id');
  const force = Boolean(body.force);

  // Authorization: only fetch messages belonging to this authenticated user
  const myMessages = await getChatMessagesForUser(user.id);
  const byId = new Map(myMessages.map((m) => [m.id, m]));

  const allowedMessages = requestedIds
    .map((id) => byId.get(id))
    .filter((m): m is NonNullable<typeof m> => Boolean(m));

  if (allowedMessages.length === 0) {
    return NextResponse.json({ error: 'Pesan tidak ditemukan atau tidak memiliki akses.' }, { status: 404 });
  }

  const translations: Record<string, TranslationResult> = {};
  let errorCount = 0;

  // Bounded concurrency (4 at a time) so batch translation is fast and never triggers burst rate limits
  const BATCH_SIZE = 4;
  for (let i = 0; i < allowedMessages.length; i += BATCH_SIZE) {
    const chunk = allowedMessages.slice(i, i + BATCH_SIZE);
    await Promise.all(
      chunk.map(async (msg) => {
        const alreadyTranslated =
          !force &&
          msg.translatedText &&
          msg.translatedToLang === targetLang &&
          msg.translationEngine &&
          msg.translationEngine !== 'passthrough';

        if (alreadyTranslated) {
          translations[msg.id] = {
            detectedLang: msg.detectedLang || 'auto',
            translatedText: msg.translatedText!,
            translatedToLang: targetLang,
            engine: msg.translationEngine!,
          };
          return;
        }

        const tr = await detectAndTranslateMessage(msg.originalText, targetLang);
        translations[msg.id] = tr;
        if (tr.error) errorCount += 1;

        // Persist updated translation cache in DB when recipient translates or when retrying a failed passthrough
        const shouldPersist =
          tr.engine !== 'passthrough' &&
          (msg.senderId !== user.id || msg.translationEngine === 'passthrough' || !msg.translatedText);

        if (shouldPersist) {
          await updateChatMessageTranslationInDb(msg.id, {
            detectedLang: tr.detectedLang,
            translatedText: tr.translatedText,
            translatedToLang: tr.translatedToLang,
            translationEngine: tr.engine,
          });
        }
      })
    );
  }

  return NextResponse.json({
    targetLang,
    translations,
    partialError: errorCount > 0 && errorCount < allowedMessages.length,
    error:
      errorCount === allowedMessages.length
        ? Object.values(translations).find((t) => t.error)?.error || 'Gagal menerjemahkan pesan.'
        : null,
  });
}
