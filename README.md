# NusaExport

B2B coffee supply-to-export platform connecting **Petani (Farmers) → Pengelola (Processors/Cooperatives) → Pengekspor (Exporters)** with an autonomous procurement & export-readiness AI agent and dual **Human-in-the-Loop (HITL)** approval gates.

Built for **Tech League 2026 — Software Development Competition (GDG on Campus IPB University)**.

## Key Features

- **3-Actor B2B Workflow**: Switch seamlessly between **Pengekspor**, **Pengelola**, and **Petani** roles to manage the complete supply chain from farm harvest lot to export-ready Purchase Order.
- **Autonomous Procurement Agent (`POST /api/agent/run`)**: Decomposes natural-language procurement goals into 6 auditable tool steps:
  1. `decompose_goal` — parses variety, volume, cupping threshold, destination, and Incoterms.
  2. `query_processed_batches` — matches and allocates ready stock from processors.
  3. `verify_farm_traceability` — validates GPS coordinates and EUDR deforestation-free flags on linked farmer lots.
  4. `fetch_fx_and_cost` — fetches live USD/IDR exchange rate (`open.er-api.com`, cached fallback) and calculates FOB/CIF totals.
  5. `check_export_compliance` — checks HS code and mandatory export documents for DE, JP, and US.
  6. `stage_purchase_order` — creates a staged PO and pauses at **Gate 1**.
- **Dual Human-in-the-Loop Approval Gates (`POST /api/orders/[id]/approve`)**:
  - **Gate 1 (Pengekspor):** Reviews allocated batches, pricing, FX, and compliance before approving the PO.
  - **Gate 2 (Pengelola):** Confirms physical stock, locks linked farmer lots, generates a **SHA-256 integrity digest**, and dispatches stakeholder confirmation (`dispatch_stakeholder_webhook`).
- **Export Pack PDF (`GET /api/orders/[id]/export`)**: Generates a downloadable Purchase Order + Traceability Chain + Export Document Checklist PDF once both approval gates pass.
- **Supabase Ready with Zero-Config Fallback**: Works with Supabase PostgreSQL (`supabase/schema.sql`) when environment variables are set, and automatically falls back to a seeded local/memory store when unset so smoke tests work immediately.

## Tech Stack

- **Framework:** Next.js 16 (App Router) + React 19 + TypeScript
- **Styling:** Tailwind CSS v4 (`Plus Jakarta Sans`, `JetBrains Mono`)
- **Database:** Supabase PostgreSQL (`@supabase/supabase-js`) with automatic local/memory fallback
- **Documents:** `jspdf` for Export Pack PDF generation
- **Icons:** `lucide-react`
- **Deployment:** Vercel

## System Prerequisites

- Node.js `>= 20`
- npm `>= 10`
- Optional: Supabase project for persistent PostgreSQL storage

## Environment Variables

Copy `.env.example` to `.env.local` (all optional for demo mode):

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
GEMINI_API_KEY=
```

To enable Supabase persistence, run [supabase/schema.sql](supabase/schema.sql) in your Supabase SQL Editor and add the keys above to `.env.local` and your Vercel project environment variables.

## Getting Started

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

To run the core logic self-check and production build:

```bash
npm test
npm run build
```

## Usage Example

1. Open the **Petani** tab and log a new harvest lot with GPS coordinates and EUDR verification status.
2. Switch to **Pengelola**, select available harvest lots of the same variety, and create a processed batch with cupping score and FOB price.
3. Switch to **Pengekspor**, enter a goal such as `Siapkan 1.5 ton Arabika Gayo cupping >= 85 CIF Jerman`, and click **Jalankan agen**.
4. Inspect the 6-step tool-calling execution trace, then click **Setujui Gate 1**.
5. Switch to **Pengelola** (badge shows pending PO) and click **Konfirmasi & Kunci Lot** (**Gate 2**).
6. Return to **Pengekspor** and click **Unduh Export Pack PDF**.

## Demo Credentials

No login is required for the public evaluation demo. Use the role switcher (**Pengekspor / Pengelola / Petani**) in the top navigation bar to test all three B2B perspectives. All farmer, cooperative, batch, and buyer records are synthetic data created for demonstration.

## License & Acknowledgments

MIT License. Exchange rates provided by `open.er-api.com`. All coffee supply-chain data is synthetic for Tech League 2026 evaluation.
