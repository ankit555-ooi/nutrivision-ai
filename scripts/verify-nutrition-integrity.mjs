import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

/**
 * Automated Nutrition Math & Product Data-Integrity Verification Suite (v7.0.1).
 * Validates:
 * 1. Exact 4/4/9 Atwater consistency across all DEMO_SAMPLE_MEALS (0 discrepancy).
 * 2. Photo-only calibrated confidence <= 85%.
 * 3. Grocery illustrative templates contain ZERO barcodes (strictly separated from verified products).
 * 4. Daily Coach empty state never warns "low in protein" on 0 logged meals.
 * 5. Dashboard hydration initializes cleanly at 0/8 glasses (no pre-populated 3/8).
 * 6. Feedback page contains zero unverified clinical endorsements.
 */

const root = process.cwd();

function read(rel) {
  return fs.readFileSync(path.join(root, rel), "utf8");
}

// 1. Verify demo-data.ts Atwater math & confidence calibration
const demoSrc = read("src/lib/demo-data.ts");
const kcalMatches = [...demoSrc.matchAll(/calories:\s*\{\s*value:\s*(\d+)/g)].map((m) =>
  Number(m[1])
);
const protMatches = [...demoSrc.matchAll(/proteinGrams:\s*\{\s*value:\s*(\d+)/g)].map((m) =>
  Number(m[1])
);
const carbMatches = [...demoSrc.matchAll(/carbohydratesGrams:\s*\{\s*value:\s*(\d+)/g)].map(
  (m) => Number(m[1])
);
const fatMatches = [...demoSrc.matchAll(/fatGrams:\s*\{\s*value:\s*(\d+)/g)].map((m) =>
  Number(m[1])
);

assert.equal(kcalMatches.length, 3, "Expected 3 sample meals in demo-data.ts");
for (let i = 0; i < 3; i++) {
  const expectedKcal = protMatches[i] * 4 + carbMatches[i] * 4 + fatMatches[i] * 9;
  assert.equal(
    kcalMatches[i],
    expectedKcal,
    `Demo meal #${i + 1} calorie mismatch: reported ${kcalMatches[i]} vs 4/4/9 ${expectedKcal}`
  );
}

const overallConfidences = [...demoSrc.matchAll(/overallConfidence:\s*(\d+)/g)].map((m) =>
  Number(m[1])
);
assert.equal(overallConfidences.length, 3, "Expected 3 overallConfidence fields");
for (const c of overallConfidences) {
  assert.ok(c <= 85, `Expected calibrated photo confidence <= 85%, found ${c}%`);
}

// 2. Verify grocery-scanner.ts separates templates & omits fake barcodes
const grocerySrc = read("src/lib/grocery-scanner.ts");
assert.ok(
  !grocerySrc.includes("8900001001011") &&
    !grocerySrc.includes("8900001001028") &&
    !grocerySrc.includes("8900001001035"),
  "Illustrative template barcodes must not exist in grocery-scanner.ts"
);
assert.ok(
  grocerySrc.includes("isUnrecognizedBarcode"),
  "Expected unrecognized barcode status handler in grocery-scanner.ts"
);

// 3. Verify daily-coach.ts guards 0 meals & 1 meal cleanly
const coachSrc = read("src/lib/daily-coach.ts");
assert.ok(
  coachSrc.includes("todaysScans.length >= 2 && remProt"),
  "lowProteinFlag must require at least 2 logged meals"
);
assert.ok(
  coachSrc.includes("Start by logging your first meal"),
  "Expected empty-state onboarding prompt when 0 meals logged"
);

// 4. Verify dashboard hydration starts at 0
const dashSrc = read("src/app/dashboard/page.tsx");
assert.ok(
  dashSrc.includes("useState<number>(0)"),
  "Hydration waterGlasses state must default to 0"
);

// 5. Verify feedback page has no unverified clinical endorsements
const feedbackSrc = read("src/app/feedback/page.tsx");
assert.ok(
  feedbackSrc.includes("INITIAL_FEEDBACK: FeedbackItem[] = []") &&
    !feedbackSrc.includes("Dr. Rohan Deshmukh"),
  "Unverified demo testimonials must be removed from feedback/page.tsx"
);

// 6. Verify pro-subscription.ts cannot be unlocked via localStorage
const proSrc = read("src/lib/pro-subscription.ts");
assert.ok(
  proSrc.includes("isProPreviewEnabled(): boolean {\n  // Paid Pro entitlements must NEVER be granted by mutable client localStorage.\n  return false;"),
  "Client localStorage Pro preview must stay disabled"
);

console.log(
  `ALL NUTRITION & TRUST INTEGRITY TESTS PASSED (3 demo meals exact 4/4/9: ${kcalMatches.join(", ")} kcal; confidence <= 85%; grocery quarantined; empty states fixed).`
);
