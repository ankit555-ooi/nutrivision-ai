# NutriVision Changelog

All notable releases for the **NutriVision AI** Web App & Android (`com.nutrivision.app`).

## [7.0.1] — 2026-12-28 (P0 Nutrition Trust & Integrity Audit Fixes)
### Fixed
- **Daily Coach Empty State & Hydration (`src/lib/daily-coach.ts`, `src/app/dashboard/page.tsx`)**: Replaced misleading `"logged meals are relatively low in protein"` prompt on `0` logged meals with clear state-aware guidance (`0` -> *"Start by logging your first meal"*, `1` -> *"Based on your logged meal so far... daily estimate incomplete"*, `2+` -> *"Your current estimated intake..."*). Reset unlogged water tracker default from `3/8` to `0/8`.
- **Single Central Nutrition Calculation Engine & Trust Provenance (`src/lib/nutrition-engine.ts`, `src/components/trust-provenance-panel.tsx`, `src/lib/indian-food-db.ts`, `src/lib/demo-data.ts`)**: Unified Atwater 4/4/9 energy calculation (`583`, `488`, `383 kcal` across all 3 sample meals with `0` discrepancy), calibrated photo confidence to `<= 85%`, and added **NutriVision Trust Engine** provenance cards inside Food DNA & Analysis dashboards.
- **Grocery Data-Integrity Quarantine (`src/lib/grocery-scanner.ts`, `src/components/indian-grocery-scanner.tsx`)**: Removed placeholder EAN barcodes from illustrative templates, separated `Verified`, `User-Entered`, `Illustrative Template`, and `Unrecognized Barcode` states cleanly.
- **Pro Tamper Protection, Honest Testimonials & Privacy Sync (`src/lib/pro-subscription.ts`, `src/components/pro-billing-hub.tsx`, `src/components/weekly-plan-panel.tsx`, `src/app/feedback/page.tsx`, `src/app/privacy/page.tsx`)**: Removed client `localStorage` Pro entitlement bypass, calibrated Pro scan promise to `20/day` fair-use, cleared unverified demo reviewer names from `/feedback`, and updated `/privacy` to list every non-account profile field sent to Gemini (`kcal: 2000`, `protein_g: 65`).
- **Automated Verification (`scripts/verify-nutrition-integrity.mjs`)**: Added `npm test` asserting exact 4/4/9 calorie consistency, confidence caps, empty-state guards, and grocery integrity.

## [7.0.0] — 2026-12-28 (Android `versionCode 7`)
### Added
- **Indian Grocery & Packet Scanner (`/grocery`)**: Browser camera `BarcodeDetector` + manual EAN/UPC lookup, Gemini packet Nutrition Facts OCR (`scanMode: "packet_label"`), physical-label confirmation workflow, live `₹ / serving` calculator, side-by-side Equal Weight (`30g` / `100g`) & Per-Serving comparison (`Snack A vs Snack B` example included), private local shop pantry, and 1-tap Today meal logging.
- **NutriVision Pro (`₹149/month`) & Razorpay Checkout (`/pro`)**: Official Razorpay Orders (`/api/razorpay/create-order`), HMAC-SHA256 signature verification (`/api/razorpay/verify`), webhook receiver (`/api/razorpay/webhook`), Pro entitlement status & cancellation (`/api/pro/status`, `/api/pro/cancel`), strict Free vs. Pro comparison table, and interactive revenue scenario calculator.
- **Adaptive Indian Planner Upgrades (`/dashboard#weekly-plan`)**: Added **College / PG Mess** mode alongside Home and Hostel, inline allergy exclusions (`Dairy`, `Peanuts`, `Soy`, `Eggs`), Nutrition Goal switcher, **Family Profiles** (`Mother`, `Father`, `Spouse`, `Sibling`), and exportable **CSV** + **Print / PDF** weekly reports.
- **Indian BMI Calibration**: Asia-Pacific / ICMR-NIN BMI computation (`computeIndianBmi`) calibrating realistic Indian adult protein targets (`65g` baseline instead of `120g`) in `/profile` and `/dashboard`.
- **Exploded 2D/3D Body Journey (`/overview?tab=anatomy`)**: Layer separation (`Explode Layers`) across both 2D Lightweight and 3D Full Atlas viewers, 15-second guided tour (`3750ms` per stage), warm amber tracer highlighting, and strict educational non-diagnostic guidance.
- **Crash Monitoring & Store Compliance**: Added `src/app/error.tsx`, `src/app/global-error.tsx`, `/api/health`, `/api/telemetry/error`, `/terms`, `/support` (Account Deletion & Billing help), updated `/privacy`, database migration `supabase/migrations/20261228_rc7_release.sql`, and store launch assets (`public/store/`, `RELEASE_RUNBOOK.md`, `RELEASE_PROMO_VIDEO_SCRIPT.md`).

## [6.0.0] — 2026-12-25 (Android `versionCode 6`)
- Release-signed Android APK (`minifyEnabled true`, `shrinkResources true`) and `.aab` bundle for Indus Appstore.
- Bilingual (English + Hindi) onboarding, Google Sign-In + Guest mode, Daily Coach, My Kitchen recipe memory, Share Cards (`/dna`), Food DNA, and offline 3-meal Indian Exhibition Demo (`/demo`).
