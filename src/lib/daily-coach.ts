import type { FoodScanRecord, MealType, UserProfile } from "@/types/nutrition";
import type { CloudAwareScan } from "@/lib/data-store";
import type { StoredFoodScan } from "@/lib/local-store";

export interface DailyCoachBrief {
  greetingTitle: string;
  streakDays: number;
  todayMealsCount: number;
  eatenCalories: number;
  remainingCalories: number;
  eatenProtein: number;
  remainingProtein: number;
  eatenFiber: number;
  remainingFiber: number;
  nextMealLabel: string;
  nextMealType: MealType;
  coachSummary: string;
  quickSuggestionTitle: string;
  quickSuggestionReason: string;
  suggestedQuickQuery: string;
  actionChips: string[];
}

function getLocalDayNum(iso: string): number {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return -1;
  return Math.floor(
    new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() /
      (24 * 60 * 60 * 1000)
  );
}

export function calculateStreakDays(
  scans: Array<CloudAwareScan | FoodScanRecord | StoredFoodScan>
): number {
  if (scans.length === 0) return 0;
  const uniqueDays = Array.from(
    new Set(scans.map((s) => getLocalDayNum(s.created_at)).filter((n) => n > 0))
  ).sort((a, b) => b - a);
  if (uniqueDays.length === 0) return 0;

  const todayNum = getLocalDayNum(new Date().toISOString());
  if (uniqueDays[0] < todayNum - 1) return 0;

  let streak = 1;
  for (let i = 1; i < uniqueDays.length; i++) {
    if (uniqueDays[i] === uniqueDays[i - 1] - 1) streak++;
    else break;
  }
  return streak;
}

export function buildDailyCoachBrief(opts: {
  profile: UserProfile;
  scans: Array<CloudAwareScan | FoodScanRecord | StoredFoodScan>;
  nowHour?: number;
}): DailyCoachBrief {
  const { profile, scans } = opts;
  const hour = opts.nowHour ?? new Date().getHours();
  const todayStr = new Date().toDateString();

  const todaysScans = scans.filter(
    (s) => new Date(s.created_at).toDateString() === todayStr
  );

  let eatenCal = 0;
  let eatenProt = 0;
  let eatenFib = 0;
  let highSodiumToday = false;

  for (const s of todaysScans) {
    const m = s.analysis?.macros;
    if (!m) continue;
    eatenCal += m.calories.value;
    eatenProt += m.proteinGrams.value;
    eatenFib += m.fiberGrams.value;
    if ((m.sodiumMg?.value ?? 0) > 700) highSodiumToday = true;
  }

  eatenCal = Math.round(eatenCal);
  eatenProt = Math.round(eatenProt);
  eatenFib = Math.round(eatenFib);

  const calTarget = profile.daily_calorie_target || 2100;
  const protTarget = profile.daily_protein_target || 100;
  const fibTarget = profile.daily_fiber_target || 30;

  const remCal = Math.max(0, calTarget - eatenCal);
  const remProt = Math.max(0, protTarget - eatenProt);
  const remFib = Math.max(0, fibTarget - eatenFib);
  const streakDays = calculateStreakDays(scans);

  const isVeg = profile.dietary_preferences.some((p) => /veg|vegan/i.test(p));

  let greetingTitle = "Good Evening — Finish Strong";
  let nextMealLabel = "Light Balanced Dinner";
  let nextMealType: MealType = "dinner";

  if (hour < 11) {
    greetingTitle = "Morning Fuel Check";
    nextMealLabel = "High-Protein Breakfast";
    nextMealType = "breakfast";
  } else if (hour < 16) {
    greetingTitle = "Midday Lunch Coach";
    nextMealLabel = "Balanced Lunch Thali";
    nextMealType = "lunch";
  } else if (hour < 19) {
    greetingTitle = "Evening Snack Coach";
    nextMealLabel = "Smart Tea-Time Snack";
    nextMealType = "snack";
  }

  let quickSuggestionTitle =
    "2 Dry Wheat Phulkas + 1 Katori Toor Dal + Dahi + Kachumber";
  let quickSuggestionReason =
    "Covers steady evening energy with complementary legume-grain protein and gut probiotics.";
  let suggestedQuickQuery = "2 dry rotis, 1 katori yellow dal tadka, half bowl dahi";

  if (todaysScans.length === 0) {
    if (hour < 11) {
      quickSuggestionTitle =
        "2 Sprouted Moong Dal Chillas + ½ Bowl Dahi";
      quickSuggestionReason =
        "Start your day early with ~22 g plant & dairy protein to avoid a mid-morning sugar crash.";
      suggestedQuickQuery = "2 moong dal chillas with half bowl curd";
    } else {
      quickSuggestionTitle =
        "Paneer/Dal Home Thali (2 Rotis, 1 Katori Dal, Sabzi & Salad)";
      quickSuggestionReason =
        "Log your first meal to calibrate remaining calories, protein, and sodium goals for today.";
      suggestedQuickQuery = "2 rotis, 1 katori dal tadka, mixed veg sabzi, salad";
    }
  } else if (remCal < 350) {
    quickSuggestionTitle =
      "Vegetable Clear Soup + Cucumber Tomato Salad + Spiced Chaas";
    quickSuggestionReason = `You've used most of today's ${calTarget} kcal target — keep tonight ultra-light and hydrating.`;
    suggestedQuickQuery = "Mixed vegetable soup, cucumber tomato salad, buttermilk";
  } else if (remProt >= 35) {
    quickSuggestionTitle = isVeg
      ? "Grilled Paneer Tikka (120g) + 1 Katori Moong Dal + Salad"
      : "Tandoori Chicken / 2 Boiled Eggs + 1 Katori Dal + 1 Roti";
    quickSuggestionReason = `You still need ~${remProt} g protein today — anchor your next meal around dense protein first.`;
    suggestedQuickQuery = isVeg
      ? "120g paneer tikka, 1 katori moong dal, green salad"
      : "Tandoori grilled chicken 150g, 1 katori dal, 1 roti";
  } else if (remFib >= 10) {
    quickSuggestionTitle =
      "1 Katori Rajma or Chole + ½ Bowl Brown/Basmati Rice + Kachumber";
    quickSuggestionReason = `Add ~${remFib} g fiber cleanly via whole legumes and fresh raw vegetables.`;
    suggestedQuickQuery = "1 katori rajma, small bowl steamed rice, kachumber salad";
  }

  const actionChips: string[] = [];
  if (highSodiumToday) {
    actionChips.push("Drink 2 extra glasses water (offset earlier sodium)");
  }
  if (remProt > 20) {
    actionChips.push(`Target ~${Math.min(40, remProt)}g protein next`);
  }
  if (remFib > 6) {
    actionChips.push("Add cucumber/tomato salad (+fiber)");
  }
  if (actionChips.length === 0) {
    actionChips.push("On track with today's targets");
  }

  const coachSummary =
    todaysScans.length === 0
      ? `No meals logged today yet (${calTarget} kcal • ${protTarget}g protein goal).`
      : `Logged ${todaysScans.length} meal${todaysScans.length === 1 ? "" : "s"} (${eatenCal} kcal, ${eatenProt}g protein). Remaining today: ${remCal} kcal & ${remProt}g protein.`;

  return {
    greetingTitle,
    streakDays,
    todayMealsCount: todaysScans.length,
    eatenCalories: eatenCal,
    remainingCalories: remCal,
    eatenProtein: eatenProt,
    remainingProtein: remProt,
    eatenFiber: eatenFib,
    remainingFiber: remFib,
    nextMealLabel,
    nextMealType,
    coachSummary,
    quickSuggestionTitle,
    quickSuggestionReason,
    suggestedQuickQuery,
    actionChips,
  };
}
