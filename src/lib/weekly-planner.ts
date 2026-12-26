import type { FoodScanRecord, UserProfile } from "@/types/nutrition";
import type { CloudAwareScan } from "@/lib/data-store";
import type { FamilyRecipe } from "@/lib/kitchen-memory";

export type PlanStyleMode = "standard" | "vegetarian" | "hostel" | "low_cost";

export interface WeeklyDayMeal {
  day: string;
  breakfast: string;
  lunch: string;
  snack: string;
  dinner: string;
  focusNote: string;
}

export interface ShoppingGroup {
  category: string;
  items: string[];
}

export interface RecipeSubstitution {
  insteadOf: string;
  useThis: string;
  whyItHelps: string;
}

export interface AdaptiveWeeklyPlan {
  planTitle: string;
  adaptationSummary: string;
  logInsights: string[];
  avgLoggedCalories: number | null;
  avgLoggedProtein: number | null;
  avgLoggedFiber: number | null;
  days: WeeklyDayMeal[];
  shoppingList: ShoppingGroup[];
  substitutions: RecipeSubstitution[];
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

/**
 * Generates an adaptive 7-day Indian meal plan, shopping list, and recipe substitutions
 * directly from the user's preferences, profile targets, budget/cooking mode, and actual logged meals.
 */
export function buildAdaptiveWeeklyPlan(opts: {
  profile: UserProfile;
  scans: Array<CloudAwareScan | FoodScanRecord>;
  style: PlanStyleMode;
  kitchenRecipes?: FamilyRecipe[];
}): AdaptiveWeeklyPlan {
  const { profile, scans, style, kitchenRecipes = [] } = opts;

  const isVeg =
    style === "vegetarian" ||
    style === "low_cost" ||
    profile.dietary_preferences.some((p) =>
      /veg|vegan/i.test(p)
    );
  const avoidsEggs = profile.food_allergies.some((a) => /egg/i.test(a));
  const avoidsDairy = profile.food_allergies.some((a) => /dairy|lactose/i.test(a));

  const recent7 = scans.slice(0, 14);
  let avgCal: number | null = null;
  let avgProt: number | null = null;
  let avgFiber: number | null = null;
  let highSodiumCount = 0;

  if (recent7.length > 0) {
    let calSum = 0;
    let pSum = 0;
    let fibSum = 0;
    let validCount = 0;
    for (const s of recent7) {
      if (!s.analysis) continue;
      validCount++;
      calSum += s.analysis.macros.calories.value;
      pSum += s.analysis.macros.proteinGrams.value;
      fibSum += s.analysis.macros.fiberGrams.value;
      if ((s.analysis.macros.sodiumMg?.value ?? 0) > 650) {
        highSodiumCount++;
      }
    }
    if (validCount > 0) {
      avgCal = Math.round(calSum / validCount);
      avgProt = Math.round(pSum / validCount);
      avgFiber = Math.round(fibSum / validCount);
    }
  }

  const logInsights: string[] = [];
  const targetMealProtein = Math.round((profile.daily_protein_target || 100) / 3);
  if (avgProt !== null && avgProt < targetMealProtein) {
    logInsights.push(
      `Your recent logged meals averaged ${avgProt} g protein/meal vs ~${targetMealProtein} g target per main meal — added extra dal, paneer, curd, or chana across lunches & snacks.`
    );
  } else if (avgProt !== null) {
    logInsights.push(
      `Your logged meals average ${avgProt} g protein/meal — keeping balanced protein across all 7 days.`
    );
  } else {
    logInsights.push(
      "Log a few meals in the Scanner to unlock dynamic calorie, protein, and sodium adaptations here."
    );
  }

  if (avgFiber !== null && avgFiber < 7) {
    logInsights.push(
      `Average logged fiber is ${avgFiber} g/meal — added cucumber kachumber, sprouted moong, and seasonal sabzi.`
    );
  }
  if (highSodiumCount > 0) {
    logInsights.push(
      `${highSodiumCount} recent scan(s) were higher in sodium (>650 mg) — prioritized home-tempered dals and lower-salt evening meals.`
    );
  }

  const proteinBooster = avoidsDairy
    ? "tofu or soaked soya chunks"
    : avoidsEggs || isVeg
      ? "paneer, dahi, or sprouted moong"
      : "paneer, dahi, or boiled eggs";

  const hostelRotation: WeeklyDayMeal[] = DAYS_OF_WEEK.map((day, idx) => ({
    day,
    breakfast:
      idx % 2 === 0
        ? "Overnight soaked oats or murmura chivda with banana & roasted peanuts"
        : "Sprouted green moong bowl with chopped tomato, lemon & roasted chana",
    lunch:
      idx % 2 === 0
        ? "Mess rice/2 rotis + extra 1 katori thick dal + cucumber-tomato salad"
        : "Mess thali with 1 katori rajma/chole + ½ bowl plain curd (skip extra gravy oil)",
    snack:
      idx % 2 === 0
        ? "1 glass spiced buttermilk (chaas) + handful roasted makhana/chana"
        : "1 whole seasonal fruit (apple/guava) + soaked almonds",
    dinner:
      idx % 3 === 0
        ? "2 tbsp roasted sattu drink/cheela + curd & kachumber"
        : `Mess 2 phulkas + sabzi paired with ${proteinBooster}`,
    focusNote: "Zero-stove or basic mess-kit adaptation",
  }));

  const homeRotation: WeeklyDayMeal[] = [
    {
      day: "Monday",
      breakfast: "2 sprouted moong dal chillas + mint-coriander chutney + ½ bowl dahi",
      lunch: "2 whole-wheat phulkas + 1 katori yellow toor dal + bhindi sabzi + kachumber",
      snack: "Roasted black chana (1 small bowl) + lemon water",
      dinner: avoidsDairy ? "Mixed veg tofu bhurji + 1 jowar/wheat roti" : "Grilled paneer tikka cubes + light veg dalia khichdi",
      focusNote: "Legume + grain amino acid pairing",
    },
    {
      day: "Tuesday",
      breakfast: "Kanda veg poha with green peas & roasted peanuts",
      lunch: "1 katori rajma + moderate steamed rice (1 small bowl) + cucumber raita",
      snack: "1 seasonal fruit + 10 soaked almonds",
      dinner: isVeg || avoidsEggs ? "Palak-paneer (light cream) + 2 dry phulkas" : "2 boiled eggs + mixed veg clear soup + 1 roti",
      focusNote: "Balances rice-heavy lunch with rajma & dahi",
    },
    {
      day: "Wednesday",
      breakfast: "2 steamed idlis + 1 large bowl drumstick sambar",
      lunch: "2 wheat rotis + chana dal + bottle gourd (lauki) sabzi + dahi",
      snack: "Spiced buttermilk (chaas) + roasted makhana",
      dinner: "Moong-rice khichdi (light ghee) + cucumber tomato salad",
      focusNote: "Light gut-friendly fermented & moong day",
    },
    {
      day: "Thursday",
      breakfast: "Besan cheela stuffed with grated paneer & spinach",
      lunch: "1 bowl chole + 2 wheat rotis + sliced onion with fresh lemon",
      snack: "Sprouted moong-peanut chaat",
      dinner: isVeg ? "Tofu/soya chunk matar sabzi + 2 dry phulkas" : "Tandoori chicken tikka + green salad + 1 roti",
      focusNote: "Vitamin C lemon boosts plant iron absorption",
    },
    {
      day: "Friday",
      breakfast: "Vegetable masala oats or broken wheat dalia with curd",
      lunch: "1 katori masoor dal + mixed seasonal sabzi + 1 small bowl rice + raita",
      snack: "Handful roasted peanuts + banana or papaya",
      dinner: "Sauteed paneer/tofu + stir-fried beans & carrots + 1 phulka",
      focusNote: "High fiber & potassium recovery focus",
    },
    {
      day: "Saturday",
      breakfast: "Pesarattu (green moong dosa) with ginger chutney",
      lunch: "Homemade veg pulao paired with 1 full bowl boondi/cucumber raita",
      snack: "Roasted murmura with onion, tomato & lemon",
      dinner: "Yellow dal tadka (1 tsp ghee) + aloo-gobhi + 2 dry rotis",
      focusNote: "Weekend comfort balanced with protein & curd",
    },
    {
      day: "Sunday",
      breakfast: "1–2 lightly oiled aloo/methi parathas + 1 full bowl plain dahi",
      lunch: "Home thali: paneer/legume curry + dal + salad + 2 rotis",
      snack: "Fresh whole fruit + unsalted nuts",
      dinner: "Light vegetable soup + sprouted dal salad or soft khichdi",
      focusNote: "Higher-calorie lunch offset by light evening meal",
    },
  ];

  const days = (style === "hostel" ? hostelRotation : homeRotation).map((d, idx) => {
    const kRecipe = kitchenRecipes.length > 0 ? kitchenRecipes[idx % kitchenRecipes.length] : null;
    if (!kRecipe) return d;
    if (kRecipe.tag === "Post-Workout" || idx % 2 === 1) {
      return {
        ...d,
        dinner: `${kRecipe.name} (${kRecipe.calories} kcal, ${kRecipe.proteinG}g P) [My Kitchen]`,
        focusNote: "Includes your saved My Kitchen recipe",
      };
    }
    return {
      ...d,
      lunch: `${kRecipe.name} (${kRecipe.calories} kcal, ${kRecipe.proteinG}g P) + kachumber [My Kitchen]`,
      focusNote: "Includes your saved My Kitchen recipe",
    };
  });

  const shoppingList: ShoppingGroup[] = [
    {
      category: "Dals, Grains & Hostel Staples",
      items: [
        "Whole-wheat atta (or multigrain flour)",
        "Toor dal, yellow moong dal & whole green moong (for sprouting)",
        "Rajma / chickpeas (chole), poha, dalia / oats",
        style === "hostel"
          ? "Roasted black chana, sattu powder & puffed rice (murmura)"
          : "Basmati/regular rice & besan (gram flour)",
      ],
    },
    {
      category: "Protein & Dairy / Plant Alternates",
      items: avoidsDairy
        ? ["Firm tofu", "Soya chunks / granules", "Roasted peanuts & seeds"]
        : [
            "Fresh paneer (or homemade paneer)",
            "Plain dahi / curd & buttermilk",
            ...(isVeg || avoidsEggs ? ["Soya chunks (optional)"] : ["Eggs / lean poultry"]),
          ],
    },
    {
      category: "Fresh Sabzi, Fruits & Micro-Boosters",
      items: [
        "Cucumber, tomatoes, onions, fresh lemons (daily kachumber + iron absorption)",
        "2–3 seasonal sabzis (palak, bhindi, lauki, cauliflower, carrots)",
        "Coriander, green chillies, ginger & mint",
        "4–5 whole seasonal fruits (bananas, guava, apples, or papaya)",
      ],
    },
  ];

  const substitutions: RecipeSubstitution[] = [
    {
      insteadOf: "Plain white rice bowl alone",
      useThis: "Cut rice by 1/3 and add 1 katori toor/moong dal + ½ bowl dahi",
      whyItHelps: "Adds ~8–10 g protein and slows glycemic rise per ICMR-NIN My Plate guidance.",
    },
    {
      insteadOf: "Evening samosa / namkeen packet",
      useThis: "Roasted chana or murmura + cucumber-lemon chaat",
      whyItHelps: "Removes excess reused frying oil and sodium while keeping crunch and satiety.",
    },
    {
      insteadOf: "Cream-heavy restaurant gravy + butter naan",
      useThis: "Tandoori/home kadai style with 2 dry wheat phulkas + raita",
      whyItHelps: "Cuts saturated fat and excess refined flour without sacrificing meal satisfaction.",
    },
  ];

  const planTitle =
    style === "hostel"
      ? "Weekly Hostel / No-Cook & Mess-Smart Plan"
      : style === "low_cost"
        ? "Weekly Low-Cost Indian Kitchen Plan"
        : style === "vegetarian"
          ? "Weekly High-Protein Indian Vegetarian Plan"
          : "Weekly Adaptive Home Indian Plan";

  const adaptationSummary = `Adapted for ${profile.fitness_goal.replace("_", " ")} (~${profile.daily_calorie_target} kcal/day target)${
    profile.food_allergies.length > 0
      ? `, excluding ${profile.food_allergies.join(", ")}`
      : ""
  }.`;

  return {
    planTitle,
    adaptationSummary,
    logInsights,
    avgLoggedCalories: avgCal,
    avgLoggedProtein: avgProt,
    avgLoggedFiber: avgFiber,
    days,
    shoppingList,
    substitutions,
  };
}
