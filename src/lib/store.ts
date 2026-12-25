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
const DB_FILE = path.join(DB_DIR, 'nusaexport-v3-db.json');

let memoryDb: NusaDatabase | null = null;
let supabaseClient: SupabaseClient | null | undefined;

export function getStorageMode(): 'supabase' | 'local' {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return url && key ? 'supabase' : 'local';
}

function getSupabase(): SupabaseClient | null {
  if (supabaseClient !== undefined) return supabaseClient;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  supabaseClient = url && key ? createClient(url, key, { auth: { persistSession: false } }) : null;
  return supabaseClient;
}

function readLocal(): NusaDatabase {
  if (memoryDb) return memoryDb;
  try {
    if (fs.existsSync(DB_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8')) as NusaDatabase;
      if (Array.isArray(parsed.users) && parsed.users.some((u) => u.username === 'adminkopi123')) {
        memoryDb = parsed;
        return memoryDb;
      }
    }
  } catch {
    // Re-seed if local file is stale/corrupt
  }
  memoryDb = createSeedData();
  writeLocal(memoryDb);
  return memoryDb;
}

function writeLocal(db: NusaDatabase): void {
  memoryDb = db;
  try {
    if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf-8');
  } catch {
    // Serverless read-only filesystem fallback keeps memoryDb active
  }
}

export async function getDatabase(): Promise<NusaDatabase> {
  const sb = getSupabase();
  if (!sb) return readLocal();

  const [uRes, pRes, hlRes, pbRes, linkRes, poRes, runRes] = await Promise.all([
    sb.from('nusa_users').select('*').order('created_at', { ascending: true }),
    sb.from('partnerships').select('*').order('created_at', { ascending: false }),
    sb.from('harvest_lots').select('*').order('harvested_at', { ascending: false }),
    sb.from('processed_batches').select('*').order('created_at', { ascending: false }),
    sb.from('batch_harvest_links').select('*'),
    sb.from('purchase_orders').select('*').order('created_at', { ascending: false }),
    sb.from('agent_runs').select('*').order('created_at', { ascending: false }),
  ]);

  if (uRes.error || pRes.error || hlRes.error || pbRes.error || poRes.error || runRes.error) {
    return readLocal();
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
    status: r.status,
    harvestedAt: r.harvested_at,
  }));

  const processedBatches: ProcessedBatch[] = (pbRes.data || []).map((r) => ({
    id: r.id,
    code: r.code,
    supplierId: r.supplier_id,
    processorName: r.processor_name,
    region: r.region,
    variety: r.variety,
    processMethod: r.process_method,
    readyKg: Number(r.ready_kg),
    availableKg: Number(r.available_kg),
    minOrderKg: Number(r.min_order_kg || 25),
    moisturePct: Number(r.moisture_pct),
    cuppingScore: Number(r.cupping_score),
    unitPriceUsd: Number(r.unit_price_usd),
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
    complianceStatus: r.compliance_status,
    hsCode: r.hs_code,
    requiredDocs: r.required_docs || [],
    status: r.status,
    escrowStatus: r.escrow_status || 'UNPAID',
    shipmentStage: r.shipment_stage || 'PENDING',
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

  return { users, partnerships, harvestLots, processedBatches, purchaseOrders, agentRuns };
}

export async function saveDatabase(db: NusaDatabase): Promise<void> {
  writeLocal(db);
  const sb = getSupabase();
  if (!sb) return;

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
        verified: u.verified,
        verification_status: u.verificationStatus,
        created_at: u.createdAt,
      }))
    );
    if (error) console.error('Supabase upsert nusa_users failed:', error.message);
  }

  if (db.partnerships.length) {
    await sb.from('partnerships').upsert(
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
  }

  if (db.harvestLots.length) {
    await sb.from('harvest_lots').upsert(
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
        status: h.status,
        harvested_at: h.harvestedAt,
      }))
    );
  }

  if (db.processedBatches.length) {
    await sb.from('processed_batches').upsert(
      db.processedBatches.map((b) => ({
        id: b.id,
        code: b.code,
        supplier_id: b.supplierId,
        processor_name: b.processorName,
        region: b.region,
        variety: b.variety,
        process_method: b.processMethod,
        ready_kg: b.readyKg,
        available_kg: b.availableKg,
        min_order_kg: b.minOrderKg,
        moisture_pct: b.moisturePct,
        cupping_score: b.cuppingScore,
        unit_price_usd: b.unitPriceUsd,
        wholesale_tiers: b.wholesaleTiers,
        featured: b.featured,
        verified_listing: b.verifiedListing,
        image_url: b.imageUrl,
        status: b.status,
        created_at: b.createdAt,
      }))
    );
    const links = db.processedBatches.flatMap((b) =>
      b.links.map((l) => ({
        batch_id: b.id,
        harvest_lot_id: l.harvestLotId,
        farmer_id: l.farmerId,
        allocated_kg: l.allocatedKg,
      }))
    );
    if (links.length) await sb.from('batch_harvest_links').upsert(links);
  }

  if (db.purchaseOrders.length) {
    await sb.from('purchase_orders').upsert(
      db.purchaseOrders.map((p) => ({
        id: p.id,
        po_number: p.poNumber,
        exporter_id: p.exporterId,
        exporter_name: p.exporterName,
        buyer_name: p.buyerName,
        order_channel: p.orderChannel,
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
        compliance_status: p.complianceStatus,
        hs_code: p.hsCode,
        required_docs: p.requiredDocs,
        status: p.status,
        escrow_status: p.escrowStatus || 'UNPAID',
        shipment_stage: p.shipmentStage || 'PENDING',
        exporter_approved_at: p.exporterApprovedAt,
        all_suppliers_approved_at: p.allSuppliersApprovedAt,
        exported_at: p.exportedAt,
        sha256_hash: p.sha256Hash,
        webhook_status: p.webhookStatus,
        note: p.note,
        created_at: p.createdAt,
      }))
    );
  }

  if (db.agentRuns.length) {
    await sb.from('agent_runs').upsert(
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
  }
}
