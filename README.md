# NutriVision AI

**Bilingual (English + Hindi) Indian Meal, Packet Label & 3D Body Nutrition Intelligence**

🌐 **Live Web App:** [https://nutrilens-ai-sepia.vercel.app](https://nutrilens-ai-sepia.vercel.app)  
📱 **Android Package:** `com.nutrivision.app` (Capacitor 9 + signed Release APK at `/downloads/nutrivision.apk`)

NutriVision turns plate photos, voice/text meal descriptions (in English, Hindi, and Hinglish), packaged food nutrition panels, and multi-angle fruit photos into clear nutritional breakdowns, transparent scores, Indian food swaps, and an interactive on-demand 3D anatomical viewer.

---

## Core Features

- **Plate & Edible Indian Thali Scanner (`/` & `/overview`):** Capture or describe a meal, decompose thalis into individual household items (`roti`, `katori`, `bowl`, `spoon`), edit portions or oil/ghee levels, and recalculate totals deterministically against a versioned Indian Food Composition database (`IFCT-2017 / NIN-USDA v1.0`).
- **Hindi & Hinglish Voice Correction:** Speak or type phrases like `"do roti aur ek katori dal"` or `"तीन रोटी और एक कटोरी दही"` to adjust meal portions instantly without re-calling AI.
- **Packet Label & Date Check:** Extract Nutrition Facts (showing Sugar & Sodium **per actual serving** alongside **per 100 g**), ingredients lists, and **FSSAI `Best Before` vs `Use By`** stamps with user text confirmation.
- **360° Multi-Angle Fruit Check:** Capture up to 3 angles (Front, Opposite Side, Stem/Bottom) to inspect opposite sides for visible bruising or mold.
- **Two-Packet Shop Comparison (`/compare`):** Upload two product nutrition labels (or compare dishes) side by side per equal `100 g` and per serving with objective trade-off summaries.
- **Smart Indian Meal Additions & Swaps:** Filter by `All`, `Vegetarian`, `Hostel / No-Cook`, and `Low-Cost Staple` rooted in ICMR-NIN dietary guidance.
- **10-Second Guided 3D Story (`/overview?tab=anatomy`):** Step through `Meal -> Nutrients -> Body Functions` with calm neutral uncertainty coloring and an optional on-demand Three.js anatomical model (skipped automatically on Save-Data / 2G mobile networks).
- **Offline Exhibition Walkthrough (`/demo`):** Complete sample Indian meals (`Paneer Thali`, `Masala Dosa`, `Moong Chilla`) usable without any API key or login.
- **Optional Supabase Auth & Sync (`/auth`, `/history`, `/profile`):** Guest local-first storage with optional Google/Email sign-in backed by PostgreSQL Row-Level Security (`auth.uid() = user_id`), plus one-click local & cloud history deletion controls.

---

## Tech Stack

- **Framework:** Next.js `16.5.1` (App Router, Turbopack, `cacheComponents`), React `19.3.1`, TypeScript 5, Tailwind CSS `4.3.3`
- **AI & Validation:** `@google/genai` (Gemini `3.1-flash-lite` / `3.5-flash-lite` cost-capped failover) + Zod `4.6.7` schemas + optional Upstash Redis shared rate limit & daily request budget guard
- **3D Engine:** Three.js `0.187.0` (`GLTFLoader` + local Draco decoder in `public/draco/`)
- **Auth & Cloud Database:** Supabase (`@supabase/supabase-js`, `@supabase/ssr`)
- **Mobile:** Capacitor `9.2.1` Android shell

---

## Run Locally

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and configure your keys:
   ```env
   GOOGLE_API_KEY=your_gemini_api_key
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
   ```
   *(Optional production protection: set `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, and `DAILY_AI_REQUEST_BUDGET`.)*
3. Run development server:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

---

## Educational & Food Safety Guardrails

Nutritional estimates inferred from photos carry inherent visual uncertainty. NutriVision displays visible scoring rules, marks unmeasured micronutrients as `Unknown` (`N/A`), supports an `Insufficient Information` verdict below `40%` confidence, never invents unreadable expiry dates, and never certifies food safety or diagnoses medical conditions from an image. See [DEPLOYMENT_CHECKLIST.md](DEPLOYMENT_CHECKLIST.md) for production & store release operations.
