export type Role = 'farmer' | 'supplier' | 'exporter' | 'buyer' | 'admin';
export type VerificationStatus = 'NEW' | 'VERIFIED' | 'SUSPENDED';
export type CoffeeVariety = 'Arabika' | 'Robusta' | 'Liberika';
export type ProcessMethod = 'Washed' | 'Wet-Hulled' | 'Natural' | 'Honey';
export type DestinationCountry = string;
export type Incoterms = 'FOB' | 'CIF';
export type ShippingPriority = 'BALANCED' | 'FASTEST' | 'CHEAPEST';
export type OrderType = 'BULK' | 'SAMPLE';

export interface CartItemInput {
  batchId: string;
  qtyKg: number;
  orderType?: OrderType;
}

export interface PortRouteOption {
  id: string;
  portName: string;
  portType: 'SEAPORT' | 'AIRPORT' | 'LAND_HUB';
  shippingMode: 'Air Freight' | 'Sea LCL' | 'Sea FCL 20ft' | 'Domestic Cargo';
  carrierLabel: string;
  distanceKm?: number;
  lastMileKm?: number;
  etaDays: number;
  freightUsd: number;
  lastMileUsd: number;
  exportHandlingUsd: number;
  insuranceUsd: number;
  totalPayableUsd: number;
  estimatedLandedUsd: number;
  recommended?: boolean;
  reason: string;
}

export interface LogisticsQuote {
  originPort: string;
  destinationPort: string;
  selectedPortId?: string;
  portOptions?: PortRouteOption[];
  destinationCountryLabel?: string;
  destinationCoords?: { lat: number; lng: number; displayName: string };
  distanceKm?: number;
  shippingMode: 'Air Freight' | 'Sea LCL' | 'Sea FCL 20ft' | 'Domestic Cargo';
  carrierLabel: string;
  etaDays: number;
  bagCount: number;
  grossWeightKg: number;
  subtotalCoffeeUsd: number;
  freightUsd: number;
  lastMileUsd?: number;
  exportHandlingUsd: number;
  insuranceUsd: number;
  importDutyPct: number;
  importDutyUsd: number;
  vatPct: number;
  vatUsd: number;
  tariffScheme: string;
  totalPayableUsd: number;
  totalPayableIdr: number;
  estimatedLandedUsd: number;
  fxRateIdr: number;
  hsCode: string;
  requiredDocs: string[];
  eudrCompliant: boolean;
  estimationSource?: 'gemini-3.5-flash-lite-live-search' | 'gemini-3.5-flash-lite' | 'haversine-distance-fallback';
  rationale?: string;
  sources?: Array<{ title: string; url: string }>;
  steps: AgentStep[];
}

export interface SavedAddress {
  id: string;
  label: string;
  recipientName: string;
  phone: string;
  country: string;
  province?: string;
  city: string;
  district?: string;
  postalCode: string;
  streetAddress: string;
  isDefault?: boolean;
}

export interface UserAccount {
  id: string;
  username: string;
  email: string;
  passwordHash: string;
  name: string;
  organization: string;
  role: Role;
  region: string;
  bio: string;
  phone?: string;
  businessAddress?: string;
  npwp?: string;
  nib?: string;
  bankName?: string;
  bankAccountNo?: string;
  bankAccountName?: string;
  useConsolidatorLicense?: boolean;
  savedAddresses?: SavedAddress[];
  emailVerified?: boolean;
  verified: boolean;
  verificationStatus: VerificationStatus;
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
  geoJsonName?: string;
  geoJsonSnippet?: string;
  status: 'AVAILABLE' | 'BATCHED' | 'LOCKED';
  harvestedAt: string;
}

export interface BatchLink {
  harvestLotId: string;
  farmerId: string;
  allocatedKg: number;
}

export interface WholesaleTier {
  minKg: number;
  discountPct: number;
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
  minOrderKg: number;
  moisturePct: number;
  cuppingScore: number;
  unitPriceUsd: number;
  samplePriceUsd?: number;
  tastingNotes?: string;
  screenSize?: string;
  defectGrade?: string;
  certificateName?: string;
  wholesaleTiers: WholesaleTier[];
  featured: boolean;
  verifiedListing: boolean;
  imageUrl: string;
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

export type EscrowStatus = 'UNPAID' | 'ESCROW_FUNDED' | 'RELEASED';
export type ShipmentStage = 'PENDING' | 'PREPARING' | 'CUSTOMS_CLEARANCE' | 'IN_TRANSIT' | 'DELIVERED';

export interface LogisticsBreakdown {
  originPort: string;
  destinationPort: string;
  shippingMode: string;
  carrierLabel: string;
  etaDays: number;
  subtotalCoffeeUsd: number;
  freightUsd: number;
  lastMileUsd?: number;
  distanceKm?: number;
  exportHandlingUsd: number;
  insuranceUsd: number;
  importDutyUsd: number;
  vatUsd: number;
  tariffScheme: string;
  estimatedLandedUsd: number;
  estimationSource?: string;
}

export interface ShippingAddress {
  recipientName: string;
  phone: string;
  streetAddress: string;
  district?: string;
  city: string;
  province?: string;
  postalCode: string;
  country?: string;
}

export interface ShipmentMeta {
  vesselName?: string;
  containerNumber?: string;
  trackingNumber?: string;
  carrierUrl?: string;
  updatedAt?: string;
}

export interface OrderAuditEvent {
  at: string;
  actor: string;
  role: string;
  event: string;
  detail: string;
}

export interface PurchaseOrder {
  id: string;
  poNumber: string;
  exporterId: string;
  exporterName: string;
  buyerName: string;
  orderChannel: 'MARKETPLACE' | 'AGENT_B2B';
  orderType?: OrderType;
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
  logisticsBreakdown?: LogisticsBreakdown;
  shippingAddress?: ShippingAddress;
  shipmentMeta?: ShipmentMeta;
  auditEvents?: OrderAuditEvent[];
  complianceStatus: 'COMPLIANT' | 'ACTION_REQUIRED';
  hsCode: string;
  requiredDocs: string[];
  status: OrderStatus;
  escrowStatus: EscrowStatus;
  shipmentStage: ShipmentStage;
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
  maxBudgetUsd: number | null;
  destinationCountry: DestinationCountry;
  incoterms: Incoterms;
  regionHint: string | null;
  buyerName: string;
}

export interface AgentRun {
  id: string;
  exporterId: string;
  aiEngine: 'gemini-3.5-flash-lite' | 'gemini-2.5-flash' | 'deterministic-fallback' | 'deterministic-shipping-agent';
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
