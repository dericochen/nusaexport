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
  PurchaseOrder,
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
};

export function parseGoalIntent(goal: string): ParsedIntent {
  const lower = goal.toLowerCase();

  let variety: CoffeeVariety = 'Arabika';
  if (lower.includes('robusta')) variety = 'Robusta';
  else if (lower.includes('liberika')) variety = 'Liberika';

  const tonMatch = lower.match(/(\d+(?:[.,]\d+)?)\s*ton/);
  const kgMatch = lower.match(/(\d+(?:[.,]\d+)?)\s*kg/);
  let requestedKg = 1500;
  if (tonMatch) requestedKg = Math.round(Number(tonMatch[1].replace(',', '.')) * 1000);
  else if (kgMatch) requestedKg = Math.round(Number(kgMatch[1].replace(',', '.')));
  requestedKg = Math.max(100, Math.min(requestedKg, 50_000));

  const cupMatch = lower.match(/(?:cupping|skor|score)\s*(?:>=|≥|min\.?|>)?\s*(\d{2}(?:[.,]\d+)?)/);
  const minCupping = cupMatch ? Math.min(96, Math.max(70, Number(cupMatch[1].replace(',', '.')))) : variety === 'Robusta' ? 80 : 84;

  let destinationCountry: DestinationCountry = 'DE';
  if (lower.includes('jepang') || lower.includes('japan') || lower.includes('tokyo') || lower.includes('kyoto')) {
    destinationCountry = 'JP';
  } else if (lower.includes('amerika') || lower.includes('usa') || lower.includes(' seattle') || lower.includes(' us')) {
    destinationCountry = 'US';
  }

  const incoterms: Incoterms = lower.includes('fob') ? 'FOB' : 'CIF';

  let regionHint: string | null = null;
  if (lower.includes('gayo') || lower.includes('aceh')) regionHint = 'gayo';
  else if (lower.includes('toraja') || lower.includes('sulawesi')) regionHint = 'toraja';
  else if (lower.includes('lampung')) regionHint = 'lampung';
  else if (lower.includes('jambi')) regionHint = 'jambi';
  else if (lower.includes('kintamani') || lower.includes('bali')) regionHint = 'bali';

  const buyerMap: Record<DestinationCountry, string> = {
    DE: 'Nordic Bean Roastery GmbH',
    JP: 'Kyoto Roast Co.',
    US: 'Pacific Craft Coffee LLC',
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
    // Fallback below when offline or rate-limited
  }
  return { rate: 16250, source: 'fallback-cache', mode: 'FALLBACK', fetchedAt: new Date().toISOString() };
}

export function buildOrderDigest(po: PurchaseOrder): string {
  const payload = JSON.stringify({
    poNumber: po.poNumber,
    buyerName: po.buyerName,
    destinationCountry: po.destinationCountry,
    allocatedKg: po.allocatedKg,
    totalUsd: po.totalUsd,
    batchIds: [...po.batchIds].sort(),
    exporterApprovedAt: po.exporterApprovedAt,
    processorApprovedAt: po.processorApprovedAt,
  });
  return crypto.createHash('sha256').update(payload).digest('hex');
}

export async function runProcurementAgent(
  db: NusaDatabase,
  goal: string
): Promise<{ run: AgentRun; stagedOrder: PurchaseOrder | null; fx: FxRate }> {
  const steps: AgentStep[] = [];
  const t = () => Math.floor(80 + Math.random() * 140);

  // Step 1: Parse high-level instruction into structured procurement intent
  const intent = parseGoalIntent(goal);
  steps.push({
    step: 1,
    tool: 'decompose_goal',
    status: 'DONE',
    summary: `Parsed target: ${intent.requestedKg} kg ${intent.variety}, cupping >= ${intent.minCupping}, ${intent.incoterms} ${intent.destinationCountry}`,
    durationMs: t(),
    outputPreview: JSON.stringify(intent),
  });

  // Step 2: Query processor stock batches
  const candidates = db.processedBatches
    .filter(
      (b) =>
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
  const selected = [];
  for (const batch of candidates) {
    if (remaining <= 0) break;
    const takeKg = Math.min(batch.availableKg, remaining);
    selected.push({ batch, takeKg });
    remaining -= takeKg;
  }

  const allocatedKg = selected.reduce((s, x) => s + x.takeKg, 0);
  steps.push({
    step: 2,
    tool: 'query_processed_batches',
    status: selected.length > 0 ? 'DONE' : 'FAILED',
    summary:
      selected.length > 0
        ? `Matched ${selected.length} batch (${allocatedKg} kg / ${intent.requestedKg} kg requested)`
        : `No ready ${intent.variety} batch found with cupping >= ${intent.minCupping}`,
    durationMs: t(),
    outputPreview: selected.map((s) => `${s.batch.code}:${s.takeKg}kg`).join(', ') || '[]',
  });

  const fx = await fetchUsdIdrRate();

  if (selected.length === 0) {
    const failedRun: AgentRun = {
      id: `run-${Date.now()}`,
      goal,
      parsedIntent: intent,
      summary: 'No matching ready batch found. Ask processor to create a batch or lower cupping target.',
      status: 'FAILED',
      poId: null,
      steps,
      createdAt: new Date().toISOString(),
    };
    db.agentRuns.unshift(failedRun);
    return { run: failedRun, stagedOrder: null, fx };
  }

  // Step 3: Verify linked farmer GPS coordinates & EUDR readiness
  const linkedLotIds = new Set(selected.flatMap((s) => s.batch.links.map((l) => l.harvestLotId)));
  const linkedLots = db.harvestLots.filter((h) => linkedLotIds.has(h.id));
  const eudrOk =
    linkedLots.length > 0 &&
    linkedLots.every((h) => h.eudrVerified && Number.isFinite(h.latitude) && Number.isFinite(h.longitude));

  steps.push({
    step: 3,
    tool: 'verify_farm_traceability',
    status: 'DONE',
    summary: `Checked ${linkedLots.length} linked farmer lot(s): EUDR ${eudrOk ? 'verified' : 'incomplete'}`,
    durationMs: t(),
    outputPreview: linkedLots.map((h) => `${h.code}(${h.latitude.toFixed(3)},${h.longitude.toFixed(3)})`).join('; '),
  });

  // Step 4: Live FX + Incoterms pricing
  const rule = COMPLIANCE_RULES[intent.destinationCountry];
  const weightedBaseUsd =
    selected.reduce((s, x) => s + x.batch.unitPriceUsd * x.takeKg, 0) / allocatedKg;
  const unitPriceUsd = Number(
    (weightedBaseUsd + (intent.incoterms === 'CIF' ? rule.freightUsdPerKg : 0)).toFixed(2)
  );
  const totalUsd = Number((unitPriceUsd * allocatedKg).toFixed(2));
  const totalIdr = Math.round(totalUsd * fx.rate);

  steps.push({
    step: 4,
    tool: 'fetch_fx_and_cost',
    status: 'DONE',
    summary: `USD/IDR ${fx.rate.toLocaleString('id-ID')} (${fx.mode}) -> ${intent.incoterms} USD ${unitPriceUsd}/kg (Total USD ${totalUsd.toLocaleString('en-US')})`,
    durationMs: t(),
    outputPreview: `source=${fx.source}, totalIdr=${totalIdr}`,
  });

  // Step 5: Export compliance rules check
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

  // Step 6: Stage Purchase Order and pause at Human-in-the-Loop Gate 1
  const poCount = db.purchaseOrders.length + 1;
  const poNumber = `PO-NUSA-${new Date().getFullYear()}-${String(poCount).padStart(3, '0')}`;
  const poId = `po-${Date.now()}`;
  const stagedOrder: PurchaseOrder = {
    id: poId,
    poNumber,
    exporterName: 'NusaExport Trading PT',
    buyerName: intent.buyerName,
    destinationCountry: intent.destinationCountry,
    incoterms: intent.incoterms,
    variety: intent.variety,
    requestedKg: intent.requestedKg,
    allocatedKg,
    batchIds: selected.map((s) => s.batch.id),
    unitPriceUsd,
    fxRateIdr: fx.rate,
    totalUsd,
    totalIdr,
    complianceStatus,
    hsCode: rule.hsCode,
    requiredDocs: rule.docs,
    status: 'AWAITING_EXPORTER',
    exporterApprovedAt: null,
    processorApprovedAt: null,
    exportedAt: null,
    sha256Hash: null,
    webhookStatus: 'PENDING',
    note:
      allocatedKg < intent.requestedKg
        ? `Stok tersedia ${allocatedKg} kg dari target ${intent.requestedKg} kg.`
        : `Alokasi penuh terpenuhi dari ${selected.length} batch siap ekspor.`,
    createdAt: new Date().toISOString(),
  };

  steps.push({
    step: 6,
    tool: 'stage_purchase_order',
    status: 'WAITING_APPROVAL',
    summary: `Staged ${poNumber}. Paused at Gate 1 (Exporter approval required before locking stock).`,
    durationMs: t(),
    outputPreview: `poId=${poId}, status=AWAITING_EXPORTER`,
  });

  db.purchaseOrders.unshift(stagedOrder);

  const run: AgentRun = {
    id: `run-${Date.now()}`,
    goal,
    parsedIntent: intent,
    summary: `Prepared ${poNumber} for ${allocatedKg.toLocaleString('id-ID')} kg ${intent.variety} (${intent.incoterms} ${intent.destinationCountry}). Waiting for human approval.`,
    status: 'WAITING_APPROVAL',
    poId,
    steps,
    createdAt: new Date().toISOString(),
  };
  db.agentRuns.unshift(run);

  return { run, stagedOrder, fx };
}
