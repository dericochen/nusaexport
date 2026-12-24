# NusaExport

Multi-account B2B coffee supply-to-export platform connecting **Petani (Farmers) → Supplier/Pengelola (Mills & Cooperatives) → Pengekspor (Exporters)** with partnership applications, multi-supplier sourcing, an autonomous procurement AI agent, and multi-party **Human-in-the-Loop (HITL)** approval gates.

Built for **Tech League 2026 — Software Development Competition (GDG on Campus IPB University)**.

## Key Features

- **Individual Accounts & Session Auth (`/api/auth/login`, `/api/auth/register`, `/api/auth/logout`)**: Separate accounts per Farmer, Supplier, and Exporter with scrypt password hashing and HMAC-signed `HttpOnly` session cookies, plus 1-click demo account login for evaluation.
- **B2B Partnership & Selection Workflow (`/api/partnerships`, `/api/partnerships/[id]/decide`)**:
  - **Petani** can apply to one or more **Suppliers** with proposed farm-gate pricing and pitch.
  - **Supplier** can approve/reject incoming Farmer applications, select additional Farmers, combine multiple partnered Farmers' lots into export-ready batches, and apply to **Exporters**.
  - **Pengekspor** can approve/reject incoming Supplier applications and select multiple Suppliers to source from.
- **Multi-Supplier Autonomous Procurement Agent (`POST /api/agent/run`)**: Decomposes an Exporter's high-level goal into 6 tool calls (`decompose_goal`, `query_multi_supplier_stock`, `verify_farm_traceability`, `fetch_fx_and_cost`, `check_export_compliance`, `stage_multi_supplier_po`) and automatically splits volume across multiple selected Suppliers (e.g. `2.2 ton Arabika` → `1,800 kg Gayo Highland Mill` + `400 kg Toraja Origin Mill`).
- **Multi-Party Human-in-the-Loop Approval Gates (`POST /api/orders/[id]/approve`)**:
  - **Gate 1 (Pengekspor):** Reviews multi-supplier allocation, FX, and compliance before approving the PO.
  - **Gate 2 (Each Allocated Supplier):** Every selected Supplier logs into their own account to confirm their allocation and lock linked Farmer lots. Only after **all** selected Suppliers confirm does the system generate the **SHA-256 digest**, dispatch stakeholder webhooks, and unlock the **Export Pack PDF**.
- **Export Pack PDF (`GET /api/orders/[id]/export`)**: Generates a downloadable Multi-Supplier Purchase Order, Farmer-to-Supplier GPS/EUDR Traceability Chain, and Export Document Checklist PDF.

## Tech Stack

- **Framework:** Next.js 16 (App Router) + React 19 + TypeScript
- **Styling:** Tailwind CSS v4 (`Plus Jakarta Sans`, `JetBrains Mono`)
- **Database:** Supabase PostgreSQL (`@supabase/supabase-js`) with automatic local/memory fallback
- **Documents:** `jspdf`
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
AUTH_SECRET=
GEMINI_API_KEY=
```

Run [supabase/schema.sql](supabase/schema.sql) in your Supabase SQL Editor and add the Supabase keys above to `.env.local` and Vercel environment variables.

## Getting Started

```bash
npm install
npm run dev
```

Run self-checks and production build:

```bash
npm test
npm run build
```

## Usage Example

1. Sign in as **Petani** (`made@tani.id` / `demo1234`) → log a harvest lot and apply to **Gayo Highland Mill**.
2. Switch to **Supplier** (`gayo@mill.id` / `demo1234`) → approve I Made Wijaya in **Pengajuan & Pilih Petani** → create a processed batch combining multiple farmers' lots.
3. Switch to **Pengekspor** (`exporter@nusaexport.id` / `demo1234`) → select **Gayo Highland Mill** + **Toraja Origin Mill**, run the agent with `Siapkan 2.2 ton Arabika cupping >= 85 CIF Jerman`, inspect the 6-step tool trace, and click **Setujui Gate 1**.
4. Switch to each allocated Supplier (`gayo@mill.id`, then `toraja@mill.id`) to confirm **Gate 2**.
5. Return to **Pengekspor** and download the **Export Pack PDF** with full traceability and SHA-256 digest.

## Demo Credentials

Password for all demo accounts: `demo1234` (1-click sign-in is also available on the landing screen):

- **Pengekspor:** `exporter@nusaexport.id`, `sourcing@archipelagocoffee.id`
- **Supplier:** `gayo@mill.id`, `toraja@mill.id`, `lampung@mill.id`
- **Petani:** `rahmat@tani.id`, `siti@tani.id`, `yohanis@tani.id`, `slamet@tani.id`, `made@tani.id`

## License & Acknowledgments

MIT License. Live exchange rates via `open.er-api.com`. All user, farm, batch, and trade data are synthetic for Tech League 2026 evaluation.
