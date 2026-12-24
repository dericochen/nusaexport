-- NusaExport — B2B Coffee Supply Chain & Export Readiness Schema (Supabase / PostgreSQL)
-- Safe to run on a dedicated NusaExport Supabase project. Drops and recreates NusaExport tables.

create extension if not exists "pgcrypto";

drop table if exists public.agent_runs cascade;
drop table if exists public.purchase_orders cascade;
drop table if exists public.batch_harvest_links cascade;
drop table if exists public.processed_batches cascade;
drop table if exists public.harvest_lots cascade;

create table public.harvest_lots (
  id text primary key,
  code text not null unique,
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
  status text not null default 'AVAILABLE' check (status in ('AVAILABLE', 'BATCHED', 'LOCKED')),
  harvested_at timestamptz not null default now()
);

create table public.processed_batches (
  id text primary key,
  code text not null unique,
  processor_name text not null,
  region text not null,
  variety text not null check (variety in ('Arabika', 'Robusta', 'Liberika')),
  process_method text not null check (process_method in ('Washed', 'Wet-Hulled', 'Natural', 'Honey')),
  ready_kg numeric not null check (ready_kg > 0),
  available_kg numeric not null check (available_kg >= 0),
  moisture_pct numeric not null,
  cupping_score numeric not null check (cupping_score >= 60 and cupping_score <= 100),
  unit_price_usd numeric not null check (unit_price_usd > 0),
  status text not null default 'READY' check (status in ('READY', 'RESERVED', 'EXPORTED')),
  created_at timestamptz not null default now()
);

create table public.batch_harvest_links (
  batch_id text not null references public.processed_batches(id) on delete cascade,
  harvest_lot_id text not null references public.harvest_lots(id) on delete cascade,
  allocated_kg numeric not null check (allocated_kg > 0),
  primary key (batch_id, harvest_lot_id)
);

create table public.purchase_orders (
  id text primary key,
  po_number text not null unique,
  exporter_name text not null,
  buyer_name text not null,
  destination_country text not null check (destination_country in ('DE', 'JP', 'US')),
  incoterms text not null check (incoterms in ('FOB', 'CIF')),
  variety text not null,
  requested_kg numeric not null,
  allocated_kg numeric not null,
  batch_ids text[] not null default '{}',
  unit_price_usd numeric not null,
  fx_rate_idr numeric not null,
  total_usd numeric not null,
  total_idr numeric not null,
  compliance_status text not null,
  hs_code text not null,
  required_docs text[] not null default '{}',
  status text not null default 'AWAITING_EXPORTER' check (
    status in ('AWAITING_EXPORTER', 'AWAITING_PROCESSOR', 'APPROVED_READY', 'EXPORTED', 'REJECTED')
  ),
  exporter_approved_at timestamptz,
  processor_approved_at timestamptz,
  exported_at timestamptz,
  sha256_hash text,
  webhook_status text not null default 'PENDING',
  note text,
  created_at timestamptz not null default now()
);

create table public.agent_runs (
  id text primary key,
  goal text not null,
  parsed_intent jsonb not null,
  summary text not null,
  status text not null check (status in ('COMPLETED', 'WAITING_APPROVAL', 'FAILED')),
  po_id text references public.purchase_orders(id) on delete set null,
  steps jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- Enable RLS; server routes use SUPABASE_SERVICE_ROLE_KEY. Public read allowed for demo smoke test.
alter table public.harvest_lots enable row level security;
alter table public.processed_batches enable row level security;
alter table public.batch_harvest_links enable row level security;
alter table public.purchase_orders enable row level security;
alter table public.agent_runs enable row level security;

create policy "Allow public read harvest_lots" on public.harvest_lots for select using (true);
create policy "Allow public read processed_batches" on public.processed_batches for select using (true);
create policy "Allow public read batch_harvest_links" on public.batch_harvest_links for select using (true);
create policy "Allow public read purchase_orders" on public.purchase_orders for select using (true);
create policy "Allow public read agent_runs" on public.agent_runs for select using (true);
