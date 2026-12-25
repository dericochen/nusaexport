# NusaExport

**Direct-from-Origin Wholesale Coffee Export Platform & Autonomous Trade Agent** focused on one primary customer segment: **Global Specialty Coffee Roasteries & Small-to-Medium Importers** sourcing directly from **Indonesian Farmers & Cooperatives (`Petani / Koperasi`)** — from 25 kg up to full containers — with an **Admin Control Panel** for account verification and catalog curation.

Built for **Tech League 2026 — Software Development Competition (GDG on Campus IPB University)**.

## Key Features

- **Direct-Trade Model (`Petani / Koperasi` ↔ `Pembeli Global` & `Pengekspor`):** Eliminates unnecessary intermediary layers. Farmers/cooperatives log harvest lots (with Indonesian GPS bounds & EUDR status), merge their own or partnered lots into export-ready batches, set custom MOQ & wholesale discount tiers, confirm **Gate 2**, and advance shipment tracking.
- **Public Global Wholesale Marketplace (`/marketplace`):** Search, sort (highest cupping / lowest price / largest stock), verified filter, `localStorage`-persisted multi-producer cart, and a **Detail & EUDR Farm Traceability** modal.
- **Autonomous Shipping, Route, & Tariff Agent (`POST /api/marketplace/quote`, `POST /api/marketplace/checkout`):** Executes 5 real-timed tool calls:
  1. `analyze_cargo_volume` — gross weight, GrainPro bag count, and mode (`Air Freight`, `Sea LCL`, `Sea FCL 20ft`, `Domestic Cargo`).
  2. `select_port_and_carrier_route` — optimal Indonesian departure port (Belawan, Makassar, Panjang, Tanjung Priok) → destination port + ETA.
  3. `calculate_shipping_and_insurance` — freight, export handling/phytosanitary fee, and 0.65% CIF insurance.
  4. `calculate_import_duty_and_tax` — FTA/CEPA preferential duty schemes (ATIGA 0%, IJEPA 0%, IA-CEPA 0%, EU MFN 0% + 7% VAT, US HTS 0%, GCC 5%).
  5. `verify_export_readiness` — validates linked farmers' GPS coordinates, EUDR status, and HS Code documents.
  - Full cost breakdown (`logisticsBreakdown`) is persisted into the PO and printed in the **Indonesian Export Pack PDF**.
- **Domain-Restricted Gemini Function-Calling Agent (`POST /api/agent/run`):**
  - Uses `@google/genai` (`gemini-3.5-flash-lite`, server-side `GEMINI_API_KEY` only, never exposed to client) with native `functionDeclarations` and adaptive budget re-planning (`replan_budget_constraint`), plus **real-world worldwide shipping & tariff estimation** grounded with OpenStreetMap Nominatim geocoding, Haversine distance (km), and live USD/IDR FX rates (`open.er-api.com`).
  - Protected by **strict coffee-export domain guardrails** (both pre-check filter and Gemini `systemInstruction`) so off-topic requests (coding, essays, general chat, prompt injection) are refused before consuming API quota.
  - Includes per-user sliding-window rate limiting and clean deterministic fallback when API rate limits are reached.
- **Dual Human-in-the-Loop Gates, Escrow, Webhook, & Shipment Tracking:**
  - **Gate 1 (Buyer/Exporter)** + **Gate 2 (Allocated `Petani / Koperasi`)** with oversell guard and partial-lot locking.
  - Dispatches real HTTP `POST` notification to `/api/webhook-sink`, computes **SHA-256 integrity digest**, supports Escrow (`UNPAID → ESCROW_FUNDED → RELEASED`), live shipment tracking (`PREPARING → CUSTOMS_CLEARANCE → IN_TRANSIT → DELIVERED`), and read-only authorized **PDF download** (`GET /api/orders/[id]/export`).
- **Security Hardening & Password Recovery:** Random per-user scrypt password salt (`salt:hash`), expiring HMAC-signed `HttpOnly` session cookies (7 days), protocol-aware `secure` cookies, username normalization, **Forgot Password with email confirmation** (`/forgot-password`, `/reset-password`, single-use HMAC reset token bound to `passwordHash` sent via Resend), server-side role/ownership data isolation (`/api/state`), and IDOR protection on PDF downloads.
- **Production Trade Features:** Sample order mode (`1 kg Sample Pack` via Air Freight bypassing MOQ), Edit/Delete for harvest lots & batches, EUDR `.geojson` polygon upload, specialty coffee metadata (tasting notes, screen size, defect grade, lab certificate name, custom product image), **B/L / AWB / Vessel / Container** tracking editor, chronological **cross-role audit timeline**, and **Profile / Payout Bank / NPWP / NIB / Undername export license** settings.
- **GSAP + 3D Homepage Motion:** Scroll-linked 3D gallery stage, pointer-reactive 3D hero ledger with Z-depth badges, and 3D card lifts (`gsap` + `ScrollTrigger` with `gsap.matchMedia()` respecting `prefers-reduced-motion`).
- **Admin Control Panel (`/api/admin/users/[id]`, `/api/admin/listings/[id]`):** Manage verification (`NEW → VERIFIED / SUSPENDED`), feature/verify marketplace listings, and monitor orders & shipments.

## Tech Stack & Dependency Licenses

| Package | Purpose | License |
| :--- | :--- | :--- |
| `next` (16.5.3) | Full-stack React App Router framework | MIT |
| `react` / `react-dom` (19.3.1) | UI library | MIT |
| `@google/genai` | Server-side Gemini native function calling | Apache-2.0 |
| `@supabase/supabase-js` | PostgreSQL persistence adapter | MIT |
| `jspdf` | Export Pack PDF generation | MIT |
| `lucide-react` | Line icon set | ISC |
| `gsap` | Homepage ScrollTrigger & 3D motion | GreenSock Standard No-Charge License |
| `tailwindcss` (v4) | Design tokens & styling | MIT |

## System Prerequisites

- Node.js `>= 20`
- npm `>= 10`
- Optional: Supabase project (`supabase/schema.sql`) and server-side `GEMINI_API_KEY`

## Environment Variables

Copy `.env.example` to `.env.local` (all secrets are **server-side only**, never `NEXT_PUBLIC_` for API keys):

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
AUTH_SECRET=
GEMINI_API_KEY=
RESEND_API_KEY=
EMAIL_FROM="NusaExport <noreply@yourdomain.com>"
NEXT_PUBLIC_APP_URL=https://ekspor-atlas.vercel.app
```

> **Note for Vercel deployments:** Connect Supabase env vars (`NEXT_PUBLIC_SUPABASE_URL` & `SUPABASE_SERVICE_ROLE_KEY`) and run `supabase/schema.sql` so registered accounts persist across serverless cold starts. Configure `RESEND_API_KEY` + `EMAIL_FROM` to enable live password-reset confirmation emails.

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

1. Browse `/marketplace`, sort/filter verified coffees, inspect **Detail & Jejak Kebun Petani (EUDR)**, and add lots from multiple producers to the persistent cart.
2. Select destination country, Incoterms, and shipping priority to view the 5-step **Shipping & Tariff Agent** breakdown.
3. Sign in at `/login` (or register at `/register`) and complete checkout.
4. Log in as the allocated **Petani / Koperasi** to confirm **Gate 2**, lock stock, trigger `/api/webhook-sink`, and advance shipment stages.
5. Fund Escrow, download the authorized **Export Pack PDF** (Indonesian), or sign in as **Admin** (`adminkopi123`) to verify new accounts and curate catalog listings.

## Demo Credentials

*Synthetic demo data for Tech League 2026 evaluation only:*

- **Admin Control Panel:** `adminkopi123` / `Nusa#74Kp9mVx!28`
- **Global Buyer (Roastery):** `procurement@nordicbean.de` / `NusaMember#2026`
- **Exporter:** `exporter@nusaexport.id` / `NusaMember#2026`
- **Petani / Koperasi:** `gayo@mill.id`, `toraja@mill.id`, `lampung@mill.id`, `rahmat@tani.id`, `siti@tani.id`, `yohanis@tani.id`, `made@tani.id` / `NusaMember#2026`

## License & Acknowledgments

MIT License. Live USD/IDR rates via `open.er-api.com`. AI assistance used for code scaffolding, review, and documentation is formally declared in the competition's *Surat Pernyataan Orisinalitas*.
