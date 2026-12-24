export type Role = 'farmer' | 'supplier' | 'exporter';
export type CoffeeVariety = 'Arabika' | 'Robusta' | 'Liberika';
export type ProcessMethod = 'Washed' | 'Wet-Hulled' | 'Natural' | 'Honey';
export type DestinationCountry = 'DE' | 'JP' | 'US';
export type Incoterms = 'FOB' | 'CIF';

export interface UserAccount {
  id: string;
  email: string;
  passwordHash: string;
  name: string;
  organization: string;
  role: Role;
  region: string;
  bio: string;
  verified: boolean;
  createdAt: string;
}

export type PublicUser = Omit<UserAccount, 'passwordHash'>;

export type PartnershipType = 'FARMER_TO_SUPPLIER' | 'SUPPLIER_TO_EXPORTER';
export type PartnershipStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface Partnership {
  id: string;
  type: PartnershipType;
  applicantId: string;
  targetId: string;
  initiatedBy: 'applicant' | 'target';
  status: PartnershipStatus;
  pitch: string;
  proposedRate: string;
  createdAt: string;
  decidedAt: string | null;
}

export interface HarvestLot {
  id: string;
  code: string;
  farmerId: string;
  farmerName: string;
  cooperative: string;
  region: string;
  variety: CoffeeVariety;
  weightKg: number;
  moisturePct: number;
  farmGateIdrPerKg: number;
  latitude: number;
  longitude: number;
  eudrVerified: boolean;
  status: 'AVAILABLE' | 'BATCHED' | 'LOCKED';
  harvestedAt: string;
}

export interface BatchLink {
  harvestLotId: string;
  farmerId: string;
  allocatedKg: number;
}

export interface ProcessedBatch {
  id: string;
  code: string;
  supplierId: string;
  processorName: string;
  region: string;
  variety: CoffeeVariety;
  processMethod: ProcessMethod;
  readyKg: number;
  availableKg: number;
  moisturePct: number;
  cuppingScore: number;
  unitPriceUsd: number;
  status: 'READY' | 'RESERVED' | 'EXPORTED';
  links: BatchLink[];
  createdAt: string;
}

export interface SupplierAllocation {
  supplierId: string;
  supplierName: string;
  batchId: string;
  batchCode: string;
  allocatedKg: number;
  unitPriceUsd: number;
  approvedAt: string | null;
  rejectedAt: string | null;
}

export type OrderStatus =
  | 'AWAITING_EXPORTER'
  | 'AWAITING_SUPPLIERS'
  | 'APPROVED_READY'
  | 'EXPORTED'
  | 'REJECTED';

export interface PurchaseOrder {
  id: string;
  poNumber: string;
  exporterId: string;
  exporterName: string;
  buyerName: string;
  destinationCountry: DestinationCountry;
  incoterms: Incoterms;
  variety: CoffeeVariety;
  requestedKg: number;
  allocatedKg: number;
  allocations: SupplierAllocation[];
  unitPriceUsd: number;
  fxRateIdr: number;
  totalUsd: number;
  totalIdr: number;
  complianceStatus: 'COMPLIANT' | 'ACTION_REQUIRED';
  hsCode: string;
  requiredDocs: string[];
  status: OrderStatus;
  exporterApprovedAt: string | null;
  allSuppliersApprovedAt: string | null;
  exportedAt: string | null;
  sha256Hash: string | null;
  webhookStatus: 'PENDING' | 'DISPATCHED';
  note: string;
  createdAt: string;
}

export interface AgentStep {
  step: number;
  tool: string;
  status: 'DONE' | 'WAITING_APPROVAL' | 'FAILED';
  summary: string;
  durationMs: number;
  outputPreview: string;
}

export interface ParsedIntent {
  variety: CoffeeVariety;
  requestedKg: number;
  minCupping: number;
  destinationCountry: DestinationCountry;
  incoterms: Incoterms;
  regionHint: string | null;
  buyerName: string;
}

export interface AgentRun {
  id: string;
  exporterId: string;
  goal: string;
  selectedSupplierIds: string[];
  parsedIntent: ParsedIntent;
  summary: string;
  status: 'COMPLETED' | 'WAITING_APPROVAL' | 'FAILED';
  poId: string | null;
  steps: AgentStep[];
  createdAt: string;
}

export interface NusaDatabase {
  users: UserAccount[];
  partnerships: Partnership[];
  harvestLots: HarvestLot[];
  processedBatches: ProcessedBatch[];
  purchaseOrders: PurchaseOrder[];
  agentRuns: AgentRun[];
}

export interface FxRate {
  rate: number;
  source: string;
  mode: 'LIVE' | 'FALLBACK';
  fetchedAt: string;
}
