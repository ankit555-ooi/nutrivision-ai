"use client";

import type { AdaptiveWeeklyPlan, PlannerDietType, PlannerPlaceMode } from "@/lib/weekly-planner";
import type { FitnessGoal } from "@/types/nutrition";

export const PRO_PRICE_INR = 149;
export const FREE_DAILY_SCAN_ALLOWANCE = 5;
export const PRO_DAILY_SCAN_ALLOWANCE = 40;

export interface FeatureComparisonRow {
  feature: string;
  free: string;
  pro: string;
  category: "core" | "pro_system";
}

export const PRO_FEATURE_COMPARISON_ROWS: FeatureComparisonRow[] = [
  {
    feature: "Meal scanning",
    free: "Limited (5/day)",
    pro: "Higher allowance (40/day)",
    category: "core",
  },
  {
    feature: "Portion corrections",
    free: "Yes",
    pro: "Yes",
    category: "core",
  },
  {
    feature: "Basic safety guidance",
    free: "Yes",
    pro: "Yes",
    category: "core",
  },
  {
    feature: "3D body explorer",
    free: "Yes",
    pro: "Yes",
    category: "core",
  },
  {
    feature: "Daily meal logging",
    free: "Yes",
    pro: "Yes",
    category: "core",
  },
  {
    feature: "Adaptive weekly meal plan",
    free: "—",
    pro: "Yes",
    category: "pro_system",
  },
  {
    feature: "Budget grocery list",
    free: "—",
    pro: "Yes",
    category: "pro_system",
  },
  {
    feature: "Weekly personalized insights",
    free: "Basic",
    pro: "Advanced",
    category: "pro_system",
  },
  {
    feature: "Family profiles",
    free: "—",
    pro: "Yes",
    category: "pro_system",
  },
  {
    feature: "Cloud sync and backup",
    free: "—",
    pro: "Yes",
    category: "pro_system",
  },
  {
    feature: "Exportable reports",
    free: "—",
    pro: "Yes (CSV & Print/PDF)",
    category: "pro_system",
  },
];

export const REVENUE_SCENARIO_MILESTONES = [
  {
    subscribers: 10,
    label: "First Real Target",
    monthlyInr: 1490,
    annualizedInr: 17880,
    note: "Validate weekly retention & habit before scaling acquisition.",
  },
  {
    subscribers: 100,
    label: "Early Traction",
    monthlyInr: 14900,
    annualizedInr: 178800,
    note: "100 paying subscribers × ₹149/month gross.",
  },
  {
    subscribers: 1000,
    label: "Sustainable Scale",
    monthlyInr: 149000,
    annualizedInr: 1788000,
    note: "1,000 subscribers × ₹149/month gross.",
  },
  {
    subscribers: 10000,
    label: "National Indian Base",
    monthlyInr: 1490000,
    annualizedInr: 17880000,
    note: "10,000 subscribers × ₹149/month gross.",
  },
];

export interface ProServerStatus {
  plan: "free" | "pro";
  isProVerified: boolean;
  paymentSource: "razorpay" | null;
  paymentId: string | null;
  orderId: string | null;
  validUntil: string | null;
  priceInr: number;
  dailyScanAllowance: number;
  freeDailyScanLimit: number;
  proDailyScanLimit: number;
  razorpay: {
    configured: boolean;
    keyId: string | null;
    mode: "live" | "test" | "setup_required";
    webhookConfigured: boolean;
    planIdConfigured: boolean;
  };
}

export interface FamilyMemberProfile {
  id: string;
  name: string;
  relation: string;
  age: number | null;
  dietType: PlannerDietType;
  placeMode: PlannerPlaceMode;
  allergies: string[];
  fitnessGoal: FitnessGoal;
  dailyCalorieTarget: number;
  dailyProteinTarget: number;
}

const PRO_PREVIEW_KEY = "nutrivision_pro_preview_v1";
const FAMILY_PROFILES_KEY = "nutrivision_family_profiles_v1";
const ACTIVE_FAMILY_KEY = "nutrivision_active_family_id_v1";

export function isProPreviewEnabled(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(PRO_PREVIEW_KEY) === "1";
  } catch {
    return false;
  }
}

export function setProPreviewEnabled(enabled: boolean): void {
  if (typeof window === "undefined") return;
  try {
    if (enabled) {
      window.localStorage.setItem(PRO_PREVIEW_KEY, "1");
    } else {
      window.localStorage.removeItem(PRO_PREVIEW_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export async function fetchProServerStatus(): Promise<ProServerStatus | null> {
  try {
    const res = await fetch("/api/pro/status", { cache: "no-store" });
    if (!res.ok) return null;
    return (await res.json()) as ProServerStatus;
  } catch {
    return null;
  }
}

export function getSavedFamilyProfiles(): FamilyMemberProfile[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(FAMILY_PROFILES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as FamilyMemberProfile[]) : [];
  } catch {
    return [];
  }
}

export function saveFamilyProfile(
  member: FamilyMemberProfile
): FamilyMemberProfile[] {
  const existing = getSavedFamilyProfiles();
  const next = [member, ...existing.filter((m) => m.id !== member.id)].slice(0, 8);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(FAMILY_PROFILES_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota errors
    }
  }
  return next;
}

export function deleteFamilyProfile(id: string): FamilyMemberProfile[] {
  const existing = getSavedFamilyProfiles();
  const next = existing.filter((m) => m.id !== id);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(FAMILY_PROFILES_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota errors
    }
  }
  return next;
}

export function getActiveFamilyMemberId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(ACTIVE_FAMILY_KEY);
  } catch {
    return null;
  }
}

export function setActiveFamilyMemberId(id: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (id) {
      window.localStorage.setItem(ACTIVE_FAMILY_KEY, id);
    } else {
      window.localStorage.removeItem(ACTIVE_FAMILY_KEY);
    }
  } catch {
    // Ignore storage error
  }
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const raw = value == null ? "" : String(value);
  if (/[",\n\r]/.test(raw)) {
    return `"${raw.replace(/"/g, '""')}"`;
  }
  return raw;
}

export function exportWeeklyPlanCsv(opts: {
  plan: AdaptiveWeeklyPlan;
  profileName: string;
  userPrices: Record<string, number>;
}): void {
  if (typeof window === "undefined") return;
  const { plan, profileName, userPrices } = opts;

  const lines: string[] = [
    ["NutriVision Pro Weekly Report", profileName || "Personal Profile"]
      .map(escapeCsvCell)
      .join(","),
    ["Plan Title", plan.planTitle].map(escapeCsvCell).join(","),
    ["Adaptation Summary", plan.adaptationSummary].map(escapeCsvCell).join(","),
    "",
    [
      "Day",
      "Breakfast",
      "Lunch",
      "Snack",
      "Dinner",
      "Day Calories (kcal)",
      "Day Protein (g)",
      "Est. Cost (INR)",
    ]
      .map(escapeCsvCell)
      .join(","),
  ];

  for (const d of plan.days) {
    lines.push(
      [
        d.day,
        d.breakfast.skipped ? "[Skipped]" : `${d.breakfast.title} (${d.breakfast.quantityHint})`,
        d.lunch.skipped ? "[Skipped]" : `${d.lunch.title} (${d.lunch.quantityHint})`,
        d.snack.skipped ? "[Skipped]" : `${d.snack.title} (${d.snack.quantityHint})`,
        d.dinner.skipped ? "[Skipped]" : `${d.dinner.title} (${d.dinner.quantityHint})`,
        d.dayTotalCalories,
        d.dayTotalProteinG,
        d.dayEstInr,
      ]
        .map(escapeCsvCell)
        .join(",")
    );
  }

  lines.push("");
  lines.push(
    ["Budget Grocery List Item", "Category", "Quantity", "Price (INR)"]
      .map(escapeCsvCell)
      .join(",")
  );

  for (const item of plan.shoppingItems) {
    const p = userPrices[item.id] ?? item.localEstimateInr;
    lines.push(
      [item.name, item.category, item.qtyLabel, p].map(escapeCsvCell).join(",")
    );
  }

  lines.push("");
  lines.push(
    ["Weekly Insights Note", plan.weeklyReport.trendNote].map(escapeCsvCell).join(",")
  );

  const blob = new Blob([lines.join("\r\n")], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `nutrivision-pro-weekly-plan-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function openPrintableWeeklyReport(opts: {
  plan: AdaptiveWeeklyPlan;
  profileName: string;
  userPrices: Record<string, number>;
}): void {
  if (typeof window === "undefined") return;
  const { plan, profileName, userPrices } = opts;

  const esc = (s: string | number) =>
    String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");

  const weeklyTotal = plan.shoppingItems.reduce(
    (sum, item) => sum + (userPrices[item.id] ?? item.localEstimateInr),
    0
  );

  const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>NutriVision Pro Weekly Report — ${esc(profileName || "Profile")}</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; color: #171614; margin: 28px; line-height: 1.45; }
  h1 { margin: 0 0 4px; font-size: 22px; }
  .sub { color: #555; font-size: 13px; margin-bottom: 16px; }
  table { width: 100%; border-collapse: collapse; margin: 14px 0 22px; font-size: 12px; }
  th, td { border: 1px solid #d6d3cb; padding: 7px 8px; text-align: left; vertical-align: top; }
  th { background: #f4f1ea; font-weight: 700; }
  .note { background: #f7f5f0; border: 1px solid #e6e2d8; padding: 10px 12px; border-radius: 8px; font-size: 12px; margin-bottom: 14px; }
  @media print { body { margin: 14px; } }
</style>
</head>
<body>
  <h1>${esc(plan.planTitle)}</h1>
  <div class="sub">Prepared for: <strong>${esc(profileName || "Self")}</strong> &bull; ${esc(plan.adaptationSummary)}</div>
  <div class="note"><strong>Insights &amp; Guardrails:</strong> ${esc(plan.weeklyReport.trendNote)}<br/>${esc(plan.safetyGuardrailNote)}</div>

  <h2>7-Day Adaptive Meal Plan</h2>
  <table>
    <thead>
      <tr>
        <th>Day</th><th>Breakfast</th><th>Lunch</th><th>Snack</th><th>Dinner</th><th>Totals</th>
      </tr>
    </thead>
    <tbody>
      ${plan.days
        .map(
          (d) => `<tr>
            <td><strong>${esc(d.day)}</strong></td>
            <td>${d.breakfast.skipped ? "<em>Skipped</em>" : esc(d.breakfast.title)}</td>
            <td>${d.lunch.skipped ? "<em>Skipped</em>" : esc(d.lunch.title)}</td>
            <td>${d.snack.skipped ? "<em>Skipped</em>" : esc(d.snack.title)}</td>
            <td>${d.dinner.skipped ? "<em>Skipped</em>" : esc(d.dinner.title)}</td>
            <td>${d.dayTotalCalories} kcal<br/>${d.dayTotalProteinG}g P &bull; ~₹${d.dayEstInr}</td>
          </tr>`
        )
        .join("")}
    </tbody>
  </table>

  <h2>Budget Grocery List (Total Est: ₹${weeklyTotal})</h2>
  <table>
    <thead><tr><th>Item</th><th>Category</th><th>Qty</th><th>Price (₹)</th></tr></thead>
    <tbody>
      ${plan.shoppingItems
        .map(
          (i) => `<tr>
            <td>${esc(i.name)}</td>
            <td>${esc(i.category)}</td>
            <td>${esc(i.qtyLabel)}</td>
            <td>₹${userPrices[i.id] ?? i.localEstimateInr}</td>
          </tr>`
        )
        .join("")}
    </tbody>
  </table>
  <script>window.print();</script>
</body>
</html>`;

  const w = window.open("", "_blank", "noopener,noreferrer");
  if (w) {
    w.document.open();
    w.document.write(html);
    w.document.close();
  }
}
