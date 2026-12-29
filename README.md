# TerraKisanix

> **Intelligence Rooted in Agriculture.**

An AI-first Smart Farming Platform for Indian farmers — built as a mobile-first, installable Progressive Web App (PWA) backed by **Supabase (PostgreSQL + pgvector + Auth + Private Storage + Edge Functions)**.

## Leadership
- **Founder:** D. Harshavardhan
- **Co-Founders:** Mohit Agarwal & K. Vignesh
- **Initial Validation Regions:** Telangana & Andhra Pradesh (Pan-India ready)
- **Languages:** English (`en`), Telugu (`te`), Hindi (`hi`) — extensible via `src/lib/i18n.tsx`

---

## Tech Stack
- **Frontend:** React 19, TypeScript, Vite 6, Tailwind CSS v4, React Router v7, TanStack Query v5, React Hook Form + Zod, Recharts, Lucide Icons, Sonner
- **PWA:** `vite-plugin-pwa` (Web App Manifest, Service Worker, offline shell, install prompt)
- **Backend:** Supabase (`hvuabduxnjhxpzhoggne`, `ap-south-1`), PostgreSQL 17 with `pgvector` & `pg_trgm`, Row Level Security (RLS), Private Storage Buckets (`crop-scans`, `diary-attachments`, `expert-credentials`), and 5 Edge Functions:
  - `ai-saathi` — Multilingual RAG + consent-based Farm Memory assistant
  - `crop-scan` — Private image download + vision AI structured crop assessment
  - `knowledge-ingest` — Admin-only document chunking + pgvector embedding ingestion
  - `weather-proxy` — Live Open-Meteo geocoding & 5-day forecast proxy (no fabricated weather)
  - `agri-checkout` — Server-validated order creation (reports `configuration_required` until live payment gateway keys are added)

---

## Implemented Modules
1. **Landing & Brand System** — Custom SVG TerraKisanix logo, deep forest/emerald/harvest palette, Telugu/Hindi/English font stack, leadership credit
2. **Authentication & 6-Step Onboarding** — Register (Farmer / Expert / Service Provider), Login, Forgot Password, Session persistence, Language -> Profile -> Location -> First Farm -> First Field -> First Crop
3. **Home Dashboard** — Real Supabase counts, live Open-Meteo weather card, active crop cards, recent scans/chats/notifications, empty-state onboarding invite
4. **My Farm** — Multiple farms, individual fields (`farm_fields`), persistent crop cycles (`crops`), `crop_catalogue` suggestions, growth stage updates
5. **AI Saathi** — Multilingual chat, conversation history, consent-aware Farm Memory toggle, Web Speech API voice input, verified knowledge source citations, feedback rating
6. **Crop Scan** — Camera capture / upload with client-side compression, private storage upload, structured assessment output, uncertainty & limitation notices, 1-click Expert Connect handoff
7. **Crop Health Journey** — Chronological timeline combining sowing, scans, follow-up observations with optional photos, farm diary entries, and expert enquiries
8. **Expert Connect** — Verified expert directory, farmer enquiries with optional scan sharing, private expert credential upload, admin-gated verification workflow
9. **Weather Intelligence** — Live observations vs 5-day forecast via Open-Meteo with provider attribution and last-updated timestamp
10. **Farm Diary & Expenses** — Real income/expense ledger with category bar chart (only rendered when actual records exist) + field activity log
11. **Government Schemes** — Official portal directory (`PM-KISAN`, `PMFBY`, `Soil Health Card`) with disclaimers
12. **Notifications** — Real notification center + opt-in preferences saved in `profiles.notification_preferences`
13. **Mandi Prices, Crop Marketplace, Equipment Rental, Agri Store** — Real DB-backed early-preview architectures with honest configuration notices (no fake prices or fake payment success)
14. **Admin Dashboard** — Protected by role-based RLS (`private.is_admin()`): overview stats, expert verification with audit logs, RAG document ingestion, user list, crop catalogue CRUD, API usage telemetry

---

## Database Security & Enhancements
See [`supabase/migrations/0001_terrakisanix_enhancements.sql`](supabase/migrations/0001_terrakisanix_enhancements.sql). Highlights:
- Fixed RLS join bug in `public.product_orders` (`poi.order_id = product_orders.id`)
- Added `farm_fields`, `crop_scan_followups`, `consents`, `api_usage_logs`, and `crop_catalogue` (seeded with 12 Pan-India / Telangana / AP reference crops)
- Added `notification_preferences` on `profiles` and clinical intake columns on `crop_scans`
- Added owner DELETE policy on private storage buckets for user data deletion workflows
- All tables enforce Row Level Security (`TO authenticated` / `TO anon` with `(select auth.uid())` predicates); role escalation is blocked by `private.guard_profile_update()` trigger.

---

## Setup & Environment Variables
1. Copy `.env.example` to `.env` and fill in your public Supabase values:
   ```bash
   VITE_SUPABASE_URL=https://hvuabduxnjhxpzhoggne.supabase.co
   VITE_SUPABASE_ANON_KEY=your-publishable-key
   ```
2. **Never** put `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, or payment gateway secrets in frontend `.env`. Set them in **Supabase Dashboard -> Edge Functions -> Secrets**:
   - `GEMINI_API_KEY` — enables live AI Saathi, Crop Scan vision analysis, and pgvector embeddings in `knowledge-ingest`
   - `RAZORPAY_KEY_ID` & `RAZORPAY_KEY_SECRET` — enables live Agri Store checkout payments
3. Run locally:
   ```bash
   npm install
   npm run dev
   ```
4. Verify checks:
   ```bash
   npm run typecheck
   npm test
   npm run build
   ```

---

## Strict Honesty Status
Integrations ready for credentials (no fake fallbacks used):
- **`GEMINI_API_KEY`** (Supabase Edge Function Secret) — required for live AI Saathi replies, Crop Scan image analysis, and embedding generation. When unset, Edge Functions return `status: "configuration_required"` and the UI displays an honest notice while still saving uploaded crop photos privately.
- **Official Mandi API Feed** — `market_prices` schema & UI are ready; automated AGMARKNET/data.gov.in sync requires authorized API credentials.
- **`RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET`** — required for live Agri Store payment capture.
- **Open-Meteo Weather** — **live and requires no API key** via the `weather-proxy` Edge Function.
