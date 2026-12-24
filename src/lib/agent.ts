import crypto from 'crypto';
import type {
  AgentRun,
  AgentStep,
  CoffeeVariety,
  DestinationCountry,
  FxRate,
  Incoterms,
  NusaDatabase,
  ParsedIntent,
  ProcessedBatch,
  PurchaseOrder,
  SupplierAllocation,
  UserAccount,
} from './types';

export const COMPLIANCE_RULES: Record<
  DestinationCountry,
  { countryName: string; hsCode: string; docs: string[]; freightUsdPerKg: number }
> = {
  DE: {
    countryName: 'Jerman (Uni Eropa)',
    hsCode: '0901.11.20',
    docs: ['Commercial Invoice', 'Packing List', 'COO Form A', 'Phytosanitary Cert', 'EUDR Geo-Statement'],
    freightUsdPerKg: 0.42,
  },
  JP: {
    countryName: 'Jepang',
    hsCode: '0901.11.10',
    docs: ['Commercial Invoice', 'Packing List', 'SKA Form IJEPA', 'Phytosanitary Cert', 'MRL Lab Report'],
    freightUsdPerKg: 0.28,
  },
  US: {
    countryName: 'Amerika Serikat',
    hsCode: '0901.11.00',
    docs: ['Commercial Invoice', 'Packing List', 'COO', 'Phytosanitary Cert', 'FDA Prior Notice'],
    freightUsdPerKg: 0.36,
  },
  SG: {
    countryName: 'Singapura',
    hsCode: '0901.11.10',
    docs: ['Commercial Invoice', 'Packing List', 'SKA Form D (ATIGA)', 'Phytosanitary Cert'],
    freightUsdPerKg: 0.14,
  },
  AU: {
    countryName: 'Australia',
    hsCode: '0901.11.00',
    docs: ['Commercial Invoice', 'Packing List', 'IA-CEPA COO', 'Phytosanitary & BICON Cert'],
    freightUsdPerKg: 0.24,
  },
  AE: {
    countryName: 'Uni Emirat Arab',
    hsCode: '0901.11.00',
    docs: ['Commercial Invoice', 'Packing List', 'COO', 'Phytosanitary Cert', 'Halal Logistics Cert'],
    freightUsdPerKg: 0.32,
  },
  ID: {
    countryName: 'Domestik Indonesia',
    hsCode: '0901.11.10',
    docs: ['Commercial Invoice', 'Packing List', 'Surat Jalan Domestik'],
    freightUsdPerKg: 0.05,
  },
};

export function getEffectiveWholesalePrice(batch: ProcessedBatch, qtyKg: number): {
  unitPriceUsd: number;
  discountPct: number;
} {
  let discountPct = 0;
  for (const tier of batch.wholesaleTiers) {
    if (qtyKg >= tier.minKg && tier.discountPct > discountPct) {
      discountPct = tier.discountPct;
    }
  }
  const unitPriceUsd = Number((batch.unitPriceUsd * (1 - discountPct / 100)).toFixed(2));
  return { unitPriceUsd, discountPct };
}

export function parseGoalIntent(goal: string): ParsedIntent {
  const lower = goal.toLowerCase();

  let variety: CoffeeVariety = 'Arabika';
  if (lower.includes('robusta')) variety = 'Robusta';
  else if (lower.includes('liberika')) variety = 'Liberika';

  const tonMatch = lower.match(/(\d+(?:[.,]\d+)?)\s*ton/);
  const kgMatch = lower.match(/(\d+(?:[.,]\d+)?)\s*kg/);
  let requestedKg = 2200;
  if (tonMatch) requestedKg = Math.round(Number(tonMatch[1].replace(',', '.')) * 1000);
  else if (kgMatch) requestedKg = Math.round(Number(kgMatch[1].replace(',', '.')));
  requestedKg = Math.max(10, Math.min(requestedKg, 50_000));

  const cupMatch = lower.match(/(?:cupping|skor|score)\s*(?:>=|≥|min\.?|>)?\s*(\d{2}(?:[.,]\d+)?)/);
  const minCupping = cupMatch ? Math.min(96, Math.max(70, Number(cupMatch[1].replace(',', '.')))) : variety === 'Robusta' ? 80 : 84;

  let destinationCountry: DestinationCountry = 'DE';
  if (lower.includes('jepang') || lower.includes('japan') || lower.includes('kyoto')) destinationCountry = 'JP';
  else if (lower.includes('amerika') || lower.includes('usa') || lower.includes(' us')) destinationCountry = 'US';
  else if (lower.includes('singapura') || lower.includes('singapore')) destinationCountry = 'SG';
  else if (lower.includes('australia') || lower.includes('sydney') || lower.includes('melbourne')) destinationCountry = 'AU';
  else if (lower.includes('dubai') || lower.includes('uae') || lower.includes('emirat')) destinationCountry = 'AE';
  else if (lower.includes('domestik') || lower.includes('jakarta') || lower.includes('indonesia')) destinationCountry = 'ID';

  const incoterms: Incoterms = lower.includes('fob') ? 'FOB' : 'CIF';

  let regionHint: string | null = null;
  if (lower.includes('gayo') || lower.includes('aceh')) regionHint = 'gayo';
  else if (lower.includes('toraja') || lower.includes('sulawesi')) regionHint = 'toraja';
  else if (lower.includes('lampung')) regionHint = 'lampung';
  else if (lower.includes('kintamani') || lower.includes('bali')) regionHint = 'bali';

  const buyerMap: Record<DestinationCountry, string> = {
    DE: 'Nordic Bean Roastery GmbH',
    JP: 'Kyoto Roast Co.',
    US: 'Pacific Craft Coffee LLC',
    SG: 'Merlion Craft Roasters Pte Ltd',
    AU: 'Melbourne Specialty Importers',
    AE: 'Emirates Coffee Exchange',
    ID: 'Nusantara Domestic Roastery',
  };

  return {
    variety,
    requestedKg,
    minCupping,
    destinationCountry,
    incoterms,
    regionHint,
    buyerName: buyerMap[destinationCountry],
  };
}

let cachedFx: FxRate | null = null;

export async function fetchUsdIdrRate(): Promise<FxRate> {
  if (cachedFx && Date.now() - Date.parse(cachedFx.fetchedAt) < 15 * 60_000) {
    return cachedFx;
  }
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch('https://open.er-api.com/v6/latest/USD', { signal: controller.signal });
    clearTimeout(timer);
    if (res.ok) {
      const json = (await res.json()) as { rates?: { IDR?: number } };
      const idr = json?.rates?.IDR;
      if (typeof idr === 'number' && idr > 10_000) {
        cachedFx = { rate: Math.round(idr), source: 'open.er-api.com', mode: 'LIVE', fetchedAt: new Date().toISOString() };
        return cachedFx;
      }
    }
  } catch {
    // Offline/timeout fallback
  }
  return { rate: 16250, source: 'fallback-cache', mode: 'FALLBACK', fetchedAt: new Date().toISOString() };
}

export function buildOrderDigest(po: PurchaseOrder): string {
  const payload = JSON.stringify({
    poNumber: po.poNumber,
    exporterId: po.exporterId,
    buyerName: po.buyerName,
    destinationCountry: po.destinationCountry,
    allocatedKg: po.allocatedKg,
    totalUsd: po.totalUsd,
    allocations: po.allocations.map((a) => ({
      supplierId: a.supplierId,
      batchId: a.batchId,
      allocatedKg: a.allocatedKg,
      approvedAt: a.approvedAt,
    })),
    exporterApprovedAt: po.exporterApprovedAt,
  });
  return crypto.createHash('sha256').update(payload).digest('hex');
}

export async function runMarketplaceCheckoutAgent(
  db: NusaDatabase,
  buyer: UserAccount,
  items: Array<{ batchId: string; qtyKg: number }>,
  destinationCountry: DestinationCountry,
  incoterms: Incoterms
): Promise<{ run: AgentRun; stagedOrder: PurchaseOrder; fx: FxRate }> {
  const steps: AgentStep[] = [];
  const t = () => Math.floor(70 + Math.random() * 120);

  const selectedBatches: Array<{ batch: ProcessedBatch; qtyKg: number; unitPriceUsd: number }> = [];
  for (const item of items) {
    const batch = db.processedBatches.find((b) => b.id === item.batchId && b.status === 'READY');
    if (!batch) throw new Error(`Batch ${item.batchId} tidak tersedia`);
    if (item.qtyKg < batch.minOrderKg || item.qtyKg > batch.availableKg) {
      throw new Error(`Jumlah untuk ${batch.code} harus antara ${batch.minOrderKg}–${batch.availableKg} kg`);
    }
    const { unitPriceUsd } = getEffectiveWholesalePrice(batch, item.qtyKg);
    selectedBatches.push({ batch, qtyKg: item.qtyKg, unitPriceUsd });
  }

  const allocatedKg = selectedBatches.reduce((s, x) => s + x.qtyKg, 0);
  const allocations: SupplierAllocation[] = selectedBatches.map((x) => ({
    supplierId: x.batch.supplierId,
    supplierName: x.batch.processorName,
    batchId: x.batch.id,
    batchCode: x.batch.code,
    allocatedKg: x.qtyKg,
    unitPriceUsd: x.unitPriceUsd,
    approvedAt: null,
    rejectedAt: null,
  }));

  steps.push({
    step: 1,
    tool: 'validate_wholesale_cart',
    status: 'DONE',
    summary: `Validated ${selectedBatches.length} item(s) across ${new Set(allocations.map((a) => a.supplierId)).size} supplier(s), total ${allocatedKg} kg.`,
    durationMs: t(),
    outputPreview: allocations.map((a) => `${a.batchCode}:${a.allocatedKg}kg@$${a.unitPriceUsd}`).join(', '),
  });

  const linkedLotIds = new Set(selectedBatches.flatMap((s) => s.batch.links.map((l) => l.harvestLotId)));
  const linkedLots = db.harvestLots.filter((h) => linkedLotIds.has(h.id));
  const eudrOk =
    linkedLots.length > 0 &&
    linkedLots.every((h) => h.eudrVerified && Number.isFinite(h.latitude) && Number.isFinite(h.longitude));

  steps.push({
    step: 2,
    tool: 'verify_farm_traceability',
    status: 'DONE',
    summary: `Verified ${linkedLots.length} linked farmer lot(s): EUDR ${eudrOk ? 'PASS' : 'INCOMPLETE'}.`,
    durationMs: t(),
    outputPreview: linkedLots.map((h) => h.code).join(', '),
  });

  const fx = await fetchUsdIdrRate();
  const rule = COMPLIANCE_RULES[destinationCountry];
  const weightedBaseUsd =
    selectedBatches.reduce((s, x) => s + x.unitPriceUsd * x.qtyKg, 0) / allocatedKg;
  const unitPriceUsd = Number(
    (weightedBaseUsd + (incoterms === 'CIF' ? rule.freightUsdPerKg : 0)).toFixed(2)
  );
  const totalUsd = Number((unitPriceUsd * allocatedKg).toFixed(2));
  const totalIdr = Math.round(totalUsd * fx.rate);

  steps.push({
    step: 3,
    tool: 'fetch_fx_and_wholesale_cost',
    status: 'DONE',
    summary: `FX USD/IDR ${fx.rate.toLocaleString('id-ID')} (${fx.mode}) -> ${incoterms} ${destinationCountry} Total USD ${totalUsd.toLocaleString('en-US')}.`,
    durationMs: t(),
    outputPreview: `totalIdr=${totalIdr}`,
  });

  const complianceStatus: 'COMPLIANT' | 'ACTION_REQUIRED' =
    destinationCountry === 'DE' && !eudrOk ? 'ACTION_REQUIRED' : 'COMPLIANT';

  steps.push({
    step: 4,
    tool: 'check_export_compliance',
    status: 'DONE',
    summary: `${rule.countryName} · HS ${rule.hsCode} · ${rule.docs.length} docs · ${complianceStatus}.`,
    durationMs: t(),
    outputPreview: rule.docs.join(', '),
  });

  const poNumber = `ORD-NUSA-${new Date().getFullYear()}-${String(db.purchaseOrders.length + 1).padStart(3, '0')}`;
  const poId = `po-${Date.now()}`;
  const now = new Date().toISOString();

  // Buyer checkout auto-confirms Gate 1 (buyer order placement), pauses at Gate 2 for each Supplier
  const stagedOrder: PurchaseOrder = {
    id: poId,
    poNumber,
    exporterId: buyer.id,
    exporterName: buyer.organization,
    buyerName: `${buyer.name} (${buyer.organization})`,
    orderChannel: 'MARKETPLACE',
    destinationCountry,
    incoterms,
    variety: selectedBatches[0].batch.variety,
    requestedKg: allocatedKg,
    allocatedKg,
    allocations,
    unitPriceUsd,
    fxRateIdr: fx.rate,
    totalUsd,
    totalIdr,
    complianceStatus,
    hsCode: rule.hsCode,
    requiredDocs: rule.docs,
    status: 'AWAITING_SUPPLIERS',
    exporterApprovedAt: now,
    allSuppliersApprovedAt: null,
    exportedAt: null,
    sha256Hash: null,
    webhookStatus: 'PENDING',
    note: `Pesanan borongan marketplace ${poNumber} dikonfirmasi pembeli. Menunggu konfirmasi stok fisik (Gate 2) dari ${allocations.length} supplier.`,
    createdAt: now,
  };

  steps.push({
    step: 5,
    tool: 'stage_multi_supplier_po',
    status: 'WAITING_APPROVAL',
    summary: `Order ${poNumber} created & routed to ${allocations.length} supplier(s) for Gate 2 stock confirmation.`,
    durationMs: t(),
    outputPreview: `poId=${poId}, status=AWAITING_SUPPLIERS`,
  });

  db.purchaseOrders.unshift(stagedOrder);

  const run: AgentRun = {
    id: `run-${Date.now()}`,
    exporterId: buyer.id,
    goal: `Checkout Borongan Marketplace: ${allocatedKg} kg ke ${rule.countryName} (${incoterms})`,
    selectedSupplierIds: allocations.map((a) => a.supplierId),
    parsedIntent: {
      variety: selectedBatches[0].batch.variety,
      requestedKg: allocatedKg,
      minCupping: 80,
      destinationCountry,
      incoterms,
      regionHint: null,
      buyerName: buyer.organization,
    },
    summary: `Checkout ${poNumber} (${allocatedKg} kg, ${allocations.length} supplier) siap menunggu konfirmasi Gate 2 supplier.`,
    status: 'WAITING_APPROVAL',
    poId,
    steps,
    createdAt: now,
  };
  db.agentRuns.unshift(run);

  return { run, stagedOrder, fx };
}

export async function runProcurementAgent(
  db: NusaDatabase,
  exporter: UserAccount,
  goal: string,
  selectedSupplierIds: string[]
): Promise<{ run: AgentRun; stagedOrder: PurchaseOrder | null; fx: FxRate }> {
  const steps: AgentStep[] = [];
  const t = () => Math.floor(75 + Math.random() * 135);

  const intent = parseGoalIntent(goal);
  steps.push({
    step: 1,
    tool: 'decompose_goal',
    status: 'DONE',
    summary: `Target: ${intent.requestedKg} kg ${intent.variety}, cupping >= ${intent.minCupping}, ${intent.incoterms} ${intent.destinationCountry}`,
    durationMs: t(),
    outputPreview: JSON.stringify(intent),
  });

  const approvedSupplierIds = new Set(
    db.partnerships
      .filter(
        (p) =>
          p.type === 'SUPPLIER_TO_EXPORTER' &&
          p.targetId === exporter.id &&
          p.status === 'APPROVED'
      )
      .map((p) => p.applicantId)
  );

  const scopeSupplierIds =
    selectedSupplierIds.length > 0
      ? selectedSupplierIds.filter((id) => approvedSupplierIds.has(id))
      : Array.from(approvedSupplierIds);

  const candidates = db.processedBatches
    .filter(
      (b) =>
        scopeSupplierIds.includes(b.supplierId) &&
        b.status === 'READY' &&
        b.availableKg > 0 &&
        b.variety === intent.variety &&
        b.cuppingScore >= intent.minCupping
    )
    .sort((a, b) => {
      const aMatch = intent.regionHint && a.region.toLowerCase().includes(intent.regionHint) ? 1 : 0;
      const bMatch = intent.regionHint && b.region.toLowerCase().includes(intent.regionHint) ? 1 : 0;
      if (aMatch !== bMatch) return bMatch - aMatch;
      return b.cuppingScore - a.cuppingScore;
    });

  let remaining = intent.requestedKg;
  const allocations: SupplierAllocation[] = [];
  const selectedBatches = [];

  for (const batch of candidates) {
    if (remaining <= 0) break;
    const takeKg = Math.min(batch.availableKg, remaining);
    const { unitPriceUsd } = getEffectiveWholesalePrice(batch, takeKg);
    selectedBatches.push({ batch, takeKg });
    allocations.push({
      supplierId: batch.supplierId,
      supplierName: batch.processorName,
      batchId: batch.id,
      batchCode: batch.code,
      allocatedKg: takeKg,
      unitPriceUsd,
      approvedAt: null,
      rejectedAt: null,
    });
    remaining -= takeKg;
  }

  const allocatedKg = allocations.reduce((s, a) => s + a.allocatedKg, 0);
  steps.push({
    step: 2,
    tool: 'query_multi_supplier_stock',
    status: allocations.length > 0 ? 'DONE' : 'FAILED',
    summary:
      allocations.length > 0
        ? `Allocated ${allocatedKg} kg across ${allocations.length} supplier batch(es) from ${scopeSupplierIds.length} partnered supplier(s)`
        : `No ready ${intent.variety} batch (>= ${intent.minCupping}) among selected approved suppliers`,
    durationMs: t(),
    outputPreview: allocations.map((a) => `${a.supplierName}:${a.batchCode}(${a.allocatedKg}kg)`).join(', ') || '[]',
  });

  const fx = await fetchUsdIdrRate();

  if (allocations.length === 0) {
    const failedRun: AgentRun = {
      id: `run-${Date.now()}`,
      exporterId: exporter.id,
      goal,
      selectedSupplierIds: scopeSupplierIds,
      parsedIntent: intent,
      summary: 'Tidak ada batch cocok dari supplier terpilih. Setujui kemitraan supplier baru atau sesuaikan target.',
      status: 'FAILED',
      poId: null,
      steps,
      createdAt: new Date().toISOString(),
    };
    db.agentRuns.unshift(failedRun);
    return { run: failedRun, stagedOrder: null, fx };
  }

  const linkedLotIds = new Set(selectedBatches.flatMap((s) => s.batch.links.map((l) => l.harvestLotId)));
  const linkedLots = db.harvestLots.filter((h) => linkedLotIds.has(h.id));
  const eudrOk =
    linkedLots.length > 0 &&
    linkedLots.every((h) => h.eudrVerified && Number.isFinite(h.latitude) && Number.isFinite(h.longitude));

  steps.push({
    step: 3,
    tool: 'verify_farm_traceability',
    status: 'DONE',
    summary: `Verified ${linkedLots.length} linked farmer lot(s) across ${allocations.length} supplier(s): EUDR ${eudrOk ? 'PASS' : 'INCOMPLETE'}`,
    durationMs: t(),
    outputPreview: linkedLots.map((h) => `${h.code}(${h.farmerName})`).join('; '),
  });

  const rule = COMPLIANCE_RULES[intent.destinationCountry];
  const weightedBaseUsd =
    allocations.reduce((s, a) => s + a.unitPriceUsd * a.allocatedKg, 0) / allocatedKg;
  const unitPriceUsd = Number(
    (weightedBaseUsd + (intent.incoterms === 'CIF' ? rule.freightUsdPerKg : 0)).toFixed(2)
  );
  const totalUsd = Number((unitPriceUsd * allocatedKg).toFixed(2));
  const totalIdr = Math.round(totalUsd * fx.rate);

  steps.push({
    step: 4,
    tool: 'fetch_fx_and_cost',
    status: 'DONE',
    summary: `USD/IDR ${fx.rate.toLocaleString('id-ID')} (${fx.mode}) -> weighted ${intent.incoterms} USD ${unitPriceUsd}/kg (Total USD ${totalUsd.toLocaleString('en-US')})`,
    durationMs: t(),
    outputPreview: `source=${fx.source}, totalIdr=${totalIdr}`,
  });

  const complianceStatus: 'COMPLIANT' | 'ACTION_REQUIRED' =
    intent.destinationCountry === 'DE' && !eudrOk ? 'ACTION_REQUIRED' : 'COMPLIANT';

  steps.push({
    step: 5,
    tool: 'check_export_compliance',
    status: 'DONE',
    summary: `${rule.countryName} · HS ${rule.hsCode} · ${rule.docs.length} mandatory docs · ${complianceStatus}`,
    durationMs: t(),
    outputPreview: rule.docs.join(', '),
  });

  const poNumber = `PO-NUSA-${new Date().getFullYear()}-${String(db.purchaseOrders.length + 1).padStart(3, '0')}`;
  const poId = `po-${Date.now()}`;
  const stagedOrder: PurchaseOrder = {
    id: poId,
    poNumber,
    exporterId: exporter.id,
    exporterName: exporter.organization,
    buyerName: intent.buyerName,
    orderChannel: 'AGENT_B2B',
    destinationCountry: intent.destinationCountry,
    incoterms: intent.incoterms,
    variety: intent.variety,
    requestedKg: intent.requestedKg,
    allocatedKg,
    allocations,
    unitPriceUsd,
    fxRateIdr: fx.rate,
    totalUsd,
    totalIdr,
    complianceStatus,
    hsCode: rule.hsCode,
    requiredDocs: rule.docs,
    status: 'AWAITING_EXPORTER',
    exporterApprovedAt: null,
    allSuppliersApprovedAt: null,
    exportedAt: null,
    sha256Hash: null,
    webhookStatus: 'PENDING',
    note: `Alokasi ${allocatedKg.toLocaleString('id-ID')} kg dari ${allocations.length} supplier. Menunggu persetujuan Pengekspor (Gate 1).`,
    createdAt: new Date().toISOString(),
  };

  steps.push({
    step: 6,
    tool: 'stage_multi_supplier_po',
    status: 'WAITING_APPROVAL',
    summary: `Staged ${poNumber} (${allocations.length} supplier). Paused at Gate 1 before notifying suppliers.`,
    durationMs: t(),
    outputPreview: `poId=${poId}, suppliers=${allocations.map((a) => a.supplierId).join(',')}`,
  });

  db.purchaseOrders.unshift(stagedOrder);

  const run: AgentRun = {
    id: `run-${Date.now()}`,
    exporterId: exporter.id,
    goal,
    selectedSupplierIds: scopeSupplierIds,
    parsedIntent: intent,
    summary: `Prepared ${poNumber} across ${allocations.length} supplier(s) (${allocatedKg.toLocaleString('id-ID')} kg ${intent.variety}). Waiting at Gate 1.`,
    status: 'WAITING_APPROVAL',
    poId,
    steps,
    createdAt: new Date().toISOString(),
  };
  db.agentRuns.unshift(run);

  return { run, stagedOrder, fx };
}
