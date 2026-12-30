-- NusaExport v4 — Non-Destructive PostgreSQL Schema (Supabase)
-- Safe to re-run: uses IF NOT EXISTS and avoids DROP TABLE CASCADE.

create extension if not exists "pgcrypto";

create table if not exists public.nusa_users (
  id text primary key,
  username text not null unique,
  email text not null unique,
  password_hash text not null,
  name text not null,
  organization text not null,
  role text not null check (role in ('farmer', 'supplier', 'exporter', 'buyer', 'admin')),
  region text not null,
  bio text not null default '',
  phone text,
  business_address text,
  npwp text,
  nib text,
  bank_name text,
  bank_account_no text,
  bank_account_name text,
  store_hours text,
  ai_auto_reply boolean not null default true,
  store_faq_notes text,
  preferred_lang text not null default 'id' check (preferred_lang in ('id', 'en')),
  use_consolidator_license boolean not null default false,
  saved_addresses jsonb not null default '[]'::jsonb,
  email_verified boolean not null default false,
  verified boolean not null default false,
  verification_status text not null default 'NEW' check (verification_status in ('NEW', 'VERIFIED', 'SUSPENDED')),
  created_at timestamptz not null default now()
);

create table if not exists public.partnerships (
  id text primary key,
  type text not null check (type in ('FARMER_TO_SUPPLIER', 'SUPPLIER_TO_EXPORTER')),
  applicant_id text not null references public.nusa_users(id) on delete cascade,
  target_id text not null references public.nusa_users(id) on delete cascade,
  initiated_by text not null check (initiated_by in ('applicant', 'target')),
  status text not null default 'PENDING' check (status in ('PENDING', 'APPROVED', 'REJECTED')),
  pitch text not null default '',
  proposed_rate text not null default '',
  created_at timestamptz not null default now(),
  decided_at timestamptz
);

create table if not exists public.harvest_lots (
  id text primary key,
  code text not null unique,
  farmer_id text not null references public.nusa_users(id) on delete cascade,
  farmer_name text not null,
  cooperative text not null,
  region text not null,
  variety text not null check (variety in ('Arabika', 'Robusta', 'Liberika')),
  weight_kg numeric not null check (weight_kg > 0),
  moisture_pct numeric not null check (moisture_pct > 0 and moisture_pct <= 25),
  farm_gate_idr_per_kg numeric not null check (farm_gate_idr_per_kg > 0),
  latitude numeric not null,
  longitude numeric not null,
  eudr_verified boolean not null default false,
  geojson_name text,
  geojson_snippet text,
  status text not null default 'AVAILABLE' check (status in ('AVAILABLE', 'BATCHED', 'LOCKED')),
  harvested_at timestamptz not null default now()
);

create table if not exists public.processed_batches (
  id text primary key,
  code text not null unique,
  supplier_id text not null references public.nusa_users(id) on delete cascade,
  processor_name text not null,
  province text,
  region text not null,
  variety text not null check (variety in ('Arabika', 'Robusta', 'Liberika')),
  process_method text not null check (process_method in ('Washed', 'Wet-Hulled', 'Natural', 'Honey')),
  ready_kg numeric not null check (ready_kg > 0),
  available_kg numeric not null check (available_kg >= 0),
  min_order_kg numeric not null default 25,
  moisture_pct numeric not null,
  cupping_score numeric not null check (cupping_score >= 60 and cupping_score <= 100),
  unit_price_usd numeric not null check (unit_price_usd > 0),
  sample_price_usd numeric,
  tasting_notes text,
  screen_size text,
  defect_grade text,
  certificate_name text,
  wholesale_tiers jsonb not null default '[]'::jsonb,
  featured boolean not null default false,
  verified_listing boolean not null default false,
  archived boolean not null default false,
  gallery_urls jsonb not null default '[]'::jsonb,
  packaging_variants jsonb not null default '[]'::jsonb,
  image_url text not null default '/images/slide-mill.jpg',
  status text not null default 'READY' check (status in ('READY', 'RESERVED', 'EXPORTED')),
  created_at timestamptz not null default now()
);

create table if not exists public.batch_harvest_links (
  batch_id text not null references public.processed_batches(id) on delete cascade,
  harvest_lot_id text not null references public.harvest_lots(id) on delete cascade,
  farmer_id text not null references public.nusa_users(id) on delete cascade,
  allocated_kg numeric not null check (allocated_kg > 0),
  primary key (batch_id, harvest_lot_id)
);

create table if not exists public.purchase_orders (
  id text primary key,
  po_number text not null unique,
  exporter_id text not null references public.nusa_users(id) on delete cascade,
  exporter_name text not null,
  buyer_name text not null,
  order_channel text not null default 'AGENT_B2B' check (order_channel in ('MARKETPLACE', 'AGENT_B2B')),
  order_type text not null default 'BULK' check (order_type in ('BULK', 'SAMPLE')),
  destination_country text not null check (char_length(destination_country) between 2 and 60),
  incoterms text not null check (incoterms in ('FOB', 'CIF')),
  variety text not null,
  requested_kg numeric not null,
  allocated_kg numeric not null,
  allocations jsonb not null default '[]'::jsonb,
  unit_price_usd numeric not null,
  fx_rate_idr numeric not null,
  total_usd numeric not null,
  total_idr numeric not null,
  logistics_breakdown jsonb,
  shipping_address jsonb,
  shipment_meta jsonb,
  audit_events jsonb not null default '[]'::jsonb,
  compliance_status text not null,
  hs_code text not null,
  required_docs text[] not null default '{}',
  status text not null default 'AWAITING_EXPORTER' check (
    status in ('AWAITING_EXPORTER', 'AWAITING_SUPPLIERS', 'APPROVED_READY', 'EXPORTED', 'CANCELLED', 'REJECTED')
  ),
  escrow_status text not null default 'UNPAID' check (escrow_status in ('UNPAID', 'ESCROW_FUNDED', 'RELEASED')),
  shipment_stage text not null default 'PENDING' check (
    shipment_stage in ('PENDING', 'PREPARING', 'CUSTOMS_CLEARANCE', 'IN_TRANSIT', 'DELIVERED')
  ),
  payment_status text not null default 'UNPAID',
  payment_proof jsonb,
  dispute jsonb,
  voucher_code text,
  voucher_discount_usd numeric,
  contract_id text,
  cancelled_at timestamptz,
  cancel_reason text,
  reviewed_at timestamptz,
  exporter_approved_at timestamptz,
  all_suppliers_approved_at timestamptz,
  exported_at timestamptz,
  sha256_hash text,
  webhook_status text not null default 'PENDING',
  note text,
  buyer_note text,
  payment_deadline_at timestamptz,
  delivered_at timestamptz,
  fallback_proposal jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.agent_runs (
  id text primary key,
  exporter_id text not null references public.nusa_users(id) on delete cascade,
  ai_engine text not null default 'deterministic-fallback',
  goal text not null,
  selected_supplier_ids text[] not null default '{}',
  parsed_intent jsonb not null,
  summary text not null,
  status text not null check (status in ('COMPLETED', 'WAITING_APPROVAL', 'FAILED')),
  po_id text references public.purchase_orders(id) on delete set null,
  steps jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.nusa_users enable row level security;
alter table public.partnerships enable row level security;
alter table public.harvest_lots enable row level security;
alter table public.processed_batches enable row level security;
alter table public.batch_harvest_links enable row level security;
alter table public.purchase_orders enable row level security;
alter table public.agent_runs enable row level security;

-- Additional v4 tables (Bank Transfer Disputes, Vouchers, Chat, Reviews, Annual Fixed-Price Contracts)
create table if not exists public.vouchers (
  id text primary key,
  code text not null unique,
  seller_id text not null references public.nusa_users(id) on delete cascade,
  seller_name text not null,
  description text not null default '',
  discount_type text not null check (discount_type in ('PERCENT', 'FIXED_USD')),
  discount_value numeric not null check (discount_value > 0),
  min_qty_kg numeric,
  max_uses integer not null default 1 check (max_uses >= 1),
  max_users integer not null default 1 check (max_users >= 1),
  used_count integer not null default 0 check (used_count >= 0 and used_count <= max_uses),
  redeemed_user_ids text[] not null default '{}',
  expires_at timestamptz not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.chat_messages (
  id text primary key,
  thread_id text not null,
  buyer_id text not null references public.nusa_users(id) on delete cascade,
  seller_id text not null references public.nusa_users(id) on delete cascade,
  sender_id text not null references public.nusa_users(id) on delete cascade,
  sender_name text not null,
  sender_role text not null,
  batch_id text,
  original_text text not null,
  detected_lang text not null default 'id',
  translated_text text,
  translated_to_lang text,
  translation_engine text,
  is_ai_reply boolean not null default false,
  read_by_recipient_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.product_reviews (
  id text primary key,
  order_id text not null references public.purchase_orders(id) on delete cascade,
  batch_id text not null references public.processed_batches(id) on delete cascade,
  seller_id text not null references public.nusa_users(id) on delete cascade,
  buyer_id text not null references public.nusa_users(id) on delete cascade,
  buyer_name text not null,
  rating integer not null check (rating between 1 and 5),
  comment text not null default '',
  photo_url text,
  seller_reply text,
  seller_replied_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.nusa_notifications (
  id text primary key,
  user_id text not null references public.nusa_users(id) on delete cascade,
  type text not null default 'INFO',
  title text not null,
  body text not null default '',
  href text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.nusa_notifications enable row level security;
create index if not exists idx_nusa_notifications_user_created on public.nusa_notifications (user_id, created_at desc);

create table if not exists public.supply_contracts (
  id text primary key,
  contract_number text not null unique,
  batch_id text not null references public.processed_batches(id) on delete cascade,
  batch_code text not null,
  batch_title text not null,
  buyer_id text not null references public.nusa_users(id) on delete cascade,
  buyer_name text not null,
  seller_id text not null references public.nusa_users(id) on delete cascade,
  seller_name text not null,
  initiated_by text not null check (initiated_by in ('buyer', 'seller')),
  fixed_unit_price_usd numeric not null check (fixed_unit_price_usd > 0),
  committed_kg_per_year numeric not null check (committed_kg_per_year > 0),
  fulfilled_kg numeric not null default 0 check (fulfilled_kg >= 0),
  delivery_schedule text,
  qty_per_delivery_kg numeric,
  payment_terms text,
  start_date timestamptz not null,
  end_date timestamptz not null,
  terms text not null default '',
  status text not null check (status in ('PENDING_SELLER', 'PENDING_BUYER', 'ACTIVE', 'REJECTED', 'CANCELLED')),
  buyer_approved_at timestamptz,
  seller_approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.vouchers enable row level security;
alter table public.chat_messages enable row level security;
alter table public.product_reviews enable row level security;
alter table public.supply_contracts enable row level security;

create table if not exists public.webhook_events (
  id text primary key,
  received_at timestamptz not null default now(),
  event text not null,
  po_number text not null,
  digest text not null default ''
);
alter table public.webhook_events enable row level security;

create table if not exists public.nusa_ai_knowledge (
  id text primary key,
  kind text not null,
  input_key text not null,
  target_lang text not null default '',
  input_text text not null,
  output_json jsonb not null,
  confidence numeric not null default 0.9,
  verified_by_cloud boolean not null default false,
  correction_count integer not null default 0,
  hits integer not null default 1,
  updated_at timestamptz not null default now()
);
alter table public.nusa_ai_knowledge enable row level security;
create unique index if not exists idx_nusa_ai_knowledge_unique on public.nusa_ai_knowledge (kind, input_key, target_lang);
create index if not exists idx_nusa_ai_knowledge_kind on public.nusa_ai_knowledge (kind, updated_at desc);

create index if not exists idx_agent_runs_exporter_id on public.agent_runs (exporter_id);
create index if not exists idx_agent_runs_po_id on public.agent_runs (po_id);
create index if not exists idx_batch_harvest_links_farmer_id on public.batch_harvest_links (farmer_id);
create index if not exists idx_batch_harvest_links_lot_id on public.batch_harvest_links (harvest_lot_id);
create index if not exists idx_chat_messages_buyer_id on public.chat_messages (buyer_id);
create index if not exists idx_chat_messages_seller_id on public.chat_messages (seller_id);
create index if not exists idx_chat_messages_sender_id on public.chat_messages (sender_id);
create index if not exists idx_harvest_lots_farmer_id on public.harvest_lots (farmer_id);
create index if not exists idx_partnerships_applicant_id on public.partnerships (applicant_id);
create index if not exists idx_partnerships_target_id on public.partnerships (target_id);
create index if not exists idx_processed_batches_supplier_id on public.processed_batches (supplier_id);
create index if not exists idx_product_reviews_batch_id on public.product_reviews (batch_id);
create index if not exists idx_product_reviews_buyer_id on public.product_reviews (buyer_id);
create index if not exists idx_product_reviews_order_id on public.product_reviews (order_id);
create index if not exists idx_product_reviews_seller_id on public.product_reviews (seller_id);
create index if not exists idx_purchase_orders_exporter_id on public.purchase_orders (exporter_id);
create index if not exists idx_supply_contracts_batch_id on public.supply_contracts (batch_id);
create index if not exists idx_supply_contracts_buyer_id on public.supply_contracts (buyer_id);
create index if not exists idx_supply_contracts_seller_id on public.supply_contracts (seller_id);
create index if not exists idx_vouchers_seller_id on public.vouchers (seller_id);
