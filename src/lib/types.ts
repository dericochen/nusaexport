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

export interface RouteLeg {
  leg: number;
  mode: 'TRUCK' | 'SHIP' | 'PLANE' | 'CUSTOMS' | 'COURIER';
  label: string;
  carrier: string;
  from: string;
  to: string;
  estDays: string;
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
  routeLegs?: RouteLeg[];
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
  estimationSource?: 'nusaai-local' | 'nusaai' | 'nusaai-verified' | 'gemini-3.5-flash-lite-live-search' | 'gemini-3.5-flash-lite' | 'haversine-distance-fallback';
  rationale?: string;
  routeLegs?: RouteLeg[];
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
  village?: string;
  postalCode: string;
  streetAddress: string;
  /** Optional landmark, floor, unit, block, or delivery note */
  addressDetail?: string;
  latitude?: number;
  longitude?: number;
  mapLabel?: string;
  isDefault?: boolean;
}

export type AppLanguage = 'id' | 'en';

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
  storeHours?: string;
  aiAutoReply?: boolean;
  storeFaqNotes?: string;
  preferredLang?: AppLanguage;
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

export interface PackagingVariant {
  id: string;
  label: string;
  bagKg: number;
  bagType: 'JUTE' | 'GRAINPRO' | 'VACUUM' | 'SAMPLE_POUCH';
  priceMultiplier: number;
}

export interface ProcessedBatch {
  id: string;
  code: string;
  supplierId: string;
  processorName: string;
  province?: string;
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
  packagingVariants?: PackagingVariant[];
  galleryUrls?: string[];
  archived?: boolean;
  featured: boolean;
  verifiedListing: boolean;
  imageUrl: string;
  isDemoCatalog?: boolean;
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
  | 'CANCELLED'
  | 'REJECTED';

export type EscrowStatus = 'UNPAID' | 'ESCROW_FUNDED' | 'RELEASED';
export type ShipmentStage = 'PENDING' | 'PREPARING' | 'CUSTOMS_CLEARANCE' | 'IN_TRANSIT' | 'DELIVERED';

export type PaymentStatus =
  | 'UNPAID'
  | 'WAITING_SELLER_CHECK'
  | 'VERIFIED'
  | 'DISPUTED_NOT_RECEIVED'
  | 'REFUND_REQUESTED'
  | 'REFUNDED';

export type ComplaintCategory =
  | 'NOT_RECEIVED'
  | 'DAMAGED_BEANS'
  | 'WEIGHT_SHORTAGE'
  | 'WRONG_VARIETY'
  | 'QUALITY_MISMATCH'
  | 'OTHER';

export interface PaymentDispute {
  type: 'NOT_RECEIVED' | 'REFUND';
  complaintCategory?: ComplaintCategory;
  requestedRefundUsd?: number;
  raisedById: string;
  raisedByRole: 'buyer' | 'seller';
  raisedByName: string;
  reason: string;
  mutationProofImage: string;
  transactionDate: string;
  transactionTime: string;
  status: 'OPEN' | 'RESOLVED_PAYMENT_VALID' | 'RESOLVED_REFUNDED';
  adminNote?: string;
  resolvedBy?: string;
  resolvedAt?: string;
  createdAt: string;
}

export interface FallbackReallocationProposal {
  rejectedSupplierId: string;
  rejectedSupplierName: string;
  alternativeBatchId: string;
  alternativeBatchCode: string;
  alternativeSupplierId: string;
  alternativeSupplierName: string;
  alternativeRegion: string;
  alternativeUnitPriceUsd: number;
  alternativeCuppingScore: number;
  availableKg: number;
  priceDiffUsd: number;
  reason: string;
  proposedAt: string;
  status: 'PROPOSED' | 'ACCEPTED' | 'DISMISSED';
}

export interface PaymentProof {
  method: 'BANK_TRANSFER';
  bankName: string;
  bankAccountNo: string;
  bankAccountName: string;
  amountUsd: number;
  amountIdr: number;
  proofImage: string;
  senderName?: string;
  paidAt: string;
  sellerBankAccounts?: Array<{
    sellerId: string;
    sellerName: string;
    bankName: string;
    bankAccountNo: string;
    bankAccountName: string;
    amountUsd: number;
  }>;
  note?: string;
}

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
  routeLegs?: RouteLeg[];
}

export interface ShippingAddress {
  recipientName: string;
  phone: string;
  streetAddress: string;
  village?: string;
  district?: string;
  city: string;
  province?: string;
  postalCode: string;
  country?: string;
  /** Optional landmark, floor, unit, block, or delivery note */
  addressDetail?: string;
  latitude?: number;
  longitude?: number;
  mapLabel?: string;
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
  paymentStatus?: PaymentStatus;
  paymentProof?: PaymentProof;
  dispute?: PaymentDispute;
  voucherCode?: string;
  voucherDiscountUsd?: number;
  contractId?: string;
  cancelledAt?: string | null;
  cancelReason?: string;
  reviewedAt?: string | null;
  exporterApprovedAt: string | null;
  allSuppliersApprovedAt: string | null;
  exportedAt: string | null;
  sha256Hash: string | null;
  webhookStatus: 'PENDING' | 'DISPATCHED';
  note: string;
  buyerNote?: string;
  paymentDeadlineAt?: string | null;
  deliveredAt?: string | null;
  fallbackProposal?: FallbackReallocationProposal | null;
  createdAt: string;
}

export interface AgentStep {
  step: number;
  tool: string;
  source?: 'gemini-tool-call' | 'deterministic-tool' | 'hitl-gate';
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
  aiEngine: 'nusaai-local' | 'nusaai' | 'nusaai-verified' | 'gemini-3.5-flash-lite' | 'gemini-2.5-flash' | 'deterministic-fallback' | 'deterministic-shipping-agent';
  goal: string;
  selectedSupplierIds: string[];
  parsedIntent: ParsedIntent;
  summary: string;
  status: 'COMPLETED' | 'WAITING_APPROVAL' | 'FAILED';
  poId: string | null;
  steps: AgentStep[];
  createdAt: string;
}

export interface Voucher {
  id: string;
  code: string;
  sellerId: string;
  sellerName: string;
  description: string;
  discountType: 'PERCENT' | 'FIXED_USD';
  discountValue: number;
  minQtyKg?: number;
  maxUses: number;
  maxUsers: number;
  usedCount: number;
  redeemedUserIds: string[];
  expiresAt: string;
  active: boolean;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  threadId: string;
  buyerId: string;
  sellerId: string;
  senderId: string;
  senderName: string;
  senderRole: Role;
  batchId?: string;
  originalText: string;
  detectedLang: string;
  translatedText?: string;
  translatedToLang?: string;
  translationEngine?: 'nusaai-local' | 'nusaai' | 'nusaai-verified' | 'gemini-3.5-flash-lite' | 'gemini-3.1-flash-lite' | 'gemini-3.5-flash' | 'passthrough';
  isAiReply?: boolean;
  readByRecipientAt?: string | null;
  createdAt: string;
}

export interface ProductReview {
  id: string;
  orderId: string;
  batchId: string;
  sellerId: string;
  buyerId: string;
  buyerName: string;
  rating: number;
  comment: string;
  photoUrl?: string;
  sellerReply?: string;
  sellerRepliedAt?: string | null;
  createdAt: string;
}

export interface NusaNotification {
  id: string;
  userId: string;
  type: 'ORDER' | 'PAYMENT' | 'SHIPMENT' | 'CHAT' | 'DISPUTE' | 'AI_RECOVERY' | 'SYSTEM';
  title: string;
  body: string;
  href?: string;
  readAt?: string | null;
  createdAt: string;
}

export type ContractStatus =
  | 'PENDING_SELLER'
  | 'PENDING_BUYER'
  | 'ACTIVE'
  | 'REJECTED'
  | 'CANCELLED';

export interface SupplyContract {
  id: string;
  contractNumber: string;
  batchId: string;
  batchCode: string;
  batchTitle: string;
  buyerId: string;
  buyerName: string;
  sellerId: string;
  sellerName: string;
  initiatedBy: 'buyer' | 'seller';
  fixedUnitPriceUsd: number;
  committedKgPerYear: number;
  fulfilledKg?: number;
  deliverySchedule?: 'MONTHLY' | 'BI_MONTHLY' | 'HARVEST';
  qtyPerDeliveryKg?: number;
  paymentTerms?: string;
  startDate: string;
  endDate: string;
  terms: string;
  status: ContractStatus;
  buyerApprovedAt: string | null;
  sellerApprovedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface NusaDatabase {
  users: UserAccount[];
  partnerships: Partnership[];
  harvestLots: HarvestLot[];
  processedBatches: ProcessedBatch[];
  purchaseOrders: PurchaseOrder[];
  agentRuns: AgentRun[];
  vouchers?: Voucher[];
  chatMessages?: ChatMessage[];
  reviews?: ProductReview[];
  contracts?: SupplyContract[];
}

export interface AiKnowledgeEntry {
  id: string;
  kind: 'translate' | 'search' | 'store_faq';
  inputKey: string;
  targetLang: string;
  inputText: string;
  outputJson: Record<string, unknown>;
  confidence: number;
  verifiedByCloud: boolean;
  correctionCount: number;
  hits: number;
  updatedAt: string;
}

export interface FxRate {
  rate: number;
  source: string;
  mode: 'LIVE' | 'FALLBACK';
  fetchedAt: string;
  rateDate?: string;
}
