# NusaExport

**Direct-from-Origin Wholesale Coffee Export Platform & Autonomous Trade Agent** designed for a single primary customer segment: **Global Specialty Coffee Roasteries & Small-to-Medium Importers** sourcing directly from Indonesia (25 kg up to full containers), backed by a verified upstream network of **Indonesian Farmers → Mills/Suppliers → Exporters** and an **Admin Control Panel**.

Built for **Tech League 2026 — Software Development Competition (GDG on Campus IPB University)**.

## Key Features

- **Focused Target Market (Global Specialty Roasteries & Importers):** Public wholesale marketplace (`/marketplace`) with live USD/IDR pricing, automatic volume-tier discounts (-6% to -14%), product detail & GPS/EUDR farm traceability modal, and multi-supplier cart checkout.
- **Autonomous Shipping, Route, & Tariff Agent (`POST /api/marketplace/quote`, `POST /api/marketplace/checkout`):** Automatically runs 5 tool calls when a buyer shops:
  1. `analyze_cargo_volume` — computes gross weight, GrainPro bag count, and selects `Air Freight`, `Sea LCL`, `Sea FCL 20ft`, or `Domestic Cargo`.
  2. `select_port_and_carrier_route` — maps origin region to optimal Indonesian departure port (Belawan, Makassar, Panjang, or Tanjung Priok) → destination port + ETA.
  3. `calculate_shipping_and_insurance` — computes freight, export handling/phytosanitary fee, and 0.65% CIF cargo insurance.
  4. `calculate_import_duty_and_tax` — applies FTA/CEPA preferential duty schemes (ATIGA 0%, IJEPA 0%, IA-CEPA 0%, EU MFN 0% + 7% VAT, US HTS 0%, GCC 5%).
  5. `verify_export_readiness` — validates linked farmers' GPS coordinates, EUDR status, and HS Code documents.
- **Gemini Native Function-Calling Procurement Agent (`POST /api/agent/run`):** Uses `@google/genai` (`gemini-2.5-flash` with `functionDeclarations`, with automatic deterministic fallback when `GEMINI_API_KEY` is unset) to decompose natural-language procurement goals, adaptively re-plan volume under budget constraints (`replan_budget_constraint`), split allocations across multiple partnered suppliers, and stage Purchase Orders.
- **Dual Human-in-the-Loop Approval Gates + Escrow & Shipment Tracking (`POST /api/orders/[id]/approve`, `POST /api/orders/[id]/track`):**
  - **Gate 1 (Buyer / Exporter):** Reviews agent plan, pricing, and compliance before confirming.
  - **Gate 2 (Each Allocated Supplier):** Verifies stock availability (with oversell guard) and locks linked farmer lots.
  - **Post-Approval:** Escrow funding (`UNPAID → ESCROW_FUNDED → RELEASED`), live shipment tracking (`PREPARING → CUSTOMS_CLEARANCE → IN_TRANSIT → DELIVERED`), SHA-256 integrity digest, and downloadable **Export Pack PDF** (`GET /api/orders/[id]/export`).
- **Admin Control Panel (`/api/admin/users/[id]`, `/api/admin/listings/[id]`):** Dedicated admin dashboard (`adminkopi123`) to verify newly registered accounts (`NEW → VERIFIED / SUSPENDED`), curate/feature verified marketplace listings, and monitor orders & shipment stages.
- **Server-Side Data Isolation (`/api/state`):** Scopes orders, agent runs, partnerships, and user emails strictly to the authenticated user's role and ownership.

## Tech Stack

- **Framework:** Next.js 16.5 (App Router) + React 19 + TypeScript
- **AI Agent:** `@google/genai` (`gemini-2.5-flash` native function calling + deterministic fallback)
- **Styling:** Tailwind CSS v4 (`Plus Jakarta Sans`, `JetBrains Mono`)
- **Database:** Supabase PostgreSQL (`@supabase/supabase-js`) with automatic local/memory fallback
- **Documents:** `jspdf` for Export Pack PDF generation
- **Icons:** `lucide-react`
- **Deployment:** Vercel

## System Prerequisites

- Node.js `>= 20`
- npm `>= 10`
- Optional: Supabase project (`supabase/schema.sql`) and Gemini API key

## Environment Variables

Copy `.env.example` to `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
AUTH_SECRET=
GEMINI_API_KEY=
```

## Getting Started

```bash
npm install
npm run dev
```

Run tests and production build:

```bash
npm test
npm run build
```

## Usage Example

1. Open `/marketplace`, inspect a coffee batch's **Detail & Jejak Kebun Petani (EUDR)**, add items from 2 suppliers to the **Keranjang Borongan**, pick a destination country (e.g., Germany or Singapore) and shipping priority, and inspect the 5-step **Shipping & Tariff Agent** breakdown.
2. Sign in at `/login` (or register at `/register`) and complete checkout.
3. Log in as the allocated Suppliers to approve **Gate 2** stock confirmation.
4. Fund Escrow (`Danai Escrow`), download the **Export Pack PDF**, and log in as Admin (`adminkopi123`) to verify new accounts and advance shipment tracking.

## Demo Credentials

Sign in at `/login` using **Username or Email**:

- **Admin Control Panel:** `adminkopi123` / `Nusa#74Kp9mVx!28`
- **Global Buyer (Roastery):** `procurement@nordicbean.de` / `NusaMember#2026`
- **Exporter:** `exporter@nusaexport.id` / `NusaMember#2026`
- **Suppliers:** `gayo@mill.id`, `toraja@mill.id`, `lampung@mill.id` / `NusaMember#2026`
- **Farmers:** `rahmat@tani.id`, `siti@tani.id`, `yohanis@tani.id`, `made@tani.id` / `NusaMember#2026`

## License & Acknowledgments

MIT License. Live USD/IDR rates via `open.er-api.com`. All farmer, mill, buyer, and trade data are synthetic for Tech League 2026 evaluation.
