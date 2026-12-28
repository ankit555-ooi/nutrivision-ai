# NutriVision AI — Low-Budget Launch Strategy, Content Plan & KPI Funnel

## 1. Recruiting Your First 100 7-Day Users (Not 1-Scan Tourists)
Target 5 practical cohorts and ask each participant to log **at least 7 days of real meals**:
1. **College students & hostel/PG residents** — showcase **Mess & Hostel Mode (`₹100/day`)** in `/dashboard#weekly-plan`.
2. **Local gyms & fitness communities** — show BMI-calibrated Indian protein targets (`65–95g`, `/profile`) + Budget Soya/Paneer swaps.
3. **Home cooks & families** — show **My Kitchen Recipe Memory** (`/dashboard`) + **Family Profiles** (`Mother`, `Father`, `Spouse`).
4. **Nutrition & fitness creators** — pitch the 4-part *"AI vs Indian Food"* format using real screen recordings.
5. **Exhibition & demo visitors** — hand over `/qr` QR poster + offline `/demo` fallback + feedback link (`/feedback`).

---

## 2. Short-Form Video Series: "AI vs Indian Food" (15–25s Reels / Shorts)
> Rule: Always use real app screen recordings, show portion edits honestly, and link `https://nutrilens-ai-sepia.vercel.app` or the `/qr` page at the end.

- **Episode 1 — Samosa Scan (15–25s)**
  - Show a real street snack photo scan -> AI initial estimate -> user adjusts weight/oil note -> reveals calorie/oil range honestly without exaggerated medical warnings.
- **Episode 2 — Mummy's Thali (Hindi Voice-Over, 20–25s)**
  - Show a homemade multi-item thali (rotis, dal, sabzi, curd) -> item-level portion slider (`Edit Thali`) recalculates totals immediately, plus **My Kitchen** saving family recipes once for 1-tap reuse.
- **Episode 3 — Which Packet? (`/grocery`, 20s)**
  - Practical shop comparison on **equal serving sizes (`30g` / `100g`)**: compare actual sugar, sodium, protein, fiber, and `₹/serving` instead of getting tricked by tiny printed serving sizes.
- **Episode 4 — Inside the Body (`/overview?tab=anatomy`, 15–20s)**
  - Launch the **15-Second Guided Body Journey** + toggle **Explode Layers** (`2D 0 MB` -> `3D Full Atlas`), tap `Protein` / `Iron` / `Calcium`, and close with *"Download NutriVision / Try Web App"*.

---

## 3. Funnel & Retention Metrics Instrumented (`/api/telemetry/funnel` & `/pro`)
Example Launch Funnel Targets (benchmark targets, not predictions):
`1,000 Store Visitors` → `300 Installs` → `200 First Successful Scan` → `60 Returned within 7 Days` → `10 Paying Users`

Tracked Live Signals (`src/lib/funnel-telemetry.ts` + `src/app/api/telemetry/funnel/route.ts`):
- **First scan completion rate & scan failure rate**
- **Average time to first useful result (`ms`)**
- **Retention active-day count (Day 1 / 7 / 30 tracking)**
- **Meals logged & grocery comparisons**
- **Free-to-paid Pro starts, verified activations & cancellations**
- **Estimated AI API spend (`₹` per scan & daily total in `/api/status`)**

Decision Rule:
- Installs high, scans low → simplify Home Scanner CTA & onboarding.
- Scans high, Day-7 low → strengthen Daily Coach, My Kitchen, and `/grocery` repeat utility.
- Day-7 strong, Pro conversions low → sharpen `₹149/mo` Adaptive Mess/Hostel Planner & Razorpay UPI friction.

---

## 4. Next-Sprint Feature & Operational Audit Map (`P0`–`P3`)
| Order | Deliverable | Priority | Status / Primary Files |
| --- | --- | --- | --- |
| 1 | Audit completed features & reliability | P0 | `src/app/api/status/route.ts`, `src/app/api/health/route.ts`, `src/app/error.tsx`, `RELEASE_RUNBOOK.md` |
| 2 | Food DNA report & share card | P0 | `src/app/dna/page.tsx`, `src/components/share-meal-card.tsx` |
| 3 | Working Pro entitlement & cost tracking | P0 | `src/app/pro/page.tsx`, `src/app/api/razorpay/*`, `src/app/api/pro/*`, `src/lib/server/rate-limit.ts` |
| 4 | Public beta with 30–50 users | P0 | `LAUNCH_PLAYBOOK.md`, `src/app/feedback/page.tsx`, `src/app/support/page.tsx` |
| 5 | Guided 3D Nutrient Journey | P1 | `src/components/anatomy-3d-viewer.tsx`, `src/components/body-journey-2d.tsx`, `src/components/home-command-center.tsx` |
| 6 | Grocery label comparison | P1 | `src/app/grocery/page.tsx`, `src/components/indian-grocery-scanner.tsx`, `src/lib/grocery-scanner.ts` |
| 7 | Store release & content campaign | P1 | `android/app/build.gradle`, `public/downloads/nutrivision.apk`, `public/store/feature-graphic.svg`, `RELEASE_PROMO_VIDEO_SCRIPT.md` |
| 8 | Verified product database expansion | P2 | `src/lib/indian-food-db.ts`, `src/lib/grocery-scanner.ts` |
| 9 | AR and wearable integrations | P3 | Post-telemetry roadmap (`src/components/home-command-center.tsx`) |
