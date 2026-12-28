# NutriVision Production Release, Migration & Rollback Runbook (`v7.0.0`)

## 1. Release Candidate Versions
- **Web App Version:** `7.0.0` (`package.json`)
- **Android Package:** `com.nutrivision.app`
- **Android Release Build:** `versionCode 7`, `versionName "7.0.0"` (`android/app/build.gradle`)
- **Minimum Supported APK / Recommended APK:** `minSupportedAppVersion: 6`, `recommendedAppVersion: 7` (`/api/status`)

---

## 2. Secret Safety Checklist (NEVER Publish to Git / Public Storage)
Confirmed excluded via `.gitignore` and omitted from `public/` & `push_to_github.mjs`:
- `android/nutrivision-release.jks` (release signing keystore — keep encrypted offline backup!)
- `android/keystore.properties` (keystore & key alias passwords)
- `.env.local` / `.env.*` (`GOOGLE_API_KEY`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `UPSTASH_REDIS_REST_TOKEN`, Supabase keys)
- **Supabase Service-Role Key:** Never embedded in Next.js client bundles or committed anywhere in this repository. Only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are used with PostgreSQL Row-Level Security (`auth.uid() = user_id`).

---

## 3. Staging-First Deployment & Verification Flow
1. **Deploy Preview / Staging:**
   `npx vercel --yes --token <VERCEL_TOKEN>` (without `--prod`)
2. **Smoke Check Staging URL:**
   - `GET /api/health` -> `200 { ok: true, version: "7.0.0" }`
   - `GET /api/status` -> `200` (`geminiConfigured`, `supabaseConfigured`, `razorpayConfigured`, `dailyBudget`)
   - Test main flows: `/`, `/scanner`, `/grocery`, `/pro`, `/dashboard#weekly-plan`, `/demo`, `/overview?tab=anatomy`, `/privacy`, `/terms`, `/support`
3. **Promote / Deploy Stable Production:**
   `npx vercel --prod --yes --token <VERCEL_TOKEN>` -> `https://nutrilens-ai-sepia.vercel.app`

---

## 4. Database Migrations & Backup / Rollback Plan
- **Base Schema:** `supabase/schema.sql` (Profiles, Food Scans, Nutrition Analyses, Chat Sessions/Messages, Saved Foods, private `food-images` bucket with strict per-user RLS).
- **v7.0.0 Migration:** `supabase/migrations/20261228_rc7_release.sql` (Indian baseline defaults `2000 kcal / 65g protein`, `profiles` `DELETE` RLS policy for self-serve deletion, and optional `pro_subscriptions` audit table).
- **Backup Policy:** Enable Supabase Daily Automated Backups (or Point-in-Time Recovery on Supabase Pro) before opening public store traffic.
- **Database Rollback:** Avoid destructive `DROP` statements in migrations; additive `alter ... set default` and `create policy / create table if not exists` statements let an earlier web release continue reading/writing seamlessly.
- **Web Instant Rollback:** In Vercel Dashboard → Project `nutrilens-ai` → Deployments → choose last verified green production deployment → **Instant Rollback**. Since the Capacitor Android APK wraps `https://nutrilens-ai-sepia.vercel.app`, rolling back Vercel immediately restores web + APK users without waiting for store review.

---

## 5. Crash Monitoring, AI Quotas & Payment Activation
- **Crash Monitoring:** `src/app/error.tsx` and `src/app/global-error.tsx` catch unhandled route/root React failures, keep local user data safe, and log sanitized events to `/api/telemetry/error` (visible in Vercel Runtime Logs).
- **AI Spend Guardrails:** Set `DAILY_AI_REQUEST_BUDGET` (default `2500`), `UPSTASH_REDIS_REST_URL`, and `UPSTASH_REDIS_REST_TOKEN` in Vercel Environment Variables so rate limits and daily AI caps share across serverless instances.
- **Razorpay Live Activation:** Set `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` (webhook endpoint: `https://nutrilens-ai-sepia.vercel.app/api/razorpay/webhook`) in Vercel Environment Variables before turning on paid marketing.
