import type { FoodAnalysisResult, UserProfile } from "@/types/nutrition";

export const DEMO_PROFILE: UserProfile = {
  full_name: "Aarav (Demo Athlete)",
  age: 26,
  height_cm: 175,
  weight_kg: 71,
  gender: "Prefer not to say",
  activity_level: "active",
  sports_category: "Running & Strength Training",
  fitness_goal: "muscle_gain",
  dietary_preferences: ["High-Protein", "Vegetarian", "Home-Style Indian"],
  food_allergies: ["Peanuts"],
  dietary_restrictions: ["Low Added Sugar"],
  additional_notes: "Training 5 days/week; prefers high-protein Indian meals for muscle recovery.",
  daily_calorie_target: 2450,
  daily_protein_target: 135,
  daily_carbs_target: 295,
  daily_fat_target: 75,
  daily_fiber_target: 34,
};

export const DEMO_FOOD_ANALYSIS: FoodAnalysisResult = {
  identifiedFoods: [
    {
      name: "Charred Paneer Tikka Cubes with Coriander",
      confidence: 84,
      confidenceLabel: "high",
      category: "High-Protein Dairy",
      visualCues: "Golden grill-charred cottage cheese cubes topped with fresh cilantro",
    },
    {
      name: "Yellow Toor Dal Tadka (Cumin & Curry Leaf)",
      confidence: 82,
      confidenceLabel: "high",
      category: "Legume & Plant Protein",
      visualCues: "Katori of yellow split lentils tempered with cumin seeds, curry leaves, and whole chili",
    },
    {
      name: "2 Whole-Wheat Phulka Rotis (Light Ghee)",
      confidence: 85,
      confidenceLabel: "high",
      category: "Whole Grain Flatbread",
      visualCues: "Two speckled whole-wheat flatbreads with toasted blisters and faint ghee sheen",
    },
    {
      name: "Cucumber-Mint Dahi Raita & Kachumber Salad",
      confidence: 80,
      confidenceLabel: "high",
      category: "Probiotic Dairy & Raw Vegetables",
      visualCues: "Grated cucumber curd garnished with mint and roasted jeera beside diced onion-tomato-cucumber salad",
    },
  ],
  primaryFood: "Paneer Tikka, Yellow Dal Tadka & Whole-Wheat Roti Thali",
  alternativeIdentifications: [
    "Tandoori Paneer Platter with Toor Dal & Chapati",
    "High-Protein Vegetarian North Indian Home Thali",
  ],
  estimatedServingSize: {
    description: "1 balanced Indian steel thali (~485 g total across all katoris)",
    gramsEstimate: 485,
    minGrams: 425,
    maxGrams: 550,
    isRoughEstimate: true,
  },
  macros: {
    calories: {
      value: 583,
      min: 510,
      max: 675,
      unit: "kcal",
      basis: "estimated",
    },
    proteinGrams: {
      value: 32,
      min: 27,
      max: 38,
      unit: "g",
      basis: "estimated",
    },
    carbohydratesGrams: {
      value: 62,
      min: 54,
      max: 72,
      unit: "g",
      basis: "estimated",
    },
    fatGrams: {
      value: 23,
      min: 18,
      max: 31,
      unit: "g",
      basis: "estimated",
    },
    fiberGrams: {
      value: 11,
      min: 9,
      max: 14,
      unit: "g",
      basis: "estimated",
    },
    sugarGrams: {
      value: 6,
      min: 4,
      max: 9,
      unit: "g",
      basis: "estimated",
    },
    saturatedFatGrams: {
      value: 9.8,
      min: 7.4,
      max: 13.0,
      unit: "g",
      basis: "estimated",
    },
    sodiumMg: {
      value: 690,
      min: 480,
      max: 960,
      unit: "mg",
      basis: "estimated",
    },
  },
  vitaminsAndMinerals: [
    {
      name: "Vitamin B12",
      amount: 1.4,
      unit: "mcg",
      percentDailyValueEstimate: 58,
      roleSummary: "Crucial for nerve function and RBC synthesis.",
      basis: "verified_reference",
    },
    {
      name: "Calcium",
      amount: 340,
      unit: "mg",
      percentDailyValueEstimate: 34,
      roleSummary: "Supports bone density and muscle contraction.",
      basis: "verified_reference",
    },
    {
      name: "Zinc",
      amount: 3.6,
      unit: "mg",
      percentDailyValueEstimate: 33,
      roleSummary: "Supports immune function and protein synthesis.",
      basis: "estimated",
    },
    {
      name: "Magnesium",
      amount: 112,
      unit: "mg",
      percentDailyValueEstimate: 28,
      roleSummary: "Aids muscle relaxation and enzymatic reactions.",
      basis: "estimated",
    },
    {
      name: "Iron",
      amount: 4.8,
      unit: "mg",
      percentDailyValueEstimate: 27,
      roleSummary: "Essential for oxygen transport and energy metabolism.",
      basis: "estimated",
    },
    {
      name: "Potassium",
      amount: 690,
      unit: "mg",
      percentDailyValueEstimate: 20,
      roleSummary: "Regulates fluid balance and cardiovascular health.",
      basis: "estimated",
    },
  ],
  potentialBenefits: [
    {
      title: "Complementary Dairy + Lentil Complete Protein (~32 g)",
      description:
        "Pairing slow-digesting paneer casein and raita dairy proteins with toor dal supplies all essential amino acids to support post-training muscle repair.",
      evidenceLevel: "established",
    },
    {
      title: "Steady Whole-Grain + Lentil Glycemic Release",
      description:
        "Combining ~11 g fiber from whole-wheat rotis, split lentils, and raw kachumber slows starch digestion and helps keep midday energy steady.",
      evidenceLevel: "established",
    },
    {
      title: "Live Fermented Curd Cultures & Iron Synergy",
      description:
        "Mint-cucumber raita introduces beneficial lactic acid bacteria, while fresh tomatoes and lemon on kachumber aid plant iron uptake from dal.",
      evidenceLevel: "context_dependent",
    },
  ],
  dietaryLimitations: [
    {
      category: "Milk / Dairy Allergen & Lactose Consideration",
      description:
        "Paneer tikka and dahi raita contain milk proteins; individuals with milk protein allergy should swap paneer for tofu and use dairy-free raita.",
      relevantProfiles: ["Milk Allergy", "Lactose Intolerance", "Vegan"],
    },
    {
      category: "Whole-Wheat Gluten & Tadka Fat Variability",
      description:
        "Rotis contain wheat gluten, and restaurant-style ghee or tadka oil inside dal cannot be seen cleanly from above.",
      relevantProfiles: ["Celiac / Gluten-Free", "Strict Saturated Fat Limit"],
    },
  ],
  excessiveConsumptionRisks: [
    {
      title: "Saturated Fat Creep From Extra Ghee & Full-Fat Paneer",
      description:
        "Extra butter brushing on rotis or generous ghee tadka can quickly raise saturated fat above 12–15 g per meal.",
      thresholdContext: "Relevant when eating multiple rich paneer-and-ghee meals daily.",
    },
    {
      title: "Elevated Sodium in Restaurant Marinades",
      description:
        "Chaat masala, tikka marinades, and salted raita can push meal sodium near ~900 mg depending on kitchen seasoning.",
      thresholdContext: "Monitor total daily salt if tracking blood pressure or water retention.",
    },
  ],
  suitableMealTimings: {
    bestTimings: ["Lunch", "Post-Workout Dinner"],
    contextNotes:
      "Well-balanced primary meal providing sustained carbohydrates (~62 g) and ~32 g protein for active recovery.",
    prePostWorkoutNote:
      "Wait ~2–2.5 hours before vigorous running due to ~23 g fat and 11 g fiber, or eat within 1–2 hours after training for glycogen and muscle recovery.",
  },
  storageRecommendations: {
    roomTemp: "Do not leave cooked dal, paneer, or dairy raita at room temperature longer than 2 hours (1 hour in hot Indian summers above 32°C).",
    refrigeration: "Store dal and paneer separately in clean airtight steel or glass containers at ≤4°C for 2–3 days; keep raw kachumber crisp separately.",
    freezing: "Cooked dal and paneer freeze well up to 1–2 months; yogurt raita and cucumber salad should not be frozen.",
    typicalShelfLifeRange: "2–3 days refrigerated; best texture within 24–36 hours.",
    packagingNotes: "Cool hot dal in shallow bowls before sealing and reheat leftover paneer and dal thoroughly before serving.",
  },
  foodSafety: {
    generalGuidance:
      "Ensure grilled paneer reaches steaming hot internal temperature and reheat leftover dal tadka to a full simmer. Keep cold raita chilled at ≤4°C until plating.",
    spoilageSigns: [
      "Frothy bubbles or tangy-sour fermented odor from dal tadka",
      "Slimy coating or sour smell on paneer cubes",
      "Watery separation with yeast/off smell in raita",
      "Wilted, soggy, off-smelling cut onion-tomato salad",
    ],
    cannotDetectFromPhoto: [
      "Exact grams of ghee brushed on rotis or oil in dal tadka",
      "Whether restaurant paneer uses added starch fillers or low-fat milk",
      "Holding temperature and time since cooking",
    ],
    followUpQuestions: [
      "Was the paneer cooked with minimal oil on a tawa/tandoor or butter-basted?",
      "Was 1/2 tsp ghee per roti used, or dry plain phulka?",
      "Was this home-cooked or ordered from a restaurant kitchen?",
    ],
  },
  personalizedInsights: {
    summary:
      "Strong match for a vegetarian muscle-gain Indian meal: delivers ~32 g complete protein and ~460 mg calcium in ~583 kcal (4/4/9 Atwater balance) without refined flour or heavy cream.",
    fitnessGoalAlignment:
      "Supplies ~24% of a 135 g daily protein target and ~62 g whole-grain/legume carbs to refuel strength sessions.",
    allergyAndRestrictionCheck:
      "Naturally peanut-free (confirm tikka marinade uses yogurt-spices rather than peanut/cashew paste) and fits Low Added Sugar goals.",
    sportsNutritionNote:
      "Pairing paneer casein with whole-wheat rotis supports steady overnight or afternoon amino-acid release.",
    deficiencyAwarenessNote:
      "Meaningful natural source of calcium, folate, and magnesium; values are educational estimates, not blood-level diagnostics.",
    mealTimingSuggestion:
      "Best as a midday lunch or post-workout evening dinner; pair with fresh lemon juice on kachumber for extra iron absorption.",
    disclaimer:
      "Educational nutritional estimate only — not medical advice or a diagnostic tool. Consult a registered dietitian or physician for clinical dietary decisions.",
  },
  bodyImpact: [
    {
      organId: "muscles",
      organLabel: "Skeletal Muscles",
      category: "support",
      headline: "Dairy Casein + Lentil Protein (~32 g)",
      explanation:
        "Paneer and toor dal complement each other in essential amino acids, supporting muscle protein synthesis after resistance and running sessions.",
      evidenceLevel: "established",
    },
    {
      organId: "bones",
      organLabel: "Bones & Skeletal Frame",
      category: "support",
      headline: "Calcium (~460 mg) & Phosphorus",
      explanation:
        "Cottage cheese paneer and curd raita deliver highly absorbable calcium and phosphorus supporting bone mineral density.",
      evidenceLevel: "established",
    },
    {
      organId: "intestines",
      organLabel: "Gut & Digestive Tract",
      category: "benefits",
      headline: "Dal Fiber (11 g) & Probiotic Raita",
      explanation:
        "Prebiotic galacto-oligosaccharides in lentils, wheat bran, and raw vegetables feed beneficial gut microbes alongside live dahi cultures.",
      evidenceLevel: "established",
    },
    {
      organId: "stomach",
      organLabel: "Stomach & Satiety",
      category: "benefits",
      headline: "Slow Gastric Emptying & Fullness",
      explanation:
        "Charred paneer protein, whole-wheat fiber, and salad volume work together to keep you satisfied for 4–5 hours.",
      evidenceLevel: "established",
    },
    {
      organId: "heart",
      organLabel: "Heart & Vascular System",
      category: "risks",
      headline: "Watch Ghee & Full-Fat Dairy Balance",
      explanation:
        "Lentil fiber supports lipid health, while keeping ghee and full-fat paneer portions moderate helps balance daily saturated fat (~10 g).",
      evidenceLevel: "context_dependent",
    },
    {
      organId: "liver",
      organLabel: "Liver & Metabolic Energy",
      category: "support",
      headline: "Spiced Polyphenols & Steady Glucose",
      explanation:
        "Turmeric, cumin, and curry leaves add culinary phytonutrients alongside balanced slow-digesting whole-wheat carbs.",
      evidenceLevel: "context_dependent",
    },
  ],
  foodPairings: [
    {
      pairingName: "Fresh Nimbu (Lemon) Squeeze Over Kachumber & Dal",
      reason: "Adds bright vitamin C that boosts plant iron absorption from yellow toor dal and whole wheat.",
      nutrientSynergy: "Vitamin C + Non-Heme Iron",
    },
    {
      pairingName: "1 Glass Roasted Jeera Chaas (Buttermilk) Later in Day",
      reason: "Adds hydration and probiotics with very few extra calories in warm weather.",
      nutrientSynergy: "Electrolytes + Probiotics",
    },
  ],
  smartAlternatives: [
    {
      name: "Low-Fat Paneer Tikka + Dry Phulkas (No Extra Ghee)",
      reason: "Cuts ~110 kcal and ~7 g saturated fat while preserving the full ~32 g protein.",
      calorieDeltaNote: "~110 kcal lower",
      proteinDeltaNote: "Same ~32 g protein",
      bestForGoal: "Fat Loss / Lean Cut",
      budgetTag: "Vegetarian",
    },
    {
      name: "Add Roasted Chana or Sprouted Moong + Curd Side",
      reason: "Pairs familiar Indian pantry staples to keep protein high without processed ingredients.",
      calorieDeltaNote: "~70 kcal lower",
      proteinDeltaNote: "~26 g protein",
      bestForGoal: "Low-Cost Pantry Staple",
      budgetTag: "Low-Cost Staple",
    },
  ],
  knowledgeCard: {
    title: "Why Dal, Roti & Paneer Are a Classic Nutritional Trio",
    fact: "Cereals like whole wheat are relatively lower in lysine, while legumes like toor dal complement them and paneer adds dense bioavailable calcium and branched-chain amino acids.",
    compoundHighlight: "Complementary Amino Acids + Bioavailable Calcium",
    sourceNote: "ICMR-NIN Indian Food Composition Tables & protein quality science",
  },
  scientificExplanation: {
    mechanismSummary:
      "Portions estimated visually from thali geometry (~120 g grilled paneer cubes, ~160 g cooked yellow dal tadka, ~90 g across 2 whole-wheat rotis, ~75 g cucumber raita, and ~40 g kachumber salad).",
    dataClassification: {
      estimatedFromPhoto: [
        "Paneer cube count, roti count (2), katori fill depth (~160 g dal), and ghee sheen",
        "Unmeasured salt in tikka marinade and oil volume in cumin tadka",
      ],
      generalNutritionEvidence: [
        "ICMR-NIN / USDA macronutrient and calcium profiles for paneer, toor dal, and whole wheat",
        "Vitamin C enhancement of non-heme iron uptake from legumes",
      ],
      aiPersonalizedSuggestions: [
        "Muscle-gain protein pacing check for an active Indian diet profile",
        "Peanut-free marinade verification note",
      ],
    },
    uncertaintiesAndLimitations: [
      "Tadka oil/ghee spoon count and hidden moisture thickness inside dal vary across homes and restaurants.",
      "Homemade cow-milk paneer vs. commercial buffalo-milk paneer differs meaningfully in fat density.",
      "Educational estimate only — not a laboratory nutrient assay.",
    ],
    overallConfidence: 82,
    confidenceRationale:
      "Calibrated ≤85% photo confidence: individual items are separated on an open thali, while cooking ghee and tadka oil create ~±12–15% calorie variance.",
  },
};

export const DEMO_VEG_PROFILE: UserProfile = {
  full_name: "Meera (Endurance Runner)",
  age: 24,
  height_cm: 165,
  weight_kg: 58,
  gender: "Prefer not to say",
  activity_level: "active",
  sports_category: "Badminton & Half-Marathon",
  fitness_goal: "maintenance",
  dietary_preferences: ["Vegetarian", "South Indian", "Fermented Foods"],
  food_allergies: ["Tree Nuts"],
  dietary_restrictions: ["No Meat / Fish"],
  additional_notes: "Trains in morning badminton drills; loves fermented South Indian staples.",
  daily_calorie_target: 2050,
  daily_protein_target: 90,
  daily_carbs_target: 270,
  daily_fat_target: 62,
  daily_fiber_target: 32,
};

export const DEMO_DOSA_ANALYSIS: FoodAnalysisResult = {
  identifiedFoods: [
    {
      name: "Crispy Fermented Masala Dosa with Potato Filling",
      confidence: 85,
      confidenceLabel: "high",
      category: "Fermented Rice-Lentil Crepe",
      visualCues: "Golden lacy fermented crepe folded around spiced yellow potato-onion masala",
    },
    {
      name: "Drumstick & Carrot Toor Dal Sambar",
      confidence: 83,
      confidenceLabel: "high",
      category: "Lentil & Vegetable Stew",
      visualCues: "Steaming amber lentil broth with drumstick pods, sliced carrots, and curry leaves",
    },
    {
      name: "Mustard-Tempered Coconut Chutney",
      confidence: 84,
      confidenceLabel: "high",
      category: "Healthy Fat Condiment",
      visualCues: "Creamy white coconut chutney topped with mustard seeds, chana dal, and curry leaves",
    },
    {
      name: "Spiced Tomato-Onion Red Chutney",
      confidence: 80,
      confidenceLabel: "high",
      category: "Vegetable Condiment",
      visualCues: "Rich rust-red roasted tomato chili chutney tempered lightly with oil",
    },
  ],
  primaryFood: "Crispy Masala Dosa with Drumstick Sambar & Chutneys",
  alternativeIdentifications: [
    "Ghee Roast Masala Dosa Combo",
    "Classic Udupi Masala Dosa Tiffin",
  ],
  estimatedServingSize: {
    description: "1 crisp restaurant-size masala dosa with potato masala, sambar bowl & 2 chutneys (~415 g)",
    gramsEstimate: 415,
    minGrams: 360,
    maxGrams: 480,
    isRoughEstimate: true,
  },
  macros: {
    calories: {
      value: 488,
      min: 420,
      max: 575,
      unit: "kcal",
      basis: "estimated",
    },
    proteinGrams: {
      value: 14,
      min: 11,
      max: 17,
      unit: "g",
      basis: "estimated",
    },
    carbohydratesGrams: {
      value: 72,
      min: 62,
      max: 84,
      unit: "g",
      basis: "estimated",
    },
    fatGrams: {
      value: 16,
      min: 12,
      max: 22,
      unit: "g",
      basis: "estimated",
    },
    fiberGrams: {
      value: 9,
      min: 7,
      max: 12,
      unit: "g",
      basis: "estimated",
    },
    sugarGrams: {
      value: 5,
      min: 3,
      max: 8,
      unit: "g",
      basis: "estimated",
    },
    saturatedFatGrams: {
      value: 6.2,
      min: 4.5,
      max: 8.8,
      unit: "g",
      basis: "estimated",
    },
    sodiumMg: {
      value: 720,
      min: 510,
      max: 980,
      unit: "mg",
      basis: "estimated",
    },
  },
  vitaminsAndMinerals: [
    {
      name: "Potassium",
      amount: 790,
      unit: "mg",
      percentDailyValueEstimate: 17,
      roleSummary: "Potatoes, drumstick pods, carrots, and lentils provide potassium for court hydration and muscle nerves.",
      basis: "verified_reference",
    },
    {
      name: "Vitamin C",
      amount: 34,
      unit: "mg",
      percentDailyValueEstimate: 38,
      roleSummary: "Drumstick pods and tomato chutney supply antioxidant Vitamin C supporting plant iron uptake.",
      basis: "estimated",
    },
    {
      name: "Folate (Vitamin B9)",
      amount: 96,
      unit: "mcg",
      percentDailyValueEstimate: 24,
      roleSummary: "Fermented urad dal batter and toor dal sambar contribute natural B vitamins.",
      basis: "estimated",
    },
    {
      name: "Manganese",
      amount: 1.3,
      unit: "mg",
      percentDailyValueEstimate: 57,
      roleSummary: "Rice-lentil batter and coconut provide manganese for carbohydrate energy enzymes.",
      basis: "estimated",
    },
    {
      name: "Iron",
      amount: 3.1,
      unit: "mg",
      percentDailyValueEstimate: 17,
      roleSummary: "Fermentation lowers phytates in urad-rice batter, improving iron and zinc bioavailability.",
      basis: "estimated",
    },
  ],
  potentialBenefits: [
    {
      title: "Natural Batter Fermentation Improves Digestibility",
      description:
        "Overnight fermentation of rice and urad dal breaks down complex starches and phytic acid, making minerals easier to absorb and gentler before activity.",
      evidenceLevel: "established",
    },
    {
      title: "High-Carbohydrate Endurance & Badminton Fuel (~72 g)",
      description:
        "Crisp dosa batter and potato filling replenish muscle glycogen effectively alongside ~9 g dietary fiber from sambar vegetables.",
      evidenceLevel: "established",
    },
    {
      title: "Vegetable-Rich Sambar Polyphenols & Potassium",
      description:
        "Drumstick pods, carrots, tamarind, and curry leaves add micronutrients and plant fiber without heavy cream sauces.",
      evidenceLevel: "context_dependent",
    },
  ],
  dietaryLimitations: [
    {
      category: "Modest Protein Ratio (~14 g Total)",
      description:
        "While balanced in carbohydrates, a single masala dosa is relatively low in total protein compared with a full muscle-gain target.",
      relevantProfiles: ["Muscle Gain", "High-Protein Vegetarian"],
    },
    {
      category: "Tree-Nut Cross-Check on Masala Cashews",
      description:
        "Some restaurant potato masala recipes add roasted cashews inside the filling; verify ingredients if tree-nut allergic.",
      relevantProfiles: ["Tree-Nut Allergy"],
    },
  ],
  excessiveConsumptionRisks: [
    {
      title: "Ghee-Roast Excess & Coconut Chutney Saturated Fat",
      description:
        "Crispy restaurant dosas cooked with heavy ghee/oil plus generous coconut chutney can lift total fat beyond ~22 g.",
      thresholdContext: "Relevant when ordering ghee-roast varieties frequently.",
    },
    {
      title: "High Glycemic Load Without Extra Sambar Protein",
      description:
        "Eating mostly dosa and potato with very little sambar can digest quickly and trigger mid-morning hunger sooner.",
      thresholdContext: "Pair generously with thick lentil sambar or a boiled egg / paneer side.",
    },
  ],
  suitableMealTimings: {
    bestTimings: ["Breakfast", "Pre-Training Lunch (2–3 hrs prior)", "Brunch"],
    contextNotes:
      "Ideal carbohydrate-forward South Indian tiffin meal when paired generously with vegetable sambar.",
    prePostWorkoutNote:
      "Great 2–3 hours before a badminton match or long run for accessible carbohydrates without feeling overly heavy.",
  },
  storageRecommendations: {
    roomTemp: "Eat freshly made crispy dosa right away; do not leave cooked potato masala, sambar, or coconut chutney above 2 hours at room temp (coconut chutney spoils especially fast in warm weather).",
    refrigeration: "Refrigerate leftover sambar and potato masala separately at ≤4°C for 2–3 days; keep fresh coconut chutney refrigerated and use within 24 hours.",
    freezing: "Sambar and dosa batter freeze cleanly up to 3–4 weeks; assembled crispy dosas and fresh coconut chutney should not be frozen.",
    typicalShelfLifeRange: "Coconut chutney 1 day refrigerated; sambar 2–3 days refrigerated.",
    packagingNotes: "Never keep warm fresh coconut chutney inside sealed tiffin boxes for long commutes without a cool pack.",
  },
  foodSafety: {
    generalGuidance:
      "Serve coconut chutney fresh and chilled, and heat lentil sambar thoroughly to steaming. Discard coconut chutney immediately if sourness or gas bubbles appear.",
    spoilageSigns: [
      "Sliminess, fizzing, or sour fermented odor in white coconut chutney",
      "Sour frothy surface bubbles on sambar",
      "Sticky potato masala inside leftover rolled dosa",
    ],
    cannotDetectFromPhoto: [
      "Amount of oil or ghee drizzled on the tawa while roasting",
      "Whether potato masala contains hidden roasted cashews",
      "Ambient holding duration of fresh coconut chutney",
    ],
    followUpQuestions: [
      "Was this roasted with minimal oil or extra ghee?",
      "Are there any roasted cashews mixed into the potato filling?",
      "Would you like to add a side of paneer, sprouted moong, or curd to raise protein?",
    ],
  },
  personalizedInsights: {
    summary:
      "Great carbohydrate-rich vegetarian fuel (~488 kcal via 4/4/9 Atwater balance, ~72 g carbs) for morning badminton or running; add extra sambar and a small protein side if targeting higher protein.",
    fitnessGoalAlignment:
      "Fits a 2,050 kcal maintenance plan well (~24% of daily calories), though supplies only ~15% of a 90 g daily protein target.",
    allergyAndRestrictionCheck:
      "100% meat- and fish-free; verify no cashews are tucked inside the restaurant potato filling for tree-nut safety.",
    sportsNutritionNote:
      "Ideal pre-session carbohydrate meal paired with sodium and potassium electrolytes in sambar.",
    deficiencyAwarenessNote:
      "Fermentation helps unlock iron and B vitamins naturally; educational estimate only.",
    mealTimingSuggestion:
      "Eat 2–3 hours before court sessions, or pair with thick curd / roasted chana afterward to double recovery protein.",
    disclaimer:
      "Educational nutritional estimate only — not medical advice or a diagnostic tool. Consult a registered dietitian or physician for clinical dietary decisions.",
  },
  bodyImpact: [
    {
      organId: "muscles",
      organLabel: "Skeletal Muscles",
      category: "support",
      headline: "Fast-Accessible Glycogen Fuel (~72 g Carbs)",
      explanation:
        "Fermented rice and potato carbohydrates top up muscle glycogen cleanly for court sports and endurance runs.",
      evidenceLevel: "established",
    },
    {
      organId: "intestines",
      organLabel: "Gut & Digestive Tract",
      category: "benefits",
      headline: "Fermented Batter & Sambar Vegetables",
      explanation:
        "Traditional rice-urad fermentation reduces anti-nutrients and supports comfortable digestion alongside 9 g lentil-vegetable fiber.",
      evidenceLevel: "established",
    },
    {
      organId: "brain",
      organLabel: "Brain & Focus",
      category: "support",
      headline: "Steady Glucose & Electrolytes",
      explanation:
        "Complex carbs paired with sambar protein and coconut fat help sustain steady mental alertness during morning play.",
      evidenceLevel: "context_dependent",
    },
    {
      organId: "heart",
      organLabel: "Heart & Vascular System",
      category: "risks",
      headline: "Coconut Fat & Tiffin Sodium Balance",
      explanation:
        "Sambar lentils support cardiovascular fiber intake, while moderation with ghee-roast oil and salted chutneys keeps daily sodium in check.",
      evidenceLevel: "context_dependent",
    },
    {
      organId: "stomach",
      organLabel: "Stomach & Digestion",
      category: "benefits",
      headline: "Gentle Pre-Exercise Digestibility",
      explanation:
        "Fermented batter is typically lighter on the stomach than unfermented fried snacks before athletic activity.",
      evidenceLevel: "context_dependent",
    },
  ],
  foodPairings: [
    {
      pairingName: "1 Small Bowl Roasted Chana or Thick Curd (Dahi)",
      reason: "Adds +10 g clean protein to balance the carbohydrate-rich dosa and improve satiety.",
      nutrientSynergy: "Complete Protein + Glycogen Recovery",
    },
    {
      pairingName: "Extra Half-Bowl Drumstick Sambar",
      reason: "Doubles vegetable fiber and lentil protein with minimal added fat.",
      nutrientSynergy: "Plant Protein + Electrolytes",
    },
  ],
  smartAlternatives: [
    {
      name: "Pesarattu (Green Moong Dosa) with Ginger Chutney",
      reason: "Boosts plant protein to ~20 g while keeping the crisp South Indian crepe format.",
      calorieDeltaNote: "~60 kcal lower",
      proteinDeltaNote: "+6 g plant protein",
      bestForGoal: "Higher-Protein Vegetarian",
      budgetTag: "Vegetarian",
    },
    {
      name: "2 Steamed Idlis with Extra Sambar (No Oil Roast)",
      reason: "Cuts cooking oil calories sharply while keeping probiotic fermented batter benefits.",
      calorieDeltaNote: "~140 kcal lower",
      proteinDeltaNote: "Similar (~12 g)",
      bestForGoal: "Low-Fat Staple",
      budgetTag: "Low-Cost Staple",
    },
  ],
  knowledgeCard: {
    title: "Why Dosa Fermentation Unlocks Minerals",
    fact: "Overnight lactic acid fermentation of rice and urad dal lowers phytic acid, freeing bound iron, zinc, and B vitamins while pre-digesting starches for smoother absorption.",
    compoundHighlight: "Lactic Fermentation & Reduced Phytic Acid",
    sourceNote: "Indian fermented food microbiology & ICMR-NIN references",
  },
  scientificExplanation: {
    mechanismSummary:
      "Estimated from visual plate geometry (~160 g fermented dosa shell, ~95 g spiced potato masala inside, ~110 g drumstick-carrot sambar, ~50 g combined coconut and tomato chutneys).",
    dataClassification: {
      estimatedFromPhoto: [
        "Dosa diameter & crisp browning indicating moderate oil roast",
        "Hidden quantity of potato masala folded inside the dosa roll",
      ],
      generalNutritionEvidence: [
        "Fermented rice-urad batter digestibility and phytate reduction principles",
        "ICMR-NIN macro and potassium data for potatoes, drumsticks, coconut, and toor dal",
      ],
      aiPersonalizedSuggestions: [
        "Tree-nut safety alert for restaurant potato fillings",
        "Protein pairing tip for endurance & badminton athletes",
      ],
    },
    uncertaintiesAndLimitations: [
      "Potato filling weight inside a folded dosa cannot be weighed from an external view.",
      "Tawa oil/ghee amount creates roughly ±15–20% calorie variance.",
      "Educational estimate only — not a laboratory assay.",
    ],
    overallConfidence: 83,
    confidenceRationale:
      "Calibrated ≤85% photo confidence: dosa, sambar, and chutneys are clearly visible, with internal potato masala volume and tawa oil being the main unknowns.",
  },
};

export const DEMO_WEIGHT_LOSS_PROFILE: UserProfile = {
  full_name: "Rohan (10K Runner)",
  age: 31,
  height_cm: 173,
  weight_kg: 69,
  gender: "Prefer not to say",
  activity_level: "moderate",
  sports_category: "10K Running",
  fitness_goal: "weight_loss",
  dietary_preferences: ["High-Protein", "High-Fiber", "Vegetarian"],
  food_allergies: ["Peanuts"],
  dietary_restrictions: ["Low Added Sugar"],
  additional_notes: "Focused on high-satiety Indian breakfasts to support lean fat loss.",
  daily_calorie_target: 1850,
  daily_protein_target: 75,
  daily_carbs_target: 215,
  daily_fat_target: 58,
  daily_fiber_target: 32,
};

export const DEMO_CHILLA_ANALYSIS: FoodAnalysisResult = {
  identifiedFoods: [
    {
      name: "2 Sprouted Green Moong Dal Chillas",
      confidence: 85,
      confidenceLabel: "high",
      category: "High-Protein Lentil Crepe",
      visualCues: "Two crisp golden-olive savory lentil crepes folded with porous griddle texture",
    },
    {
      name: "Fresh Tomato, Red Onion & Coriander Stuffing",
      confidence: 84,
      confidenceLabel: "high",
      category: "Low-Calorie Antioxidant Produce",
      visualCues: "Finely diced bright red tomatoes, purple onions, and fresh green cilantro inside fold",
    },
    {
      name: "Thick Spiced Dahi (Plain Curd with Roasted Jeera)",
      confidence: 83,
      confidenceLabel: "high",
      category: "Cultured Probiotic Dairy",
      visualCues: "Ceramic katori of creamy white yogurt dusted with toasted cumin powder",
    },
    {
      name: "Fresh Pudina-Coriander Green Chutney",
      confidence: 82,
      confidenceLabel: "high",
      category: "Herb & Micronutrient Condiment",
      visualCues: "Vibrant emerald-green blended mint and coriander condiment",
    },
  ],
  primaryFood: "Sprouted Moong Dal Chilla with Jeera Dahi & Pudina Chutney",
  alternativeIdentifications: [
    "Stuffed Besan-Moong Protein Chilla Platter",
    "High-Protein Green Gram Pesarattu & Curd Breakfast",
  ],
  estimatedServingSize: {
    description: "2 medium stuffed moong chillas + 100 g dahi katori + 30 g mint chutney (~345 g total)",
    gramsEstimate: 345,
    minGrams: 300,
    maxGrams: 400,
    isRoughEstimate: true,
  },
  macros: {
    calories: {
      value: 383,
      min: 335,
      max: 445,
      unit: "kcal",
      basis: "estimated",
    },
    proteinGrams: {
      value: 23,
      min: 19,
      max: 27,
      unit: "g",
      basis: "estimated",
    },
    carbohydratesGrams: {
      value: 48,
      min: 41,
      max: 56,
      unit: "g",
      basis: "estimated",
    },
    fatGrams: {
      value: 11,
      min: 8,
      max: 15,
      unit: "g",
      basis: "estimated",
    },
    fiberGrams: {
      value: 10,
      min: 8,
      max: 13,
      unit: "g",
      basis: "estimated",
    },
    sugarGrams: {
      value: 7,
      min: 5,
      max: 10,
      unit: "g",
      basis: "estimated",
    },
    saturatedFatGrams: {
      value: 3.4,
      min: 2.2,
      max: 5.0,
      unit: "g",
      basis: "estimated",
    },
    sodiumMg: {
      value: 460,
      min: 310,
      max: 650,
      unit: "mg",
      basis: "estimated",
    },
  },
  vitaminsAndMinerals: [
    {
      name: "Folate (Vitamin B9)",
      amount: 185,
      unit: "mcg",
      percentDailyValueEstimate: 46,
      roleSummary: "Sprouted moong dal is richly concentrated in natural folate for cellular repair and red blood cells.",
      basis: "verified_reference",
    },
    {
      name: "Vitamin C",
      amount: 28,
      unit: "mg",
      percentDailyValueEstimate: 31,
      roleSummary: "Raw tomatoes, mint, and coriander boost antioxidant intake and improve plant iron absorption.",
      basis: "estimated",
    },
    {
      name: "Calcium",
      amount: 195,
      unit: "mg",
      percentDailyValueEstimate: 15,
      roleSummary: "Plain dahi curd delivers bioavailable calcium for bone health and muscle contractions.",
      basis: "estimated",
    },
    {
      name: "Magnesium",
      amount: 112,
      unit: "mg",
      percentDailyValueEstimate: 27,
      roleSummary: "Moong legumes supply magnesium essential for ATP energy metabolism.",
      basis: "estimated",
    },
    {
      name: "Potassium",
      amount: 680,
      unit: "mg",
      percentDailyValueEstimate: 14,
      roleSummary: "Green gram, tomatoes, onions, and yogurt support fluid balance after morning runs.",
      basis: "estimated",
    },
  ],
  potentialBenefits: [
    {
      title: "High Protein-to-Calorie Satiety (~23 g Protein in ~383 kcal)",
      description:
        "Combining legume protein from green moong with dairy protein in dahi and 10 g fiber creates strong morning fullness during calorie deficit.",
      evidenceLevel: "established",
    },
    {
      title: "Low-Glycemic Sprouted Legume Energy",
      description:
        "Sprouting and grinding whole green moong preserves soluble fiber and resistant starch, moderating post-breakfast blood sugar rises.",
      evidenceLevel: "established",
    },
    {
      title: "Probiotic Curd & Antioxidant Herb Dressing",
      description:
        "Roasted-jeera dahi contributes live gut cultures while fresh mint-coriander chutney replaces calorie-heavy mayonnaise or butter spreads.",
      evidenceLevel: "context_dependent",
    },
  ],
  dietaryLimitations: [
    {
      category: "Dairy Protein in Dahi Side",
      description:
        "Dahi contains milk protein/lactose; swap for unsweetened soy curd or extra mint chutney if avoiding dairy.",
      relevantProfiles: ["Milk Allergy", "Vegan", "Severe Lactose Intolerance"],
    },
    {
      category: "Hidden Griddle Oil or Paneer Crumble Inside Fold",
      description:
        "Restaurant or cafe chillas sometimes hide grated paneer, cheese, or extra oil inside the fold, changing total calories.",
      relevantProfiles: ["Strict Calorie Deficit"],
    },
  ],
  excessiveConsumptionRisks: [
    {
      title: "Unmeasured Ghee or Oil While Pan-Roasting",
      description:
        "Adding 1–2 tbsp ghee across two chillas can quietly add 120–200 kcal compared with non-stick brushing.",
      thresholdContext: "Important when tracking an 1,800 kcal weight-loss budget.",
    },
    {
      title: "High Raw Legume Fiber Before Fast Tempo Runs",
      description:
        "10 g legume + vegetable fiber digests steadily and may feel heavy if eaten immediately before speedwork.",
      thresholdContext: "Leave ~90 minutes before intense running.",
    },
  ],
  suitableMealTimings: {
    bestTimings: ["Breakfast", "Post-Run Recovery", "Light High-Protein Dinner"],
    contextNotes:
      "Standout fat-loss breakfast offering ~23 g protein, 10 g fiber, and fermented curd in under ~400 kcal.",
    prePostWorkoutNote:
      "Eat within 45–60 minutes after a morning 10K run, or at least 90 minutes before vigorous running.",
  },
  storageRecommendations: {
    roomTemp: "Do not leave cooked moong chillas, fresh tomato stuffing, or curd/mint chutney unrefrigerated over 2 hours.",
    refrigeration: "Refrigerate unused chilla batter cleanly at ≤4°C for 1–2 days and cooked plain chillas for 2 days; keep tomato-onion stuffing and dahi separate.",
    freezing: "Plain cooked chillas can be frozen interleaved with parchment up to 1 month; fresh dahi, chutney, and chopped tomatoes do not freeze well.",
    typicalShelfLifeRange: "Batter & mint chutney 1–2 days refrigerated; dahi 3–5 days refrigerated.",
    packagingNotes: "Use clean dry spoons for dahi and pudina chutney jars to avoid early souring.",
  },
  foodSafety: {
    generalGuidance:
      "Cook chilla batter completely on both sides until crisp and steaming, wash fresh coriander, mint, and tomatoes under clean running water, and keep dahi refrigerated at ≤4°C.",
    spoilageSigns: [
      "Foul or fermented alcoholic odor from leftover soaked moong batter",
      "Darkening brown separation or sour fizzing in mint chutney",
      "Watery separation with yeast smell in dahi",
    ],
    cannotDetectFromPhoto: [
      "Whether batter is 100% moong dal or mixed with besan/rice flour",
      "Oil or ghee brushed onto the pan per chilla",
      "Whether grated paneer or low-fat dahi was used inside",
    ],
    followUpQuestions: [
      "Was batter pure green moong dal or mixed with besan/rice flour?",
      "Was non-stick spray or 1 tsp ghee/oil used per chilla?",
      "Is the dahi full-cream homemade curd or low-fat?",
    ],
  },
  personalizedInsights: {
    summary:
      "Excellent fat-loss Indian breakfast for a 10K runner: ~23 g protein and 10 g fiber in ~383 kcal (4/4/9 Atwater balance) with zero refined flour or added sugar.",
    fitnessGoalAlignment:
      "Uses ~21% of an 1,850 kcal target while delivering ~31% of a calibrated 75 g Indian protein goal.",
    allergyAndRestrictionCheck:
      "Naturally peanut-free, gluten-free (if pure moong batter), and adheres cleanly to Low Added Sugar goals.",
    sportsNutritionNote:
      "Pair with one boiled egg or 40 g grated paneer inside the fold on heavy long-run days to push protein above 30 g.",
    deficiencyAwarenessNote:
      "Rich in folate, magnesium, and Vitamin C from fresh herbs and tomatoes; educational estimate only.",
    mealTimingSuggestion:
      "Ideal post-run breakfast or light evening protein dinner.",
    disclaimer:
      "Educational nutritional estimate only — not medical advice or a diagnostic tool. Consult a registered dietitian or physician for clinical dietary decisions.",
  },
  bodyImpact: [
    {
      organId: "muscles",
      organLabel: "Skeletal Muscles",
      category: "support",
      headline: "Plant + Dairy Recovery Protein (~23 g)",
      explanation:
        "Green moong dal and cultured dahi amino acids help preserve lean muscle mass while eating in a calorie deficit.",
      evidenceLevel: "established",
    },
    {
      organId: "stomach",
      organLabel: "Stomach & Satiety",
      category: "benefits",
      headline: "High-Volume, Low-Calorie Fullness",
      explanation:
        "Legume protein, 10 g fiber, and raw vegetable stuffing stretch satiety for ~383 kcal.",
      evidenceLevel: "established",
    },
    {
      organId: "intestines",
      organLabel: "Gut & Digestive Tract",
      category: "benefits",
      headline: "Prebiotic Moong Fiber & Live Curd",
      explanation:
        "Sprouting eases legume digestion while roasted cumin (jeera) and dahi probiotics support comfortable gut transit.",
      evidenceLevel: "established",
    },
    {
      organId: "heart",
      organLabel: "Heart & Vascular System",
      category: "benefits",
      headline: "Low Saturated Fat & Plant Potassium",
      explanation:
        "Replacing fried parathas with moong chilla and fresh herb chutney keeps saturated fat low (~3.4 g) and potassium high.",
      evidenceLevel: "established",
    },
    {
      organId: "bones",
      organLabel: "Bones & Skeletal Frame",
      category: "support",
      headline: "Calcium & Magnesium Support",
      explanation:
        "Curd calcium paired with moong magnesium supports skeletal turnover in distance runners.",
      evidenceLevel: "context_dependent",
    },
  ],
  foodPairings: [
    {
      pairingName: "40 g Grated Low-Fat Paneer Stuffing Inside Chilla",
      reason: "Raises total meal protein to ~31 g for only ~95 kcal on harder training mornings.",
      nutrientSynergy: "Dairy Casein + Moong Protein",
    },
    {
      pairingName: "Unsweetened Black Coffee or Masala Green Tea",
      reason: "Zero-sugar morning hydration paired cleanly with savory herbs.",
      nutrientSynergy: "Polyphenols + Hydration",
    },
  ],
  smartAlternatives: [
    {
      name: "Paneer-Stuffed Besan Chilla (With Minimal Oil)",
      reason: "Slightly earthier chickpea taste with comparable high satiety and protein.",
      calorieDeltaNote: "+45 kcal",
      proteinDeltaNote: "~27 g protein",
      bestForGoal: "Extra Morning Protein",
      budgetTag: "Vegetarian",
    },
    {
      name: "Vegetable Masala Dalia / Oats with Curd",
      reason: "Pantry staple high-fiber breakfast option using broken wheat dalia or oats.",
      calorieDeltaNote: "Similar (~370 kcal)",
      proteinDeltaNote: "~14 g protein",
      bestForGoal: "Hostel & Budget Staple",
      budgetTag: "Hostel / No-Cook",
    },
  ],
  knowledgeCard: {
    title: "Why Sprouted Moong Chilla Beats Refined Toast for Satiety",
    fact: "Grinding whole green moong with fresh vegetables delivers over twice the protein and triple the fiber per 400 calories compared with white bread toast, keeping mid-morning hunger hormones quieter.",
    compoundHighlight: "Green Gram Globulin Protein + Resistant Starch",
    sourceNote: "ICMR-NIN Indian Food Composition & legume satiety research",
  },
  scientificExplanation: {
    mechanismSummary:
      "Portions estimated from plate layout (~180 g across 2 crisp moong crepes, ~35 g diced tomato-onion-cilantro filling, ~100 g plain dahi with jeera, ~30 g green pudina chutney).",
    dataClassification: {
      estimatedFromPhoto: [
        "Two medium crepe folded diameter (~180 g cooked batter) and golden sear level",
        "Visible vegetable stuffing and katori curd portion (~100 g)",
      ],
      generalNutritionEvidence: [
        "Whole green moong dal protein, folate, and dietary fiber references",
        "Probiotic curd and low-energy-density condiment effects on satiety",
      ],
      aiPersonalizedSuggestions: [
        "Weight-loss protein-per-calorie check for an 1,800 kcal runner profile",
        "Pre-run vs. post-run fiber timing suggestion",
      ],
    },
    uncertaintiesAndLimitations: [
      "Cooking oil/ghee brushed onto the skillet and dahi fat percentage (toned vs. full-cream milk) shift calories slightly.",
      "Cannot verify visually whether besan or rice flour was blended with moong dal.",
      "Educational estimate only — not a lab nutrient measurement.",
    ],
    overallConfidence: 84,
    confidenceRationale:
      "Calibrated ≤85% photo confidence: both chillas, stuffing, curd, and chutney are visible, leaving griddle oil/ghee brushing and curd fat% as minor unknowns.",
  },
};

export const DEMO_THALI_ANALYSIS = DEMO_FOOD_ANALYSIS;
export const DEMO_OATS_ANALYSIS = DEMO_CHILLA_ANALYSIS;

export interface DemoSampleMeal {
  id: string;
  badge: string;
  mealType: "lunch" | "dinner" | "breakfast";
  imageUrl: string;
  tagline: string;
  profileLabel: string;
  profile: UserProfile;
  analysis: FoodAnalysisResult;
}

export const DEMO_SAMPLE_MEALS: DemoSampleMeal[] = [
  {
    id: "demo-paneer-thali",
    badge: "Muscle Gain • Balanced Thali",
    mealType: "lunch",
    imageUrl: "/demo/paneer-thali.jpg",
    tagline: "Grilled paneer tikka, yellow dal tadka, 2 whole-wheat rotis, raita & kachumber",
    profileLabel: "Muscle Gain Athlete (2,450 kcal)",
    profile: DEMO_PROFILE,
    analysis: DEMO_FOOD_ANALYSIS,
  },
  {
    id: "demo-masala-dosa",
    badge: "South Indian • Endurance Fuel",
    mealType: "breakfast",
    imageUrl: "/demo/masala-dosa.jpg",
    tagline: "Crisp fermented masala dosa with drumstick sambar, coconut & tomato chutneys",
    profileLabel: "Vegetarian Endurance (2,050 kcal)",
    profile: DEMO_VEG_PROFILE,
    analysis: DEMO_DOSA_ANALYSIS,
  },
  {
    id: "demo-moong-chilla",
    badge: "Weight Loss • High Satiety",
    mealType: "breakfast",
    imageUrl: "/demo/moong-chilla.jpg",
    tagline: "2 sprouted moong dal chillas stuffed with tomato-onion-coriander, jeera dahi & mint chutney",
    profileLabel: "10K Runner Deficit (1,800 kcal)",
    profile: DEMO_WEIGHT_LOSS_PROFILE,
    analysis: DEMO_CHILLA_ANALYSIS,
  },
];
