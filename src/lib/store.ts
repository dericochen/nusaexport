import fs from 'fs';
import path from 'path';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { createSeedData } from './seed';
import type {
  AgentRun,
  HarvestLot,
  NusaDatabase,
  Partnership,
  ProcessedBatch,
  PurchaseOrder,
  UserAccount,
} from './types';

const DB_DIR = path.join(process.cwd(), '.data');
const DB_FILE = path.join(DB_DIR, 'nusaexport-v5-db.json');

const globalForDb = globalThis as unknown as {
  __nusaMemoryDb?: NusaDatabase | null;
};

let supabaseClient: SupabaseClient | null | undefined;

export function getStorageMode(): 'supabase' | 'local' {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && serviceKey ? 'supabase' : 'local';
}

function getSupabase(): SupabaseClient | null {
  if (supabaseClient !== undefined) return supabaseClient;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  supabaseClient = url && serviceKey ? createClient(url, serviceKey, { auth: { persistSession: false } }) : null;
  return supabaseClient;
}

function readLocal(): NusaDatabase {
  if (globalForDb.__nusaMemoryDb) return globalForDb.__nusaMemoryDb;
  try {
    if (fs.existsSync(DB_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8')) as NusaDatabase;
      if (Array.isArray(parsed.users) && parsed.users.some((u) => u.username === 'adminkopi123')) {
        globalForDb.__nusaMemoryDb = parsed;
        return globalForDb.__nusaMemoryDb;
      }
    }
  } catch {
    // Re-seed if local file is stale/corrupt
  }
  globalForDb.__nusaMemoryDb = createSeedData();
  writeLocal(globalForDb.__nusaMemoryDb);
  return globalForDb.__nusaMemoryDb;
}

function writeLocal(db: NusaDatabase): void {
  globalForDb.__nusaMemoryDb = db;
  try {
    if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf-8');
  } catch {
    // Serverless read-only filesystem fallback keeps globalForDb.__nusaMemoryDb active
  }
}

export async function getDatabase(): Promise<NusaDatabase> {
  const sb = getSupabase();
  if (!sb) return readLocal();

  const [uRes, pRes, hlRes, pbRes, linkRes, poRes, runRes, vchRes, chatRes, revRes, ctrRes] = await Promise.all([
    sb.from('nusa_users').select('*').order('created_at', { ascending: true }),
    sb.from('partnerships').select('*').order('created_at', { ascending: false }),
    sb.from('harvest_lots').select('*').order('harvested_at', { ascending: false }),
    sb.from('processed_batches').select('*').order('created_at', { ascending: false }),
    sb.from('batch_harvest_links').select('*'),
    sb.from('purchase_orders').select('*').order('created_at', { ascending: false }),
    sb.from('agent_runs').select('*').order('created_at', { ascending: false }),
    sb.from('vouchers').select('*').order('created_at', { ascending: false }),
    sb.from('chat_messages').select('*').order('created_at', { ascending: true }),
    sb.from('product_reviews').select('*').order('created_at', { ascending: false }),
    sb.from('supply_contracts').select('*').order('created_at', { ascending: false }),
  ]);

  if (uRes.error || pRes.error || hlRes.error || pbRes.error || poRes.error || runRes.error) {
    console.error('Supabase read error:', {
      users: uRes.error?.message,
      partnerships: pRes.error?.message,
      harvestLots: hlRes.error?.message,
      processedBatches: pbRes.error?.message,
      purchaseOrders: poRes.error?.message,
      agentRuns: runRes.error?.message,
    });
    throw new Error('Gagal membaca database Supabase. Silakan coba beberapa saat lagi.');
  }

  if ((uRes.data || []).length === 0) {
    const seed = createSeedData();
    await saveDatabase(seed);
    return seed;
  }

  const linksByBatch = new Map<string, { harvestLotId: string; farmerId: string; allocatedKg: number }[]>();
  for (const row of linkRes.data || []) {
    const arr = linksByBatch.get(row.batch_id) || [];
    arr.push({
      harvestLotId: row.harvest_lot_id,
      farmerId: row.farmer_id,
      allocatedKg: Number(row.allocated_kg),
    });
    linksByBatch.set(row.batch_id, arr);
  }

  const users: UserAccount[] = (uRes.data || []).map((r) => ({
    id: r.id,
    username: r.username || r.email.split('@')[0],
    email: r.email,
    passwordHash: r.password_hash,
    name: r.name,
    organization: r.organization,
    role: r.role,
    region: r.region,
    bio: r.bio || '',
    phone: r.phone || undefined,
    businessAddress: r.business_address || undefined,
    npwp: r.npwp || undefined,
    nib: r.nib || undefined,
    bankName: r.bank_name || undefined,
    bankAccountNo: r.bank_account_no || undefined,
    bankAccountName: r.bank_account_name || undefined,
    preferredLang: r.preferred_lang === 'en' ? 'en' : 'id',
    useConsolidatorLicense: Boolean(r.use_consolidator_license),
    savedAddresses: Array.isArray(r.saved_addresses) ? r.saved_addresses : [],
    emailVerified: Boolean(r.email_verified),
    verified: Boolean(r.verified),
    verificationStatus: r.verification_status || (r.verified ? 'VERIFIED' : 'NEW'),
    createdAt: r.created_at,
  }));

  const partnerships: Partnership[] = (pRes.data || []).map((r) => ({
    id: r.id,
    type: r.type,
    applicantId: r.applicant_id,
    targetId: r.target_id,
    initiatedBy: r.initiated_by,
    status: r.status,
    pitch: r.pitch || '',
    proposedRate: r.proposed_rate || '',
    createdAt: r.created_at,
    decidedAt: r.decided_at,
  }));

  const harvestLots: HarvestLot[] = (hlRes.data || []).map((r) => ({
    id: r.id,
    code: r.code,
    farmerId: r.farmer_id,
    farmerName: r.farmer_name,
    cooperative: r.cooperative,
    region: r.region,
    variety: r.variety,
    weightKg: Number(r.weight_kg),
    moisturePct: Number(r.moisture_pct),
    farmGateIdrPerKg: Number(r.farm_gate_idr_per_kg),
    latitude: Number(r.latitude),
    longitude: Number(r.longitude),
    eudrVerified: Boolean(r.eudr_verified),
    geoJsonName: r.geojson_name || undefined,
    geoJsonSnippet: r.geojson_snippet || undefined,
    status: r.status,
    harvestedAt: r.harvested_at,
  }));

  const processedBatches: ProcessedBatch[] = (pbRes.data || []).map((r) => ({
    id: r.id,
    code: r.code,
    supplierId: r.supplier_id,
    processorName: r.processor_name,
    province: r.province || undefined,
    region: r.region,
    variety: r.variety,
    processMethod: r.process_method,
    readyKg: Number(r.ready_kg),
    availableKg: Number(r.available_kg),
    minOrderKg: Number(r.min_order_kg || 25),
    moisturePct: Number(r.moisture_pct),
    cuppingScore: Number(r.cupping_score),
    unitPriceUsd: Number(r.unit_price_usd),
    samplePriceUsd: r.sample_price_usd ? Number(r.sample_price_usd) : undefined,
    tastingNotes: r.tasting_notes || undefined,
    screenSize: r.screen_size || undefined,
    defectGrade: r.defect_grade || undefined,
    certificateName: r.certificate_name || undefined,
    wholesaleTiers: r.wholesale_tiers || [],
    featured: Boolean(r.featured),
    verifiedListing: r.verified_listing !== false,
    imageUrl: r.image_url || '/images/slide-mill.jpg',
    status: r.status,
    links: linksByBatch.get(r.id) || [],
    createdAt: r.created_at,
  }));

  const purchaseOrders: PurchaseOrder[] = (poRes.data || []).map((r) => ({
    id: r.id,
    poNumber: r.po_number,
    exporterId: r.exporter_id,
    exporterName: r.exporter_name,
    buyerName: r.buyer_name,
    orderChannel: r.order_channel || 'AGENT_B2B',
    orderType: r.order_type || 'BULK',
    destinationCountry: r.destination_country,
    incoterms: r.incoterms,
    variety: r.variety,
    requestedKg: Number(r.requested_kg),
    allocatedKg: Number(r.allocated_kg),
    allocations: r.allocations || [],
    unitPriceUsd: Number(r.unit_price_usd),
    fxRateIdr: Number(r.fx_rate_idr),
    totalUsd: Number(r.total_usd),
    totalIdr: Number(r.total_idr),
    logisticsBreakdown: r.logistics_breakdown || undefined,
    shippingAddress: r.shipping_address || undefined,
    shipmentMeta: r.shipment_meta || undefined,
    auditEvents: r.audit_events || [],
    complianceStatus: r.compliance_status,
    hsCode: r.hs_code,
    requiredDocs: r.required_docs || [],
    status: r.status,
    escrowStatus: r.escrow_status || 'UNPAID',
    shipmentStage: r.shipment_stage || 'PENDING',
    paymentStatus: r.payment_status || 'UNPAID',
    paymentProof: r.payment_proof || undefined,
    dispute: r.dispute || undefined,
    voucherCode: r.voucher_code || undefined,
    voucherDiscountUsd: r.voucher_discount_usd ? Number(r.voucher_discount_usd) : undefined,
    contractId: r.contract_id || undefined,
    cancelledAt: r.cancelled_at || null,
    cancelReason: r.cancel_reason || undefined,
    reviewedAt: r.reviewed_at || null,
    exporterApprovedAt: r.exporter_approved_at,
    allSuppliersApprovedAt: r.all_suppliers_approved_at,
    exportedAt: r.exported_at,
    sha256Hash: r.sha256_hash,
    webhookStatus: r.webhook_status,
    note: r.note || '',
    createdAt: r.created_at,
  }));

  const agentRuns: AgentRun[] = (runRes.data || []).map((r) => ({
    id: r.id,
    exporterId: r.exporter_id,
    aiEngine: r.ai_engine || 'deterministic-fallback',
    goal: r.goal,
    selectedSupplierIds: r.selected_supplier_ids || [],
    parsedIntent: r.parsed_intent,
    summary: r.summary,
    status: r.status,
    poId: r.po_id,
    steps: r.steps || [],
    createdAt: r.created_at,
  }));

  if (vchRes.error || chatRes.error || revRes.error || ctrRes.error) {
    console.error('Supabase secondary table read error:', {
      vouchers: vchRes.error?.message,
      chatMessages: chatRes.error?.message,
      reviews: revRes.error?.message,
      contracts: ctrRes.error?.message,
    });
    throw new Error('Gagal memuat data transaksi tambahan dari database.');
  }
  return {
    users,
    partnerships,
    harvestLots,
    processedBatches,
    purchaseOrders,
    agentRuns,
    vouchers: (vchRes.data || []).map((v) => ({
      id: v.id,
      code: v.code,
      sellerId: v.seller_id,
      sellerName: v.seller_name,
      description: v.description || '',
      discountType: v.discount_type,
      discountValue: Number(v.discount_value),
      minQtyKg: v.min_qty_kg ? Number(v.min_qty_kg) : undefined,
      maxUses: Number(v.max_uses),
      maxUsers: Number(v.max_users),
      usedCount: Number(v.used_count),
      redeemedUserIds: v.redeemed_user_ids || [],
      expiresAt: v.expires_at,
      active: Boolean(v.active),
      createdAt: v.created_at,
    })),
    chatMessages: (chatRes.data || []).map((m) => ({
      id: m.id,
      threadId: m.thread_id,
      buyerId: m.buyer_id,
      sellerId: m.seller_id,
      senderId: m.sender_id,
      senderName: m.sender_name,
      senderRole: m.sender_role,
      batchId: m.batch_id || undefined,
      originalText: m.original_text,
      detectedLang: m.detected_lang || 'id',
      translatedText: m.translated_text || undefined,
      translatedToLang: m.translated_to_lang || undefined,
      translationEngine: m.translation_engine || undefined,
      createdAt: m.created_at,
    })),
    reviews: (revRes.data || []).map((r) => ({
      id: r.id,
      orderId: r.order_id,
      batchId: r.batch_id,
      sellerId: r.seller_id,
      buyerId: r.buyer_id,
      buyerName: r.buyer_name,
      rating: Number(r.rating),
      comment: r.comment || '',
      createdAt: r.created_at,
    })),
    contracts: (ctrRes.data || []).map((c) => ({
      id: c.id,
      contractNumber: c.contract_number,
      batchId: c.batch_id,
      batchCode: c.batch_code,
      batchTitle: c.batch_title,
      buyerId: c.buyer_id,
      buyerName: c.buyer_name,
      sellerId: c.seller_id,
      sellerName: c.seller_name,
      initiatedBy: c.initiated_by,
      fixedUnitPriceUsd: Number(c.fixed_unit_price_usd),
      committedKgPerYear: Number(c.committed_kg_per_year),
      fulfilledKg: c.fulfilled_kg ? Number(c.fulfilled_kg) : 0,
      startDate: c.start_date,
      endDate: c.end_date,
      terms: c.terms || '',
      status: c.status,
      buyerApprovedAt: c.buyer_approved_at,
      sellerApprovedAt: c.seller_approved_at,
      createdAt: c.created_at,
      updatedAt: c.updated_at,
    })),
  };
}

export async function saveDatabase(db: NusaDatabase): Promise<void> {
  const sb = getSupabase();
  if (!sb) {
    writeLocal(db);
    return;
  }

  const throwIfErr = (table: string, error: { message: string } | null) => {
    if (error) {
      console.error(`Supabase upsert ${table} failed:`, error.message);
      throw new Error(`Gagal menyimpan data ${table}: ${error.message}`);
    }
  };
  const logErr = throwIfErr;

  if (db.users.length) {
    const { error } = await sb.from('nusa_users').upsert(
      db.users.map((u) => ({
        id: u.id,
        username: u.username,
        email: u.email,
        password_hash: u.passwordHash,
        name: u.name,
        organization: u.organization,
        role: u.role,
        region: u.region,
        bio: u.bio,
        phone: u.phone || null,
        business_address: u.businessAddress || null,
        npwp: u.npwp || null,
        nib: u.nib || null,
        bank_name: u.bankName || null,
        bank_account_no: u.bankAccountNo || null,
        bank_account_name: u.bankAccountName || null,
        preferred_lang: u.preferredLang === 'en' ? 'en' : 'id',
        use_consolidator_license: Boolean(u.useConsolidatorLicense),
        saved_addresses: u.savedAddresses || [],
        email_verified: Boolean(u.emailVerified),
        verified: u.verified,
        verification_status: u.verificationStatus,
        created_at: u.createdAt,
      }))
    );
    logErr('nusa_users', error);
  }

  if (db.partnerships.length) {
    const { error } = await sb.from('partnerships').upsert(
      db.partnerships.map((p) => ({
        id: p.id,
        type: p.type,
        applicant_id: p.applicantId,
        target_id: p.targetId,
        initiated_by: p.initiatedBy,
        status: p.status,
        pitch: p.pitch,
        proposed_rate: p.proposedRate,
        created_at: p.createdAt,
        decided_at: p.decidedAt,
      }))
    );
    logErr('partnerships', error);
  }

  if (db.harvestLots.length) {
    const { error } = await sb.from('harvest_lots').upsert(
      db.harvestLots.map((h) => ({
        id: h.id,
        code: h.code,
        farmer_id: h.farmerId,
        farmer_name: h.farmerName,
        cooperative: h.cooperative,
        region: h.region,
        variety: h.variety,
        weight_kg: h.weightKg,
        moisture_pct: h.moisturePct,
        farm_gate_idr_per_kg: h.farmGateIdrPerKg,
        latitude: h.latitude,
        longitude: h.longitude,
        eudr_verified: h.eudrVerified,
        geojson_name: h.geoJsonName || null,
        geojson_snippet: h.geoJsonSnippet || null,
        status: h.status,
        harvested_at: h.harvestedAt,
      }))
    );
    logErr('harvest_lots', error);
  }

  if (db.processedBatches.length) {
    const { error } = await sb.from('processed_batches').upsert(
      db.processedBatches.map((b) => ({
        id: b.id,
        code: b.code,
        supplier_id: b.supplierId,
        processor_name: b.processorName,
        province: b.province || null,
        region: b.region,
        variety: b.variety,
        process_method: b.processMethod,
        ready_kg: b.readyKg,
        available_kg: b.availableKg,
        min_order_kg: b.minOrderKg,
        moisture_pct: b.moisturePct,
        cupping_score: b.cuppingScore,
        unit_price_usd: b.unitPriceUsd,
        sample_price_usd: b.samplePriceUsd || null,
        tasting_notes: b.tastingNotes || null,
        screen_size: b.screenSize || null,
        defect_grade: b.defectGrade || null,
        certificate_name: b.certificateName || null,
        wholesale_tiers: b.wholesaleTiers,
        featured: b.featured,
        verified_listing: b.verifiedListing,
        image_url: b.imageUrl,
        status: b.status,
        created_at: b.createdAt,
      }))
    );
    logErr('processed_batches', error);

    const links = db.processedBatches.flatMap((b) =>
      b.links.map((l) => ({
        batch_id: b.id,
        harvest_lot_id: l.harvestLotId,
        farmer_id: l.farmerId,
        allocated_kg: l.allocatedKg,
      }))
    );
    if (links.length) {
      const linkErr = await sb.from('batch_harvest_links').upsert(links);
      logErr('batch_harvest_links', linkErr.error);
    }
  }

  if (db.purchaseOrders.length) {
    const { error } = await sb.from('purchase_orders').upsert(
      db.purchaseOrders.map((p) => ({
        id: p.id,
        po_number: p.poNumber,
        exporter_id: p.exporterId,
        exporter_name: p.exporterName,
        buyer_name: p.buyerName,
        order_channel: p.orderChannel,
        order_type: p.orderType || 'BULK',
        destination_country: p.destinationCountry,
        incoterms: p.incoterms,
        variety: p.variety,
        requested_kg: p.requestedKg,
        allocated_kg: p.allocatedKg,
        allocations: p.allocations,
        unit_price_usd: p.unitPriceUsd,
        fx_rate_idr: p.fxRateIdr,
        total_usd: p.totalUsd,
        total_idr: p.totalIdr,
        logistics_breakdown: p.logisticsBreakdown || null,
        shipping_address: p.shippingAddress || null,
        shipment_meta: p.shipmentMeta || null,
        audit_events: p.auditEvents || [],
        compliance_status: p.complianceStatus,
        hs_code: p.hsCode,
        required_docs: p.requiredDocs,
        status: p.status,
        escrow_status: p.escrowStatus || 'UNPAID',
        shipment_stage: p.shipmentStage || 'PENDING',
        payment_status: p.paymentStatus || 'UNPAID',
        payment_proof: p.paymentProof || null,
        dispute: p.dispute || null,
        voucher_code: p.voucherCode || null,
        voucher_discount_usd: p.voucherDiscountUsd ?? null,
        contract_id: p.contractId || null,
        cancelled_at: p.cancelledAt || null,
        cancel_reason: p.cancelReason || null,
        reviewed_at: p.reviewedAt || null,
        exporter_approved_at: p.exporterApprovedAt,
        all_suppliers_approved_at: p.allSuppliersApprovedAt,
        exported_at: p.exportedAt,
        sha256_hash: p.sha256Hash,
        webhook_status: p.webhookStatus,
        note: p.note,
        created_at: p.createdAt,
      }))
    );
    logErr('purchase_orders', error);
  }

  if (db.agentRuns.length) {
    const { error } = await sb.from('agent_runs').upsert(
      db.agentRuns.map((r) => ({
        id: r.id,
        exporter_id: r.exporterId,
        ai_engine: r.aiEngine || 'deterministic-fallback',
        goal: r.goal,
        selected_supplier_ids: r.selectedSupplierIds,
        parsed_intent: r.parsedIntent,
        summary: r.summary,
        status: r.status,
        po_id: r.poId,
        steps: r.steps,
        created_at: r.createdAt,
      }))
    );
    logErr('agent_runs', error);
  }

  if (db.vouchers?.length) {
    const { error } = await sb.from('vouchers').upsert(
      db.vouchers.map((v) => ({
        id: v.id,
        code: v.code,
        seller_id: v.sellerId,
        seller_name: v.sellerName,
        description: v.description,
        discount_type: v.discountType,
        discount_value: v.discountValue,
        min_qty_kg: v.minQtyKg ?? null,
        max_uses: v.maxUses,
        max_users: v.maxUsers,
        used_count: v.usedCount,
        redeemed_user_ids: v.redeemedUserIds,
        expires_at: v.expiresAt,
        active: v.active,
        created_at: v.createdAt,
      }))
    );
    logErr('vouchers', error);
  }

  if (db.chatMessages?.length) {
    const { error } = await sb.from('chat_messages').upsert(
      db.chatMessages.map((m) => ({
        id: m.id,
        thread_id: m.threadId,
        buyer_id: m.buyerId,
        seller_id: m.sellerId,
        sender_id: m.senderId,
        sender_name: m.senderName,
        sender_role: m.senderRole,
        batch_id: m.batchId || null,
        original_text: m.originalText,
        detected_lang: m.detectedLang,
        translated_text: m.translatedText || null,
        translated_to_lang: m.translatedToLang || null,
        translation_engine: m.translationEngine || null,
        created_at: m.createdAt,
      }))
    );
    logErr('chat_messages', error);
  }

  if (db.reviews?.length) {
    const { error } = await sb.from('product_reviews').upsert(
      db.reviews.map((r) => ({
        id: r.id,
        order_id: r.orderId,
        batch_id: r.batchId,
        seller_id: r.sellerId,
        buyer_id: r.buyerId,
        buyer_name: r.buyerName,
        rating: r.rating,
        comment: r.comment,
        created_at: r.createdAt,
      }))
    );
    logErr('product_reviews', error);
  }

  if (db.contracts?.length) {
    const { error } = await sb.from('supply_contracts').upsert(
      db.contracts.map((c) => ({
        id: c.id,
        contract_number: c.contractNumber,
        batch_id: c.batchId,
        batch_code: c.batchCode,
        batch_title: c.batchTitle,
        buyer_id: c.buyerId,
        buyer_name: c.buyerName,
        seller_id: c.sellerId,
        seller_name: c.sellerName,
        initiated_by: c.initiatedBy,
        fixed_unit_price_usd: c.fixedUnitPriceUsd,
        committed_kg_per_year: c.committedKgPerYear,
        fulfilled_kg: c.fulfilledKg ?? 0,
        start_date: c.startDate,
        end_date: c.endDate,
        terms: c.terms,
        status: c.status,
        buyer_approved_at: c.buyerApprovedAt,
        seller_approved_at: c.sellerApprovedAt,
        created_at: c.createdAt,
        updated_at: c.updatedAt,
      }))
    );
    logErr('supply_contracts', error);
  }
}

export async function deleteHarvestLotRow(id: string): Promise<void> {
  const sb = getSupabase();
  if (!sb) return;
  const { error } = await sb.from('harvest_lots').delete().eq('id', id);
  if (error) throw new Error(`Gagal menghapus lot panen: ${error.message}`);
}

export async function deleteBatchRow(id: string): Promise<void> {
  const sb = getSupabase();
  if (!sb) return;
  const { error } = await sb.from('processed_batches').delete().eq('id', id);
  if (error) throw new Error(`Gagal menghapus batch: ${error.message}`);
}

export async function deleteVoucherRow(id: string): Promise<void> {
  const sb = getSupabase();
  if (!sb) return;
  const { error } = await sb.from('vouchers').delete().eq('id', id);
  if (error) throw new Error(`Gagal menghapus voucher: ${error.message}`);
}

export async function redeemVoucherInDb(
  code: string,
  userId: string
): Promise<{
  ok: boolean;
  error?: string;
  voucher?: {
    id: string;
    code: string;
    sellerId: string;
    discountType: 'PERCENT' | 'FIXED_USD';
    discountValue: number;
    minQtyKg?: number;
  };
} | null> {
  const sb = getSupabase();
  if (!sb) return null; // Local fallback handled by caller
  const { data, error } = await sb.rpc('redeem_voucher_atomic', {
    p_code: code.trim().toUpperCase(),
    p_user_id: userId,
  });
  if (error) throw new Error(`Gagal memverifikasi kuota voucher: ${error.message}`);
  const row = Array.isArray(data) ? data[0] : data;
  if (!row || !row.ok) {
    return { ok: false, error: row?.error_msg || 'Voucher tidak dapat digunakan.' };
  }
  return {
    ok: true,
    voucher: {
      id: row.id,
      code: row.code,
      sellerId: row.seller_id,
      discountType: row.discount_type === 'FIXED_USD' ? 'FIXED_USD' : 'PERCENT',
      discountValue: Number(row.discount_value),
      minQtyKg: row.min_qty_kg ? Number(row.min_qty_kg) : undefined,
    },
  };
}

export async function adjustBatchStockInDb(
  batchId: string,
  deltaKg: number
): Promise<{ ok: boolean; availableKg: number } | null> {
  const sb = getSupabase();
  if (!sb) return null;
  const { data, error } = await sb.rpc('adjust_batch_stock_atomic', {
    p_batch_id: batchId,
    p_delta: deltaKg,
  });
  if (error) throw new Error(`Gagal memperbarui stok batch: ${error.message}`);
  const row = Array.isArray(data) ? data[0] : data;
  return { ok: Boolean(row?.ok), availableKg: Number(row?.available_kg ?? 0) };
}

export interface WebhookEventRow {
  id: string;
  receivedAt: string;
  event: string;
  poNumber: string;
  digest: string;
}

const localWebhookEvents: WebhookEventRow[] = [];

export async function saveWebhookEvent(entry: WebhookEventRow): Promise<void> {
  const sb = getSupabase();
  if (!sb) {
    localWebhookEvents.unshift(entry);
    if (localWebhookEvents.length > 50) localWebhookEvents.length = 50;
    return;
  }
  const { error } = await sb.from('webhook_events').insert({
    id: entry.id,
    received_at: entry.receivedAt,
    event: entry.event,
    po_number: entry.poNumber,
    digest: entry.digest,
  });
  if (error) throw new Error(`Gagal menyimpan webhook event: ${error.message}`);
}

export async function getWebhookEvents(limit = 20): Promise<WebhookEventRow[]> {
  const sb = getSupabase();
  if (!sb) return localWebhookEvents.slice(0, limit);
  const { data, error } = await sb
    .from('webhook_events')
    .select('*')
    .order('received_at', { ascending: false })
    .limit(limit);
  if (error) throw new Error(`Gagal memuat webhook event: ${error.message}`);
  return (data || []).map((r) => ({
    id: r.id,
    receivedAt: r.received_at,
    event: r.event,
    poNumber: r.po_number,
    digest: r.digest || '',
  }));
}
