-- NusaExport v3 — Global Coffee Marketplace, Multi-Account B2B, & Admin Control Schema (Supabase / PostgreSQL)

create extension if not exists "pgcrypto";

drop table if exists public.agent_runs cascade;
drop table if exists public.purchase_orders cascade;
drop table if exists public.batch_harvest_links cascade;
drop table if exists public.processed_batches cascade;
drop table if exists public.harvest_lots cascade;
drop table if exists public.partnerships cascade;
drop table if exists public.nusa_users cascade;

create table public.nusa_users (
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
  use_consolidator_license boolean not null default false,
  saved_addresses jsonb not null default '[]'::jsonb,
  email_verified boolean not null default false,
  verified boolean not null default false,
  verification_status text not null default 'NEW' check (verification_status in ('NEW', 'VERIFIED', 'SUSPENDED')),
  created_at timestamptz not null default now()
);

create table public.partnerships (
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

create table public.harvest_lots (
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

create table public.processed_batches (
  id text primary key,
  code text not null unique,
  supplier_id text not null references public.nusa_users(id) on delete cascade,
  processor_name text not null,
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
  image_url text not null default '/images/slide-mill.jpg',
  status text not null default 'READY' check (status in ('READY', 'RESERVED', 'EXPORTED')),
  created_at timestamptz not null default now()
);

create table public.batch_harvest_links (
  batch_id text not null references public.processed_batches(id) on delete cascade,
  harvest_lot_id text not null references public.harvest_lots(id) on delete cascade,
  farmer_id text not null references public.nusa_users(id) on delete cascade,
  allocated_kg numeric not null check (allocated_kg > 0),
  primary key (batch_id, harvest_lot_id)
);

create table public.purchase_orders (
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
    status in ('AWAITING_EXPORTER', 'AWAITING_SUPPLIERS', 'APPROVED_READY', 'EXPORTED', 'REJECTED')
  ),
  escrow_status text not null default 'UNPAID' check (escrow_status in ('UNPAID', 'ESCROW_FUNDED', 'RELEASED')),
  shipment_stage text not null default 'PENDING' check (
    shipment_stage in ('PENDING', 'PREPARING', 'CUSTOMS_CLEARANCE', 'IN_TRANSIT', 'DELIVERED')
  ),
  exporter_approved_at timestamptz,
  all_suppliers_approved_at timestamptz,
  exported_at timestamptz,
  sha256_hash text,
  webhook_status text not null default 'PENDING',
  note text,
  created_at timestamptz not null default now()
);

create table public.agent_runs (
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
