import type { FoodAnalysisResult } from "@/types/nutrition";

export type SwapFilterTag = "all" | "vegetarian" | "hostel" | "low_cost";

export interface CuratedIndianSwap {
  id: string;
  name: string;
  actionSummary: string;
  nutritionImpact: string;
  tags: Array<"vegetarian" | "hostel" | "low_cost">;
  guidanceNote: string;
}

const CONTEXTUAL_INDIAN_SWAPS: Array<{
  trigger: (analysis: FoodAnalysisResult) => boolean;
  swap: CuratedIndianSwap;
}> = [
  {
    trigger: (a) => a.macros.carbohydratesGrams.value >= 55,
    swap: {
      id: "add-dal-or-curd",
      name: "Add 1 katori toor/moong dal or ½ bowl plain dahi",
      actionSummary:
        "Pairs rice or flatbread carbohydrates with legume/dairy protein and slows post-meal sugar spikes.",
      nutritionImpact: "+7 to 10 g protein • smoother energy",
      tags: ["vegetarian", "low_cost"],
      guidanceNote: "ICMR-NIN My Plate balance tip",
    },
  },
  {
    trigger: (a) => a.macros.proteinGrams.value < 22,
    swap: {
      id: "hostel-roasted-chana-sprouts",
      name: "Add a handful of roasted chana or sprouted moong salad",
      actionSummary:
        "Zero-cooking protein and fiber booster ideal for hostel rooms, tiffins, and evening cravings.",
      nutritionImpact: "+8 to 11 g protein • +5 g fiber",
      tags: ["vegetarian", "hostel", "low_cost"],
      guidanceNote: "No kitchen needed • Pantry staple",
    },
  },
  {
    trigger: (a) =>
      a.macros.fatGrams.value >= 24 ||
      a.primaryFood.toLowerCase().includes("fried") ||
      a.primaryFood.toLowerCase().includes("samosa") ||
      a.primaryFood.toLowerCase().includes("pakora"),
    swap: {
      id: "hostel-buttermilk-poha",
      name: "Swap deep-fried snacks for roasted murmura/poha + chaas",
      actionSummary:
        "Replaces excess reused cooking oil with fermented buttermilk probiotics and light whole grains.",
      nutritionImpact: "~150 kcal lighter • lower trans/saturated fat",
      tags: ["vegetarian", "hostel", "low_cost"],
      guidanceNote: "Reduces oil load without losing crunch",
    },
  },
  {
    trigger: (a) => a.macros.fiberGrams.value < 8,
    swap: {
      id: "add-kachumber-cucumber",
      name: "Add raw cucumber, tomato, onion & lemon kachumber",
      actionSummary:
        "No-cook vitamin C and water-rich fiber side that helps non-heme iron uptake from dal/greens.",
      nutritionImpact: "+2.5 g fiber • Vitamin C boost",
      tags: ["vegetarian", "hostel", "low_cost"],
      guidanceNote: "Pairs well with any Indian thali",
    },
  },
  {
    trigger: () => true,
    swap: {
      id: "sattu-or-dahi-boost",
      name: "Mix 2 tbsp roasted sattu into spiced chaas or add ½ bowl dahi",
      actionSummary:
        "Traditional high-protein rural & student staple requiring only water/curd and a spoon.",
      nutritionImpact: "+7 g plant protein • gut hydration",
      tags: ["vegetarian", "hostel", "low_cost"],
      guidanceNote: "Traditional affordable staple",
    },
  },
];

export function getFilteredIndianSwaps(
  analysis: FoodAnalysisResult,
  filter: SwapFilterTag
): CuratedIndianSwap[] {
  const fromAi: CuratedIndianSwap[] = analysis.smartAlternatives.map((alt, i) => ({
    id: `ai-swap-${i}`,
    name: alt.name,
    actionSummary: alt.reason,
    nutritionImpact: [alt.calorieDeltaNote, alt.proteinDeltaNote]
      .filter(Boolean)
      .join(" • "),
    tags: [
      ...(alt.name.toLowerCase().includes("chicken") ||
      alt.name.toLowerCase().includes("egg") ||
      alt.name.toLowerCase().includes("fish")
        ? ([] as const)
        : (["vegetarian"] as const)),
      ...(alt.name.toLowerCase().includes("curd") ||
      alt.name.toLowerCase().includes("idli") ||
      alt.name.toLowerCase().includes("chana") ||
      alt.name.toLowerCase().includes("dalia") ||
      alt.name.toLowerCase().includes("oats")
        ? (["hostel", "low_cost"] as const)
        : (["low_cost"] as const)),
    ],
    guidanceNote: alt.bestForGoal,
  }));

  const curatedMatches = CONTEXTUAL_INDIAN_SWAPS.filter((entry) =>
    entry.trigger(analysis)
  ).map((entry) => entry.swap);

  // Deduplicate by id/name, preferring practical ICMR-NIN Indian kitchen swaps
  const combined = [...curatedMatches, ...fromAi];
  const seen = new Set<string>();
  const unique = combined.filter((item) => {
    const key = item.name.toLowerCase().slice(0, 26);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  if (filter === "all") return unique.slice(0, 4);
  return unique.filter((item) => item.tags.includes(filter)).slice(0, 4);
}
