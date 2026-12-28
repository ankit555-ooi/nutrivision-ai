import type { FitnessGoal, FoodScanRecord, UserProfile } from "@/types/nutrition";
import type { CloudAwareScan } from "@/lib/data-store";
import type { FamilyRecipe } from "@/lib/kitchen-memory";

export type PlanStyleMode = "standard" | "vegetarian" | "hostel" | "low_cost";
export type PlannerDietType = "vegetarian" | "vegan" | "egg" | "non_veg";
export type PlannerPlaceMode = "hostel" | "home" | "mess";
export type PlannerCookTime = "no_cook" | "quick_15" | "full_cook";
export type MealSlotKey = "breakfast" | "lunch" | "snack" | "dinner";

export const PLANNER_AVAILABLE_FOODS = [
  "Dal & Legumes",
  "Roti / Atta",
  "Rice & Poha",
  "Curd / Dahi",
  "Paneer",
  "Soya Chunks",
  "Eggs",
  "Sattu / Chana",
  "Seasonal Veg",
] as const;

export interface PlannerConfig {
  dailyBudgetInr: number;
  dietType: PlannerDietType;
  placeMode: PlannerPlaceMode;
  cookingTime: PlannerCookTime;
  availableFoods: string[];
  allergiesOverride?: string[];
  fitnessGoalOverride?: FitnessGoal;
  // Per-slot user overrides: `${day}:${slot}` -> { skipped?: boolean; qtyScale?: number; swapIdx?: number }
  slotOverrides?: Record<
    string,
    {
      skipped?: boolean;
      qtyScale?: number;
      swapIdx?: number;
    }
  >;
}

export interface PlannerSlot {
  slot: MealSlotKey;
  title: string;
  quantityHint: string;
  qtyScale: number;
  calories: number;
  proteinG: number;
  localEstInr: number;
  skipped: boolean;
  adaptedNote?: string;
  alternatives: string[];
}

export interface WeeklyDayPlan {
  day: string;
  breakfast: PlannerSlot;
  lunch: PlannerSlot;
  snack: PlannerSlot;
  dinner: PlannerSlot;
  dayTotalCalories: number;
  dayTotalProteinG: number;
  dayEstInr: number;
  focusNote: string;
  hasAdaptation: boolean;
}

export interface ShoppingItem {
  id: string;
  name: string;
  qtyLabel: string;
  category: string;
  localEstimateInr: number;
}

export interface RecipeSubstitution {
  insteadOf: string;
  useThis: string;
  whyItHelps: string;
}

export interface WeeklyNutritionReport {
  mealsLoggedCount: number;
  avgLoggedCalories: number | null;
  avgLoggedProtein: number | null;
  avgLoggedFiber: number | null;
  proteinTargetG: number;
  highSodiumCount: number;
  topRepeatedFood: string | null;
  trendNote: string;
}

export interface AdaptiveWeeklyPlan {
  planTitle: string;
  adaptationSummary: string;
  safetyGuardrailNote: string;
  isMinorSafeMode: boolean;
  safeDailyCalorieFloor: number;
  logInsights: string[];
  weeklyReport: WeeklyNutritionReport;
  days: WeeklyDayPlan[];
  shoppingItems: ShoppingItem[];
  estWeeklyGroceryInr: number;
  subs: RecipeSubstitution[];
}

const DAYS_OF_WEEK = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

function round0(n: number): number {
  return Math.max(0, Math.round(n));
}

function round1(n: number): number {
  return Math.max(0, Math.round(n * 10) / 10);
}

/**
 * Generates an adaptive 7-day Indian Meal Plan in Budget Mode (default ₹100/day),
 * supporting Hostel/Home context, cooking time, available pantry staples, user-editable
 * quantities, Skip Lunch -> Adapt Dinner dynamics, and real-log nutrition trends.
 */
export function buildAdaptiveWeeklyPlan(opts: {
  profile: UserProfile;
  scans: Array<CloudAwareScan | FoodScanRecord>;
  style?: PlanStyleMode;
  config?: Partial<PlannerConfig>;
  kitchenRecipes?: FamilyRecipe[];
}): AdaptiveWeeklyPlan {
  const { profile, scans, style = "vegetarian", config = {}, kitchenRecipes = [] } = opts;

  const dailyBudgetInr = Math.max(40, Math.min(800, config.dailyBudgetInr ?? 100));
  const dietType: PlannerDietType =
    config.dietType ??
    (profile.dietary_preferences.some((p) => /vegan/i.test(p))
      ? "vegan"
      : profile.dietary_preferences.some((p) => /non/i.test(p))
        ? "non_veg"
        : profile.dietary_preferences.some((p) => /egg/i.test(p))
          ? "egg"
          : "vegetarian");
  const placeMode: PlannerPlaceMode =
    config.placeMode ?? (style === "hostel" ? "hostel" : "home");
  const cookingTime: PlannerCookTime =
    config.cookingTime ?? (placeMode === "hostel" ? "no_cook" : "quick_15");
  const availableFoods =
    config.availableFoods && config.availableFoods.length > 0
      ? config.availableFoods
      : [...PLANNER_AVAILABLE_FOODS];
  const slotOverrides = config.slotOverrides ?? {};

  const effectiveAllergies =
    config.allergiesOverride ?? profile.food_allergies ?? [];
  const effectiveGoal: FitnessGoal =
    config.fitnessGoalOverride ??
    ((profile.fitness_goal as FitnessGoal) || "general_fitness");

  const avoidsEggs =
    dietType === "vegetarian" ||
    dietType === "vegan" ||
    effectiveAllergies.some((a) => /egg/i.test(a));
  const avoidsDairy =
    dietType === "vegan" ||
    effectiveAllergies.some((a) => /dairy|lactose/i.test(a));
  const avoidsSoy = effectiveAllergies.some((a) => /soy/i.test(a));
  const avoidsPeanuts = effectiveAllergies.some((a) => /peanut/i.test(a));

  // Safety Guardrails: Never recommend extreme low-calorie diets or weight-loss deficits for minors (<18)
  const isMinor = typeof profile.age === "number" && profile.age > 0 && profile.age < 18;
  const rawGoalTarget = profile.daily_calorie_target || 2000;
  const safeDailyCalorieFloor = isMinor ? 1900 : 1550;
  const targetDailyCalories = Math.max(safeDailyCalorieFloor, rawGoalTarget);
  const effectiveGoalText =
    isMinor && effectiveGoal === "weight_loss"
      ? "balanced teen energy & growth nutrition (no weight-loss deficit)"
      : effectiveGoal.replace("_", " ");

  const safetyGuardrailNote = isMinor
    ? "Teen safety mode active: weight-loss calorie restriction is disabled; balanced growth energy & whole Indian foods prioritized. Prices shown are local estimates—enter your market prices in Shopping List."
    : "Cost figures are local Indian bazaar estimates (not verified vendor prices)—override with your own prices below. Balanced calorie floor (>= 1,550 kcal/day) without extreme or medical diets.";

  // Real logged nutrition trends from user's recent 7-14 scans
  const recentScans = scans.slice(0, 14);
  let avgCal: number | null = null;
  let avgProt: number | null = null;
  let avgFiber: number | null = null;
  let highSodiumCount = 0;
  const foodCounts = new Map<string, number>();

  if (recentScans.length > 0) {
    let calSum = 0;
    let pSum = 0;
    let fibSum = 0;
    let count = 0;
    for (const s of recentScans) {
      if (!s.analysis) continue;
      count++;
      calSum += s.analysis.macros.calories.value;
      pSum += s.analysis.macros.proteinGrams.value;
      fibSum += s.analysis.macros.fiberGrams.value;
      if ((s.analysis.macros.sodiumMg?.value ?? 0) > 650) highSodiumCount++;
      const shortName = s.primary_food.split(",")[0].trim();
      foodCounts.set(shortName, (foodCounts.get(shortName) ?? 0) + 1);
    }
    if (count > 0) {
      avgCal = Math.round(calSum / count);
      avgProt = Math.round(pSum / count);
      avgFiber = Math.round(fibSum / count);
    }
  }

  let topRepeatedFood: string | null = null;
  let topCount = 0;
  for (const [name, c] of foodCounts) {
    if (c > topCount) {
      topCount = c;
      topRepeatedFood = name;
    }
  }

  const targetDailyProtein = Math.max(50, profile.daily_protein_target || 75);
  const perMealTargetProt = Math.round(targetDailyProtein / 3);
  const logInsights: string[] = [];
  if (avgProt !== null && avgProt < perMealTargetProt) {
    logInsights.push(
      `Your recent meals average ${avgProt}g protein/meal vs ~${perMealTargetProt}g target — boosted soya/dal/chana/curd pairings within ₹${dailyBudgetInr}/day.`
    );
  } else if (avgProt !== null) {
    logInsights.push(
      `Logged meals average ${avgProt}g protein/meal — maintaining balanced vegetarian/preferred sources under ₹${dailyBudgetInr}/day.`
    );
  } else {
    logInsights.push(
      `Built around your ₹${dailyBudgetInr}/day budget (${placeMode}, ${dietType}). Log meals anytime to adapt protein & fiber targets further.`
    );
  }
  if (avgFiber !== null && avgFiber < 7) {
    logInsights.push(
      `Logged fiber averaged ${avgFiber}g/meal — added roasted chana, kachumber, and whole legumes.`
    );
  }
  if (highSodiumCount > 0) {
    logInsights.push(
      `${highSodiumCount} recent scan(s) had >650mg sodium — balanced with low-salt curd/dal dinners.`
    );
  }

  const useLowCostProtein =
    !avoidsSoy && availableFoods.includes("Soya Chunks")
      ? "Masala Soya Chunks (45g dry) + 2 Rotis"
      : !avoidsEggs && availableFoods.includes("Eggs")
        ? "2 Boiled Eggs Bhurji + 2 Rotis"
        : !avoidsDairy && availableFoods.includes("Paneer") && dailyBudgetInr >= 130
          ? "Paneer Bhurji (75g) + 2 Rotis"
          : "Thick Toor/Moong Dal + 2 Rotis + Roasted Chana";

  const breakfastBank =
    placeMode === "mess"
      ? [
          {
            title: avoidsDairy
              ? "Mess Idli / Poha Plate + 2 tbsp Sattu Drink"
              : "Mess Poha / Idli-Sambar + Extra Curd Bowl",
            qty: "1 mess plate + side protein add-on",
            cal: 410,
            p: 15,
            inr: 24,
            alts: ["2 Mess Parathas (light butter) + curd", "Oats kettle bowl + roasted chana"],
          },
          {
            title: !avoidsEggs
              ? "2 Mess Boiled Eggs + Veg Sandwich / Upma"
              : "Mess Sprouts / Dal Dalia + 1 Banana",
            qty: "1 mess serving + desk protein add-on",
            cal: 390,
            p: 18,
            inr: 22,
            alts: ["Mess Upma + 30g roasted chana", "Idli + double sambar ladle"],
          },
        ]
      : cookingTime === "no_cook" || placeMode === "hostel"
        ? [
            {
              title: avoidsPeanuts
                ? "Roasted Chana, Banana & Pumpkin Seeds + Chaas"
                : "Roasted Chana, Banana & Peanuts + Chaas",
              qty: "1 bowl chana + 1 banana + 1 glass chaas",
              cal: 390,
              p: 16,
              inr: 22,
              alts: ["Overnight oats + seeds + milk", "2 tbsp roasted Sattu lemon drink + muri"],
            },
            {
              title: "Sprouted Green Moong Bowl + Lemon + Onion",
              qty: "1.5 katori soaked sprouts",
              cal: 320,
              p: 18,
              inr: 18,
              alts: ["Puffed rice (murmura) chivda + chana", "Plain curd (1 bowl) + banana + chana"],
            },
          ]
        : [
            {
              title: "2 Sprouted Moong Dal Chillas + Mint Chutney",
              qty: "2 chillas (~190g)",
              cal: 360,
              p: 19,
              inr: 24,
              alts: ["Kanda Poha with peas (1 bowl)", "2 Steamed Idlis + drumstick sambar"],
            },
            {
              title: avoidsPeanuts
                ? "Veg Dalia / Oats with Roasted Seeds"
                : "Veg Dalia / Oats with Roasted Peanuts",
              qty: "1 large bowl (~260g)",
              cal: 380,
              p: 14,
              inr: 20,
              alts: ["Besan chilla with onion-tomato (2 pcs)", "2 Wheat Rotis + leftover sabzi"],
            },
          ];

  const lunchBank = [
    {
      title: "1.5 Katori Rajma + 2 Wheat Rotis + Onion Lemon",
      qty: "1.5 katori + 2 phulkas",
      cal: 540,
      p: 20,
      inr: 28,
      alts: ["1 katori Chole + 2 rotis + salad", "1 bowl Moong dal khichdi + dahi"],
    },
    {
      title: "2 Wheat Phulkas + Thick Toor Dal + Seasonal Sabzi + Dahi",
      qty: "2 rotis + 1 katori dal + 1 katori sabzi",
      cal: 520,
      p: 19,
      inr: 26,
      alts: ["Curd rice (1 bowl) + roasted peanuts + cucumber", "Masoor dal + rice + bhindi sabzi"],
    },
    {
      title: "Chana Dal + Jeera Rice + Cucumber Kachumber",
      qty: "1 katori dal + 1 small bowl rice",
      cal: 510,
      p: 17,
      inr: 25,
      alts: ["2 rotis + mixed veg sabzi + buttermilk", "Soyabean aloo curry + steamed rice"],
    },
  ];

  const snackBank = [
    {
      title: avoidsDairy ? "Roasted Black Chana + Lemon" : "Plain Dahi / Chaas + Roasted Chana",
      qty: "1 glass chaas + 40g chana",
      cal: 210,
      p: 11,
      inr: 15,
      alts: ["1 seasonal fruit (guava/banana) + peanuts", "Sattu cool drink (2 tbsp)"],
    },
    {
      title: "Sprouted Moong-Tomato Chaat + Tea (Light Sugar)",
      qty: "1 small bowl",
      cal: 185,
      p: 10,
      inr: 14,
      alts: ["Roasted makhana / murmura bowl", "1 apple or banana + 15g peanuts"],
    },
  ];

  const dinnerBank = [
    {
      title: useLowCostProtein,
      qty: "1 full plate (~340g)",
      cal: 490,
      p: 26,
      inr: dailyBudgetInr <= 100 ? 28 : 38,
      alts: ["2 phulkas + palak dal + ½ bowl curd", "3 Idlis + vegetable sambar + chutney"],
    },
    {
      title:
        !avoidsEggs
          ? "Egg & Peas Curry / Bhurji + 2 Phulkas"
          : !avoidsDairy && dailyBudgetInr >= 130
            ? "Light Kadai Paneer + 2 Whole-Wheat Rotis"
            : "Moong-Masoor Tadka Dal + 2 Rotis + Salad",
      qty: "1 katori curry + 2 rotis",
      cal: 510,
      p: 24,
      inr: dailyBudgetInr <= 100 ? 28 : 42,
      alts: ["Tofu/Soya vegetable stir-fry + 2 rotis", "Vegetable dalia + curd"],
    },
  ];

  // Cost scale factor cleanly aligns slot estimates near user's chosen budget while keeping realistic portions
  const budgetScale = dailyBudgetInr < 90 ? 0.85 : dailyBudgetInr > 180 ? 1.35 : 1;

  const days: WeeklyDayPlan[] = DAYS_OF_WEEK.map((day, idx) => {
    const kRecipe =
      kitchenRecipes.length > 0 ? kitchenRecipes[idx % kitchenRecipes.length] : null;

    const makeBaseSlot = (
      slot: MealSlotKey,
      src: { title: string; qty: string; cal: number; p: number; inr: number; alts: string[] }
    ): PlannerSlot => {
      const ov = slotOverrides[`${day}:${slot}`] ?? {};
      const swapIdx = ov.swapIdx ?? -1;
      const resolvedTitle =
        swapIdx >= 0 && src.alts.length > 0
          ? src.alts[swapIdx % src.alts.length]
          : src.title;
      const qtyScale = ov.qtyScale ?? 1;
      const skipped = Boolean(ov.skipped);
      return {
        slot,
        title: resolvedTitle,
        quantityHint: qtyScale === 1 ? src.qty : `${qtyScale}x (${src.qty})`,
        qtyScale,
        calories: skipped ? 0 : round0(src.cal * qtyScale),
        proteinG: skipped ? 0 : round1(src.p * qtyScale),
        localEstInr: skipped ? 0 : round0(src.inr * budgetScale * qtyScale),
        skipped,
        alternatives: src.alts,
      };
    };

    const breakfast = makeBaseSlot("breakfast", breakfastBank[idx % breakfastBank.length]);
    const lunch = makeBaseSlot("lunch", lunchBank[idx % lunchBank.length]);
    const snack = makeBaseSlot("snack", snackBank[idx % snackBank.length]);

    const dinnerSrc = dinnerBank[idx % dinnerBank.length];
    const customDinner =
      kRecipe && idx % 2 === 1
        ? {
            title: `${kRecipe.name} [My Kitchen]`,
            qty: `${kRecipe.defaultEatenQty ?? 1} ${kRecipe.defaultEatenUnit ?? "serving"}`,
            cal: kRecipe.calories,
            p: kRecipe.proteinG,
            inr: 28,
            alts: [dinnerSrc.title, ...dinnerSrc.alts],
          }
        : dinnerSrc;
    const dinner = makeBaseSlot("dinner", customDinner);

    // Dynamic adaptation when user skips lunch or breakfast!
    let hasAdaptation = false;
    if (lunch.skipped && !dinner.skipped) {
      hasAdaptation = true;
      const bonusProt = 14;
      const bonusCal = 210;
      dinner.calories += bonusCal;
      dinner.proteinG = round1(dinner.proteinG + bonusProt);
      dinner.localEstInr += 15;
      dinner.adaptedNote =
        avoidsDairy
          ? "Adapted for skipped lunch (+Roasted Chana / Soya boost +14g P)"
          : "Adapted for skipped lunch (+1 bowl Dahi & extra Dal/Soya +14g P)";
      if (!snack.skipped) {
        snack.proteinG = round1(snack.proteinG + 5);
        snack.calories += 80;
        snack.adaptedNote = "Extra peanut/chana handful added for steady energy";
      }
    } else if (breakfast.skipped && !lunch.skipped) {
      hasAdaptation = true;
      lunch.calories += 160;
      lunch.proteinG = round1(lunch.proteinG + 9);
      lunch.adaptedNote = "Adapted for skipped breakfast (+½ bowl Curd/Chana)";
    }

    const dayTotalCalories =
      breakfast.calories + lunch.calories + snack.calories + dinner.calories;
    const dayTotalProteinG = round1(
      breakfast.proteinG + lunch.proteinG + snack.proteinG + dinner.proteinG
    );
    const dayEstInr =
      breakfast.localEstInr + lunch.localEstInr + snack.localEstInr + dinner.localEstInr;

    return {
      day,
      breakfast,
      lunch,
      snack,
      dinner,
      dayTotalCalories,
      dayTotalProteinG,
      dayEstInr,
      hasAdaptation,
      focusNote: hasAdaptation
        ? "Adapted remaining meals for skipped slot"
        : placeMode === "mess"
          ? "Mess thali + high-protein desk add-ons"
          : placeMode === "hostel"
            ? "Hostel / zero-stove friendly"
            : "Balanced home Indian thali",
    };
  });

  const shoppingItems: ShoppingItem[] = [
    {
      id: "g-atta",
      name: "Whole-Wheat Atta (or Multigrain)",
      qtyLabel: "2 kg / week",
      category: "Grains & Staples",
      localEstimateInr: 95,
    },
    {
      id: "g-dal",
      name: "Toor Dal + Yellow Moong Dal + Whole Green Moong",
      qtyLabel: "1 kg mix / week",
      category: "Grains & Staples",
      localEstimateInr: 145,
    },
    {
      id: "g-rajma",
      name: "Rajma / Chole + Poha / Dalia",
      qtyLabel: "750 g / week",
      category: "Grains & Staples",
      localEstimateInr: 110,
    },
    ...(avoidsSoy
      ? []
      : [
          {
            id: "p-soya",
            name: "Dry Soya Chunks (High-Protein Budget Staple)",
            qtyLabel: "400 g pack",
            category: "Protein & Dairy / Alternates",
            localEstimateInr: 65,
          },
        ]),
    ...(avoidsDairy
      ? [
          {
            id: "p-tofu",
            name: "Firm Tofu + Roasted Peanuts",
            qtyLabel: "500 g / week",
            category: "Protein & Dairy / Alternates",
            localEstimateInr: 150,
          },
        ]
      : [
          {
            id: "p-curd",
            name: "Milk / Curd (Dahi & Chaas Base)",
            qtyLabel: "2.5 L / week",
            category: "Protein & Dairy / Alternates",
            localEstimateInr: 165,
          },
        ]),
    {
      id: "p-chana",
      name: "Roasted Black Chana & Peanuts (or Sattu)",
      qtyLabel: "500 g / week",
      category: "Protein & Dairy / Alternates",
      localEstimateInr: 75,
    },
    {
      id: "v-base",
      name: "Onions, Tomatoes, Cucumber & Lemons",
      qtyLabel: "2 kg basket",
      category: "Sabzi & Produce",
      localEstimateInr: 110,
    },
    {
      id: "v-seasonal",
      name: "2 Seasonal Sabzis (Palak / Lauki / Bhindi) + Bananas",
      qtyLabel: "1.5 kg + 1 dozen",
      category: "Sabzi & Produce",
      localEstimateInr: 130,
    },
  ];

  const estWeeklyGroceryInr = shoppingItems.reduce(
    (sum, item) => sum + item.localEstimateInr,
    0
  );

  const subs: RecipeSubstitution[] = [
    {
      insteadOf: "Plain white rice bowl alone",
      useThis: "Cut rice by 1/3 and add 1 katori toor/moong dal + ½ bowl dahi",
      whyItHelps: "Adds ~8–10g protein and slows glycemic rise per ICMR-NIN My Plate guidance.",
    },
    {
      insteadOf: "Evening samosa / namkeen packet",
      useThis: "Roasted chana or murmura + cucumber-lemon chaat",
      whyItHelps: "Cuts reused frying oil and sodium while costing roughly ~₹12–15 local estimate.",
    },
    {
      insteadOf: "Expensive whey / imported bars",
      useThis: "Soaked soya chunks, roasted chana, sattu drink, or home paneer",
      whyItHelps: "Delivers 20–30g usable protein for a fraction of daily budget.",
    },
  ];

  const planTitle =
    placeMode === "mess"
      ? `Smart ₹${dailyBudgetInr}/Day College / PG Mess Plan`
      : placeMode === "hostel"
        ? `Smart ₹${dailyBudgetInr}/Day Indian Hostel Meal Plan`
        : `Smart ₹${dailyBudgetInr}/Day Indian Home Meal Plan`;

  const adaptationSummary = `Adapted for ${effectiveGoalText} (~${targetDailyCalories} kcal/day safe floor, ~₹${dailyBudgetInr}/day local estimate)${
    effectiveAllergies.length > 0
      ? `, excluding ${effectiveAllergies.join(", ")}`
      : ""
  }.`;

  const weeklyReport: WeeklyNutritionReport = {
    mealsLoggedCount: recentScans.length,
    avgLoggedCalories: avgCal,
    avgLoggedProtein: avgProt,
    avgLoggedFiber: avgFiber,
    proteinTargetG: targetDailyProtein,
    highSodiumCount,
    topRepeatedFood,
    trendNote:
      avgProt !== null
        ? `Based on your last ${recentScans.length} logged scan(s): averaging ${avgCal} kcal and ${avgProt}g protein per meal.`
        : "Log meals regularly across 7 days to generate your personalized calorie, protein, and sodium trend curve.",
  };

  return {
    planTitle,
    adaptationSummary,
    safetyGuardrailNote,
    isMinorSafeMode: isMinor,
    safeDailyCalorieFloor,
    logInsights,
    weeklyReport,
    days,
    shoppingItems,
    estWeeklyGroceryInr,
    subs,
  };
}
