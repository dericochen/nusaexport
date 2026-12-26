# NusaExport

**Direct-from-Origin Wholesale Coffee Export Platform & Multi-Turn Agentic Trade Assistant** focused on **Global Specialty Coffee Roasteries & Importers** sourcing directly from **Indonesian Farmers & Cooperatives (`Petani / Koperasi`)** across 38 provinces — from 1 kg roast samples up to container volumes — with transparent transfer verification, admin mediation, and dual human-in-the-loop approval gates.

Built for **Tech League 2026 — Software Development Competition (GDGoC IPB University)**.  
Live Demo: https://nusaexport.vercel.app

## Key Features

- **50-Origin Catalog Across All 38 Indonesian Provinces (`/marketplace`):** Real unbranded CC-licensed/Unsplash coffee photography (cropped to uniform 16:9), search, filter by variety/province/verified status, sort (cupping / price / stock), persistent multi-seller cart (login required), sample mode (`1 kg`), and EUDR farm traceability modal. *(Note: catalog cooperatives and `SCA-ID-*.pdf` filenames are synthetic demo data for evaluation.)*
- **Multi-Turn Gemini Function-Calling Procurement Agent (`POST /api/agent/run`):**
  - Available to both **`buyer`** and **`exporter`** accounts.
  - Uses `@google/genai` (`gemini-3.5-flash-lite`, server-side `GEMINI_API_KEY` only) in a **multi-turn tool loop** (`functionCalls → executeTool → functionResponse`) with 5 real backend tools:
    1. `search_ready_batches` — live DB allocation & budget-constrained re-planning (cleanly returns `FAILED` if budget cannot afford ≥1 kg; never stages `$0/kg` POs).
    2. `fetch_live_fx_rate` — live USD/IDR exchange rate via `open.er-api.com`.
    3. `verify_eudr_traceability` — validates linked farmers' GPS bounds & EUDR status.
    4. `check_export_compliance_and_tariff` — deterministic HS code, verified duty/VAT table (e.g., Germany `DE`: 0% duty + **7% reduced import VAT** for green coffee under UStG Anlage 2), and mandatory document checklist.
    5. `stage_purchase_order` — pauses explicitly at **Gate 1** human approval before routing to sellers (**Gate 2**).
- **Shipping Route & Landed-Cost Estimator (`POST /api/marketplace/quote`, `POST /api/marketplace/checkout`):**
  - Cross-checks destination city against country using OpenStreetMap Nominatim (rejects mismatches like *"Medan, Germany"* with HTTP `400`).
  - Computes real Haversine distance (km), compares nearby seaports/airports or domestic Indonesian couriers (`JNE JTR`, `J&T Cargo`, `Ninja Xpress`, `Pos Indonesia`), **deterministically calculates CIF marine insurance (`0.65%` of `subtotal + freight + last-mile`)**, duties, and VAT from verified tariff tables.
  - Note: freight rates are **distance-and-FX-grounded AI estimates** (not direct binding carrier API quotes); final freight is confirmed at dispatch.
- **Direct Transfer Verification, Admin Dispute Mediation & Annual Fixed-Price Contracts:**
  - Multi-seller bank transfer instructions (`sellerBankAccounts`), buyer proof upload (served securely via authorized `GET /api/orders/[id]/proof`), mandatory seller bank-mutation form for disputes, cancellation locked once `shipmentStage !== 'PENDING'` or payment proof is submitted, stock restored on approved refunds, star ratings after `DELIVERED`.
  - Negotiation vouchers redeemed via **atomic PostgreSQL RPC (`redeem_voucher_atomic`)** and **scoped strictly to the issuing seller's items** in multi-seller carts.
  - Dual-approval **1-year fixed-price supply contracts** tracking `fulfilled_kg` vs `committed_kg_per_year`.
  - Cross-language **AI Trade Chat** (`POST /api/chat`) with automatic language detection & translation.
  - Downloadable **Export Pack PDF** (`GET /api/orders/[id]/export`) & **Buyer/Seller User Guides** (`GET /api/guides/[role]`).
- **Security & Reliability Hardening:**
  - Fail-closed `AUTH_SECRET` in production; random per-user scrypt password salts (`salt:hash`) for **all** accounts; HMAC-SHA256 signed webhooks (`X-NusaExport-Signature`) persisted in `webhook_events`; `POST /api/partnerships` always requires recipient consent (`PENDING`); explicit allowlist PII projection in `/api/state`; HTML escaping in Resend emails; hardened CSP/security headers (`next.config.ts`); sliding-window rate limiting on auth & AI routes; multilingual prompt-injection & negative-quantity guardrails; non-destructive `supabase/schema.sql` with 20 FK covering indexes and atomic stock RPC (`adjust_batch_stock_atomic`).
- **Responsive Coffee × Nusantara UI (`ID/EN`):** Archivo Black + Manrope design tokens, Batik Kawung/Ulos/Songket/Tenun motifs, CSS keyframe & scroll-reveal motion respecting `prefers-reduced-motion`.

## Tech Stack & Dependency Licenses

| Package | Purpose | License |
| :--- | :--- | :--- |
| `next` (`16.5.3`) | Full-stack React App Router framework | MIT |
| `react` / `react-dom` (`19.3.1`) | UI library | MIT |
| `@google/genai` (`^3.12.0`) | Server-side Gemini multi-turn function calling | Apache-2.0 |
| `@supabase/supabase-js` (`^2.49.1`) | PostgreSQL client, RLS, atomic RPCs | MIT |
| `jspdf` (`^4.2.1`) | Export Pack & User Guide PDF generation | MIT |
| `lucide-react` (`^1.94.0`) | Line icon set | ISC |
| `tailwindcss` (`v4`) | Design tokens & styling | MIT |

## System Prerequisites

- Node.js `>= 20`
- npm `>= 10`
- Supabase PostgreSQL project (`supabase/schema.sql`) and server-side `GEMINI_API_KEY` (optional deterministic fallback works without key)

## Environment Variables

Copy `.env.example` to `.env.local` (all secrets are **server-side only**):

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
AUTH_SECRET=          # Required in production (>=16 chars)
WEBHOOK_SECRET=       # Optional dedicated HMAC key (defaults to AUTH_SECRET)
GEMINI_API_KEY=       # Server-side Gemini API key
RESEND_API_KEY=       # Server-side Resend API key for password reset / verification
EMAIL_FROM="NusaExport <noreply@yourdomain.com>"
NEXT_PUBLIC_APP_URL=https://nusaexport.vercel.app
```

## Getting Started

```bash
npm install
npm run dev
```

Verify types, lint, unit tests, and production build:

```bash
npx tsc --noEmit
npm run lint
npm test
npm run build
```

## Usage Example

1. Browse `/marketplace` (toggle `ID`/`EN`), run natural-language AI search (e.g., *"kopi termurah di sumatera utara"*), inspect EUDR traceability, and add coffees to the cart.
2. Sign in at `/login` (or register as `Buyer` or `Seller` at `/register`), save a cascading full address (Country → Province → City → District → Village), and preview port/courier options & deterministic duties/VAT before checkout.
3. From `/dashboard`, run the **Multi-Turn AI Procurement Agent**, approve **Gate 1**, confirm **Gate 2** as the allocated Seller (triggers HMAC-signed webhook + SHA-256 digest + atomic stock deduction), upload transfer proofs, and download the **Export Pack PDF**.

## Demo Credentials

*Synthetic evaluation accounts for Tech League 2026 only — set custom passwords via `ADMIN_SEED_PASSWORD` / `DEMO_MEMBER_PASSWORD` when self-hosting:*

- **Buyer (Demo):** `buyer123` / *(provided in competition submission form)*
- **Seller (Demo, 13 active origins):** `seller123` / *(provided in competition submission form)*
- **Admin Control Panel:** `adminkopi123` / *(provided privately to judges upon request; rotated out of public docs)*

## License & Acknowledgments

- **Code License:** [MIT License](./LICENSE)
- **Live Data Services:** USD/IDR FX via `open.er-api.com`; geocoding via OpenStreetMap Nominatim; Indonesian administrative regions via Emsifa (`api-wilayah-indonesia`).
- **Photography Credits:** Unbranded coffee photographs in `public/images/coffee/` sourced from **Unsplash** under the Unsplash License (free for commercial & non-commercial use without attribution required; credited here for competition compliance). Hero/slide photography created specifically for NusaExport.
- **AI Assistance Disclosure:** AI coding assistance used during scaffolding, auditing, and refactoring is formally declared in the team's *Surat Pernyataan Orisinalitas*.
