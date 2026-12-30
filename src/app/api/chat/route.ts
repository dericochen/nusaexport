import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { fetchUsdIdrRate } from '@/lib/agent';
import { getActiveSessionUser } from '@/lib/auth';
import { generateStoreLockedAiReply } from '@/lib/local-ai';
import {
  createNotification,
  getChatMessagesForUser,
  getDatabase,
  getUserById,
  insertChatMessageRow,
  markConversationReadInDb,
} from '@/lib/store';
import { canonicalThreadId, detectAndTranslateMessage, normalizeTargetLang } from '@/lib/translate';
import { checkRateLimit } from '@/lib/validation';
import type { ChatMessage } from '@/lib/types';

export async function GET(req: Request) {
  const auth = await getActiveSessionUser();
  if (auth.status !== 'OK') {
    return NextResponse.json({ error: auth.error }, { status: auth.httpStatus });
  }
  const user = auth.user;

  const partnerId = new URL(req.url).searchParams.get('partnerId') || '';
  const allMine = await getChatMessagesForUser(user.id);

  // Mark messages from selected partner as read regardless of role order (Buyer<->Seller OR Seller<->Seller)
  if (partnerId) {
    await markConversationReadInDb(user.id, partnerId);
    const nowIso = new Date().toISOString();
    for (const m of allMine) {
      const isPair =
        (m.buyerId === user.id && m.sellerId === partnerId) ||
        (m.buyerId === partnerId && m.sellerId === user.id);
      if (isPair && m.senderId !== user.id && !m.readByRecipientAt) {
        m.readByRecipientAt = nowIso;
      }
    }
  }

  const partnerIds = Array.from(
    new Set(allMine.map((m) => (m.buyerId === user.id ? m.sellerId : m.buyerId)))
  );
  if (partnerId && !partnerIds.includes(partnerId)) partnerIds.push(partnerId);
  const partnerUsers = await Promise.all(partnerIds.map((pid) => getUserById(pid)));
  const partnerMap = new Map(partnerUsers.filter(Boolean).map((u) => [u!.id, u!]));

  const threadMap = new Map<
    string,
    {
      partnerId: string;
      partnerName: string;
      partnerOrg: string;
      partnerLang: string;
      lastMessage: string;
      lastMessageTranslated?: string;
      lastAt: string;
      count: number;
      unreadCount: number;
    }
  >();

  for (const m of allMine) {
    const otherId = m.buyerId === user.id ? m.sellerId : m.buyerId;
    const other = partnerMap.get(otherId);
    const prev = threadMap.get(otherId);
    const isIncoming = m.senderId !== user.id;
    const isUnread = isIncoming && !m.readByRecipientAt ? 1 : 0;
    const fallbackName = isIncoming ? m.senderName : prev?.partnerName || 'Mitra NusaExport';
    threadMap.set(otherId, {
      partnerId: otherId,
      partnerName: other?.name || fallbackName,
      partnerOrg: other?.organization || '',
      partnerLang: other?.preferredLang || 'id',
      lastMessage: m.originalText,
      lastMessageTranslated: isIncoming && m.translatedText ? m.translatedText : undefined,
      lastAt: m.createdAt,
      count: (prev?.count || 0) + 1,
      unreadCount: (prev?.unreadCount || 0) + isUnread,
    });
  }

  const filtered = partnerId
    ? allMine.filter(
        (m) =>
          (m.buyerId === user.id && m.sellerId === partnerId) ||
          (m.buyerId === partnerId && m.sellerId === user.id)
      )
    : allMine;

  const activePartner = partnerId ? partnerMap.get(partnerId) : undefined;

  return NextResponse.json({
    myPreferredLang: user.preferredLang || 'id',
    activePartnerLang: activePartner?.preferredLang || 'id',
    activePartnerStoreHours: activePartner?.storeHours || null,
    activePartnerAiAutoReply: activePartner ? activePartner.aiAutoReply !== false : false,
    messages: filtered,
    threads: Array.from(threadMap.values()).sort((a, b) => b.lastAt.localeCompare(a.lastAt)),
  });
}

export async function POST(req: Request) {
  const auth = await getActiveSessionUser();
  if (auth.status !== 'OK') {
    return NextResponse.json({ error: auth.error }, { status: auth.httpStatus });
  }
  const sender = auth.user;

  const rl = checkRateLimit('chat_send', sender.id, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Terlalu banyak pesan. Tunggu sebentar.' }, { status: 429 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    partnerId?: string;
    recipientId?: string;
    batchId?: string;
    text?: string;
    targetLang?: string;
  };
  const text = String(body.text || '').trim().slice(0, 800);
  const partnerId = String(body.partnerId || body.recipientId || '').trim();
  if (!partnerId || text.length < 1) {
    return NextResponse.json({ error: 'Penerima dan isi pesan wajib diisi.' }, { status: 400 });
  }

  const db = await getDatabase();
  const partner = db.users.find((u) => u.id === partnerId) || (await getUserById(partnerId));
  if (!partner) {
    return NextResponse.json({ error: 'Akun tujuan tidak ditemukan.' }, { status: 404 });
  }
  if (partner.id === sender.id) {
    return NextResponse.json({ error: 'Tidak dapat mengirim pesan ke akun sendiri.' }, { status: 400 });
  }

  const { threadId, buyerId, sellerId } = canonicalThreadId(sender, partner);
  const recipientLang = body.targetLang
    ? normalizeTargetLang(body.targetLang)
    : partner.preferredLang === 'en'
    ? 'en'
    : 'id';

  const tr = await detectAndTranslateMessage(text, recipientLang);
  const msg: ChatMessage = {
    id: `msg-${crypto.randomBytes(5).toString('hex')}`,
    threadId,
    buyerId,
    sellerId,
    senderId: sender.id,
    senderName: sender.organization || sender.name,
    senderRole: sender.role,
    batchId: body.batchId ? String(body.batchId) : undefined,
    originalText: text,
    detectedLang: tr.detectedLang,
    translatedText: tr.translatedText,
    translatedToLang: tr.translatedToLang,
    translationEngine: tr.engine,
    isAiReply: false,
    readByRecipientAt: null,
    createdAt: new Date().toISOString(),
  };

  await insertChatMessageRow(msg, db);

  // Store-locked NusaAI Auto-Reply when a Buyer messages a Seller with AI assistant enabled
  let aiReplyMessage: ChatMessage | null = null;
  const senderIsBuyer = sender.role === 'buyer' || sender.role === 'exporter';
  const partnerIsSeller = partner.role === 'supplier' || partner.role === 'farmer';
  if (senderIsBuyer && partnerIsSeller && partner.aiAutoReply !== false) {
    try {
      const fx = await fetchUsdIdrRate();
      // STRICT STORE LOCK: pass ONLY this specific seller's products & vouchers
      const sellerOnlyBatches = db.processedBatches.filter((b) => b.supplierId === partner.id);
      const sellerOnlyVouchers = (db.vouchers || []).filter((v) => v.sellerId === partner.id);
      const aiRes = await generateStoreLockedAiReply({
        message: text,
        buyerLang: sender.preferredLang === 'en' ? 'en' : 'id',
        seller: partner,
        sellerBatches: sellerOnlyBatches,
        sellerVouchers: sellerOnlyVouchers,
        fxRate: fx.rate,
        activeBatchId: body.batchId ? String(body.batchId) : undefined,
      });

      if (aiRes.shouldReply && aiRes.replyText) {
        const replyCreatedAt = new Date(Date.now() + 250).toISOString();
        aiReplyMessage = {
          id: `msg-ai-${crypto.randomBytes(5).toString('hex')}`,
          threadId,
          buyerId,
          sellerId,
          senderId: partner.id,
          senderName: partner.organization || partner.name,
          senderRole: partner.role,
          batchId: body.batchId ? String(body.batchId) : undefined,
          originalText: aiRes.replyText,
          detectedLang: sender.preferredLang === 'en' ? 'en' : 'id',
          translatedText: aiRes.replyText,
          translatedToLang: sender.preferredLang === 'en' ? 'en' : 'id',
          translationEngine: aiRes.engine,
          isAiReply: true,
          readByRecipientAt: null,
          createdAt: replyCreatedAt,
        };
        await insertChatMessageRow(aiReplyMessage, db);

        if (aiRes.escalatedToHuman) {
          await createNotification({
            userId: partner.id,
            type: 'CHAT',
            title: `Butuh Balasan Penjual: ${sender.organization || sender.name}`,
            body: `NusaAI mengalihkan chat pembeli kepada Anda: "${text.slice(0, 90)}"`,
            href: `/dashboard?tab=chat&partnerId=${encodeURIComponent(sender.id)}`,
          });
        }
      }
    } catch (err) {
      console.error('[chat-nusaai] Store assistant failed non-fatally:', err);
    }
  }

  await createNotification({
    userId: partner.id,
    type: 'CHAT',
    title: `Pesan Baru dari ${sender.organization || sender.name}`,
    body: (tr.translatedText || text).slice(0, 120),
    href: `/dashboard?tab=chat&partnerId=${encodeURIComponent(sender.id)}`,
  });

  return NextResponse.json(
    {
      message: msg,
      aiReplyMessage,
      translationError: tr.error || null,
    },
    { status: 201 }
  );
}
