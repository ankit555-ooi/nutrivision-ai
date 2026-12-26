import type { OrganId } from "@/types/nutrition";

export interface RecommendedFoodItem {
  name: string;
  benefit: string;
  keyNutrient: string;
}

export interface AnatomyDietGuide {
  heading: string;
  whyItNeedsIt: string;
  keyNutrients: string[];
  foodsToEat: RecommendedFoodItem[];
  dailyTip: string;
}

const BASE_ORGAN_DIETS: Record<OrganId, AnatomyDietGuide> = {
  muscles: {
    heading: "Foods to Keep Muscles Strong",
    whyItNeedsIt:
      "Muscles repair tiny daily wear and build strength using protein, magnesium, and potassium.",
    keyNutrients: ["Protein", "Magnesium", "Potassium", "Vitamin B12"],
    foodsToEat: [
      {
        name: "Paneer, Curd & Tofu",
        benefit: "Slow-release protein for steady muscle repair",
        keyNutrient: "Protein + Ca",
      },
      {
        name: "Moong Dal, Rajma & Eggs",
        benefit: "Builds muscle fibers and keeps energy steady",
        keyNutrient: "Amino Acids",
      },
      {
        name: "Bananas & Coconut Water",
        benefit: "Prevents cramps and balances muscle fluids",
        keyNutrient: "Potassium",
      },
      {
        name: "Spinach, Almonds & Pumpkin Seeds",
        benefit: "Relaxes tight muscles and boosts recovery",
        keyNutrient: "Magnesium + Iron",
      },
    ],
    dailyTip:
      "Include a protein-rich food in every main meal, and drink water after physical activity.",
  },
  bones: {
    heading: "Foods to Keep Bones Dense & Healthy",
    whyItNeedsIt:
      "Bones are living tissue that stay strong with calcium, vitamin D, phosphorus, and protein.",
    keyNutrients: ["Calcium", "Vitamin D", "Phosphorus", "Vitamin K"],
    foodsToEat: [
      {
        name: "Milk, Dahi (Yogurt) & Paneer",
        benefit: "High-absorption calcium for strong bone density",
        keyNutrient: "Calcium",
      },
      {
        name: "Ragi (Finger Millet) & Til (Sesame)",
        benefit: "Rich plant calcium & minerals for spine and joints",
        keyNutrient: "Ca + Phosphorus",
      },
      {
        name: "Sunlight, Mushrooms & Egg Yolk",
        benefit: "Provides Vitamin D so your body absorbs calcium",
        keyNutrient: "Vitamin D",
      },
      {
        name: "Palak, Broccoli & Walnuts",
        benefit: "Supports bone matrix and reduces joint stiffness",
        keyNutrient: "Vitamin K + Mg",
      },
    ],
    dailyTip:
      "Pair calcium-rich foods like curd or ragi with 15 minutes of morning sunlight for Vitamin D.",
  },
  heart: {
    heading: "Foods for Heart & Blood Flow",
    whyItNeedsIt:
      "Your heart and blood vessels thrive on soluble fiber, potassium, and healthy unsaturated fats.",
    keyNutrients: ["Omega-3", "Potassium", "Soluble Fiber", "Iron"],
    foodsToEat: [
      {
        name: "Oats, Dalia & Whole Wheat",
        benefit: "Helps keep cholesterol in a healthy range",
        keyNutrient: "Soluble Fiber",
      },
      {
        name: "Walnuts, Flaxseeds & Mustard Oil",
        benefit: "Good fats that support smooth circulation",
        keyNutrient: "Omega-3",
      },
      {
        name: "Pomegranate, Beetroot & Palak",
        benefit: "Supports nitric oxide & healthy red blood cells",
        keyNutrient: "Iron + Folate",
      },
      {
        name: "Tomatoes, Bananas & Coconut Water",
        benefit: "Helps balance sodium and blood pressure",
        keyNutrient: "Potassium",
      },
    ],
    dailyTip:
      "Keep fried snacks and extra table salt light, and add fresh herbs or lemon for flavor.",
  },
  brain: {
    heading: "Foods for Brain, Focus & Nerves",
    whyItNeedsIt:
      "Nerve signals and memory depend on Vitamin B12, omega fats, choline, and steady glucose.",
    keyNutrients: ["Vitamin B12", "Omega-3", "Choline", "Folate"],
    foodsToEat: [
      {
        name: "Walnuts & Chia / Flaxseeds",
        benefit: "Nourishes brain cell membranes and focus",
        keyNutrient: "Omega-3",
      },
      {
        name: "Curd, Milk, Paneer & Eggs",
        benefit: "Supports nerve insulation and steady alertness",
        keyNutrient: "Vitamin B12 + Choline",
      },
      {
        name: "Green Leafy Veggies & Moong",
        benefit: "Supplies folate for calm mood and mental clarity",
        keyNutrient: "Folate (B9)",
      },
      {
        name: "Berries, Amla & Turmeric",
        benefit: "Protects brain cells from oxidative stress",
        keyNutrient: "Antioxidants",
      },
    ],
    dailyTip:
      "Do not skip meals for long hours — pair complex carbs with protein for steady focus.",
  },
  liver: {
    heading: "Foods to Support Liver Health",
    whyItNeedsIt:
      "The liver processes nutrients and filters waste using antioxidants, choline, and clean protein.",
    keyNutrients: ["Antioxidants", "Choline", "B Vitamins", "Fiber"],
    foodsToEat: [
      {
        name: "Cruciferous Veggies (Broccoli, Cabbage)",
        benefit: "Supports natural liver detox enzymes",
        keyNutrient: "Phytonutrients",
      },
      {
        name: "Garlic, Turmeric & Lemon",
        benefit: "Antioxidant support against inflammation",
        keyNutrient: "Curcumin + Vit C",
      },
      {
        name: "Dal, Sprouts & Green Tea",
        benefit: "Light protein and polyphenols for liver balance",
        keyNutrient: "Plant Protein",
      },
      {
        name: "Walnuts & Olive / Cold-Pressed Oil",
        benefit: "Healthy fats instead of deep-fried oils",
        keyNutrient: "Unsaturated Fat",
      },
    ],
    dailyTip:
      "Limit sugary drinks and reused deep-frying oil; stay well hydrated through the day.",
  },
  stomach: {
    heading: "Foods for Comfortable Digestion",
    whyItNeedsIt:
      "Gentle fiber, fermented foods, and soothing spices keep stomach acid and digestion calm.",
    keyNutrients: ["Prebiotic Fiber", "Probiotics", "Gingerols", "Water"],
    foodsToEat: [
      {
        name: "Curd, Chaas (Buttermilk) & Idli",
        benefit: "Natural probiotics for easy stomach breakdown",
        keyNutrient: "Probiotics",
      },
      {
        name: "Moong Dal Khichdi & Rice",
        benefit: "Gentle, easy-to-digest everyday nourishment",
        keyNutrient: "Light Carbs",
      },
      {
        name: "Ginger, Jeera & Ajwain",
        benefit: "Natural digestive enzymes that ease bloating",
        keyNutrient: "Carminatives",
      },
      {
        name: "Papaya & Ripe Banana",
        benefit: "Soothes the stomach lining cleanly",
        keyNutrient: "Soft Fiber",
      },
    ],
    dailyTip:
      "Chew slowly and avoid eating very heavy or spicy fried meals right before sleeping.",
  },
  intestines: {
    heading: "Foods for Gut & Intestine Health",
    whyItNeedsIt:
      "Beneficial gut bacteria feed on diverse plant fibers and fermented foods to boost immunity.",
    keyNutrients: ["Dietary Fiber", "Probiotics", "Polyphenols", "Zinc"],
    foodsToEat: [
      {
        name: "Dahi, Chaas & Fermented Dosa/Idli",
        benefit: "Adds helpful live cultures to your gut",
        keyNutrient: "Probiotics",
      },
      {
        name: "Whole Dal, Chana & Sabzi",
        benefit: "Feeds healthy gut bacteria with diverse fiber",
        keyNutrient: "Prebiotic Fiber",
      },
      {
        name: "Cucumber, Carrot & Kachumber Salad",
        benefit: "Keeps digestion smooth and regular",
        keyNutrient: "Insoluble Fiber",
      },
      {
        name: "Apple, Guava & Flaxseeds",
        benefit: "Strengthens the intestinal lining cleanly",
        keyNutrient: "Pectin + Mucilage",
      },
    ],
    dailyTip:
      "Include at least one fermented food and two colors of vegetables or fruits each day.",
  },
  kidneys: {
    heading: "Foods to Support Kidney Balance",
    whyItNeedsIt:
      "Kidneys filter fluid and minerals cleanly when salt is moderate and water intake is steady.",
    keyNutrients: ["Water", "Potassium", "Citrate", "Antioxidants"],
    foodsToEat: [
      {
        name: "Plain Water & Coconut Water",
        benefit: "Helps flush waste cleanly without extra sugar",
        keyNutrient: "Hydration",
      },
      {
        name: "Lemon Water & Citrus Fruits",
        benefit: "Natural citrate supports mineral balance",
        keyNutrient: "Citrate",
      },
      {
        name: "Cucumber, Lauki (Bottle Gourd) & Watermelon",
        benefit: "Light, hydrating vegetables and fruits",
        keyNutrient: "High Water + Low Sodium",
      },
      {
        name: "Apples, Cabbage & Red Bell Pepper",
        benefit: "Low-sodium, kidney-friendly antioxidants",
        keyNutrient: "Vitamin C + Fiber",
      },
    ],
    dailyTip:
      "Avoid very salty packaged snacks and drink water steadily instead of sugary sodas.",
  },
  skin: {
    heading: "Foods for Healthy Skin & Repair",
    whyItNeedsIt:
      "Skin renews itself continuously using Vitamin C, Vitamin A, Zinc, healthy fats, and water.",
    keyNutrients: ["Vitamin C", "Zinc", "Vitamin E", "Vitamin A"],
    foodsToEat: [
      {
        name: "Amla, Lemon, Oranges & Guava",
        benefit: "Drives collagen building for firm, clear skin",
        keyNutrient: "Vitamin C",
      },
      {
        name: "Almonds, Sunflower Seeds & Peanuts",
        benefit: "Protects skin barrier and natural glow",
        keyNutrient: "Vitamin E + Zinc",
      },
      {
        name: "Carrots, Palak & Sweet Potato",
        benefit: "Supports smooth skin cell renewal",
        keyNutrient: "Beta-Carotene",
      },
      {
        name: "Curd & Hydration-Rich Fruits",
        benefit: "Calms gut-skin balance and keeps skin supple",
        keyNutrient: "Probiotics + Water",
      },
    ],
    dailyTip:
      "Pair fresh Vitamin C fruits with daily hydration and minimize excess refined sugar.",
  },
};

/**
 * Returns practical, everyday foods to eat for a clicked 3D body part
 * (muscle group, bone, or internal organ).
 */
export function getAnatomyDietGuide(
  organId: OrganId,
  regionLabel?: string | null
): AnatomyDietGuide {
  const base = BASE_ORGAN_DIETS[organId] ?? BASE_ORGAN_DIETS.muscles;
  const trimmed = regionLabel?.trim();
  if (!trimmed) return base;

  const cleanRegion = trimmed.replace(/^Bone:\s*/i, "").replace(/^Organ:\s*/i, "");

  if (organId === "bones") {
    return {
      ...base,
      heading: `Foods for ${cleanRegion} & Bone Strength`,
      whyItNeedsIt: `Your ${cleanRegion.toLowerCase()} and joints stay dense and resilient with daily calcium, Vitamin D, and quality protein.`,
    };
  }

  if (organId === "muscles") {
    return {
      ...base,
      heading: `Foods to Fuel ${cleanRegion}`,
      whyItNeedsIt: `Working ${cleanRegion.toLowerCase()} rely on complete protein for repair, potassium to stop cramps, and magnesium for recovery.`,
    };
  }

  return {
    ...base,
    heading: `Foods for ${cleanRegion}`,
  };
}
