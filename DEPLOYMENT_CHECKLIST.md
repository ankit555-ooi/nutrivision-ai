# NutriVision Pre-Launch Deployment & Operations Checklist

## 1. Web Release & Environments
- **Production Alias:** `https://nutrilens-ai-sepia.vercel.app`
- **Staging Workflow:** Deploy preview/staging branches via `npx vercel` first, verify `/api/status`, `/api/analyze-food`, `/compare`, `/demo`, and `/overview?tab=anatomy` before running `npx vercel --prod`.
- **Rollback Plan:** Promote any previous ready deployment in Vercel (`Deployments -> Instant Rollback`) if any API schema or web asset regresses for installed APK users.

## 2. Cost, Rate Limiting & Quota Controls
- **Shared Rate Limiter:** Configure `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` in Vercel Environment Variables so `/api/analyze-food`, `/api/compare-foods`, and `/api/food-chat` share atomic rate limits and daily budget counts across all serverless instances.
- **Hard Daily Budget Cap:** Configure `DAILY_AI_REQUEST_BUDGET` (default `2500` requests/day). Once reached, endpoints fail gracefully (`429`) while `/demo` offline meals and local history keep working.
- **Failover Cap:** Model failover in `src/lib/server/gemini.ts` is strictly bounded to max **2 attempts** (`gemini-3.1-flash-lite` -> `gemini-3.5-flash-lite`) to prevent cost multiplication.
- **Billing Alerts:** Enable Google Cloud / Gemini budget alerts and Vercel spend limits before public store promotion.

## 3. Signed Android APK (`com.nutrivision.app`)
- **Keystore Security:** Back up `android/nutrivision-release.jks` and `android/keystore.properties` privately off-repo. Never commit release keystores or `.env.local` secrets to public git repositories.
- **Minimum Supported App Version:** `/api/status` reports `minSupportedAppVersion` (`6`) and `recommendedAppVersion` (`6`). Bump `versionCode` in `android/app/build.gradle` before breaking native bridge changes.
- **On-Device QA:** Verify camera capture, Hindi/English microphone permission, Android hardware back button, Guest vs Google login, and airplane-mode `/demo` offline rendering on a clean mid/low-end Android device.

## 4. Food Composition Data Attribution & Rights
- **Version:** `IFCT-2017 / NIN-USDA v1.0` (`src/lib/indian-food-db.ts`).
- **Basis:** Values compiled per 100 g from ICMR-NIN Indian Food Composition Tables (IFCT 2017) and standard cooked Indian household recipe yields; unmeasured micronutrients remain explicitly marked `null` (`N/A` / `Unknown`).
- **Safety & Labeling References:** Date-stamp distinctions (`Best Before` vs `Use By`) and hygiene prompts follow FSSAI labeling guidance and ICMR-NIN 2-hour danger-zone storage guidance.
