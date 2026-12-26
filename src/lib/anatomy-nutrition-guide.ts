import type { OrganId } from "@/types/nutrition";

export interface RecommendedFoodItem {
  name: string;
  benefit: string;
  keyNutrient: string;
}

export interface AnatomyDietGuide {
  heading: string;
  normalFunction: string;
  foodEducation: string;
  whyItNeedsIt: string;
  keyNutrients: string[];
  foodsToEat: RecommendedFoodItem[];
  dailyTip: string;
  hindiSummary: string;
}

export interface NutrientFoodGuideItem {
  id: string;
  symbol: string;
  label: string;
  bodyFunctions: string[];
  indianFoods: string[];
  absorptionNote: string;
  hindiSummary: string;
  targetOrgans: OrganId[];
}

const BASE_ORGAN_DIETS: Record<OrganId, AnatomyDietGuide> = {
  muscles: {
    heading: "Foods to Keep Muscles Strong",
    normalFunction:
      "Skeletal muscles contract to move your body, support posture, and store glycogen for physical activity.",
    foodEducation:
      "Dietary protein supplies amino acids used in daily muscle protein turnover, while magnesium and potassium support normal contraction and relaxation.",
    whyItNeedsIt:
      "Muscles repair tiny daily wear and build strength using protein, magnesium, and potassium.",
    keyNutrients: ["Protein", "Magnesium", "Potassium", "Vitamin B12"],
    hindiSummary:
      "मांसपेशियां हर दिन मरम्मत और ऊर्जा के लिए प्रोटीन, पोटैशियम और मैग्नीशियम का उपयोग करती हैं।",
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
    normalFunction:
      "Your skeleton protects internal organs, anchors muscles, and acts as a living mineral bank.",
    foodEducation:
      "Calcium, Vitamin D, and dietary protein work together to support bone mineral density over time.",
    whyItNeedsIt:
      "Bones are living tissue that stay strong with calcium, vitamin D, phosphorus, and protein.",
    keyNutrients: ["Calcium", "Vitamin D", "Phosphorus", "Vitamin K"],
    hindiSummary:
      "हड्डियां कैल्शियम, विटामिन डी और प्रोटीन के साथ लगातार मजबूत बनी रहती हैं।",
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
    normalFunction:
      "Your heart pumps oxygenated blood and dissolved nutrients to every tissue around the clock.",
    foodEducation:
      "Everyday soluble fiber, unsaturated fats, and moderate sodium help support healthy blood lipid and pressure balance over long-term habits (a single meal does not damage the heart).",
    whyItNeedsIt:
      "Your heart and blood vessels thrive on soluble fiber, potassium, and healthy unsaturated fats.",
    keyNutrients: ["Omega-3", "Potassium", "Soluble Fiber", "Iron"],
    hindiSummary:
      "दिल पूरे शरीर में रक्त और पोषक तत्व पहुंचाता है; कम नमक व फाइबर युक्त भोजन लंबे समय में मददगार होता है।",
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
    normalFunction:
      "The brain coordinates thoughts, balance, memory, and nerve signaling across the body.",
    foodEducation:
      "Steady complex carbohydrates fuel focus, while Vitamin B12, iron, and omega-3 fats support normal nerve transmission.",
    whyItNeedsIt:
      "Nerve signals and memory depend on Vitamin B12, omega fats, choline, and steady glucose.",
    keyNutrients: ["Vitamin B12", "Omega-3", "Choline", "Folate"],
    hindiSummary:
      "दिमाग और नसों के सही कामकाज के लिए विटामिन B12, आयरन और ओमेगा-3 आवश्यक होते हैं।",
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
    normalFunction:
      "The liver receives absorbed nutrients from the gut, manages glycogen storage, and makes bile to help digest dietary fats.",
    foodEducation:
      "Balanced fiber, moderate added sugars, and antioxidant-rich vegetables fit gently with everyday liver metabolism.",
    whyItNeedsIt:
      "The liver processes nutrients and filters waste using antioxidants, choline, and clean protein.",
    keyNutrients: ["Antioxidants", "Choline", "B Vitamins", "Fiber"],
    hindiSummary:
      "लिवर आंतों से आए पोषक तत्वों को प्रोसेस करता है और वसा पचाने के लिए पित्त (bile) बनाता है।",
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
    normalFunction:
      "The stomach mixes chewed food with digestive acid and pepsin to start breaking down proteins and starches smoothly.",
    foodEducation:
      "Warm, lightly spiced whole foods, curd, and slower chewing make stomach emptying comfortable.",
    whyItNeedsIt:
      "Gentle fiber, fermented foods, and soothing spices keep stomach acid and digestion calm.",
    keyNutrients: ["Prebiotic Fiber", "Probiotics", "Gingerols", "Water"],
    hindiSummary:
      "पेट भोजन को छोटे कणों में तोड़कर प्रोटीन और पोषक तत्वों के पाचन की शुरुआत करता है।",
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
    normalFunction:
      "The small intestine absorbs amino acids, sugars, vitamins, and minerals into the bloodstream, while the colon ferments fiber via helpful microbes.",
    foodEducation:
      "Diverse plant fibers from dal, sabzi, fruits, and probiotics from dahi/chaas nourish gut microbes.",
    whyItNeedsIt:
      "Beneficial gut bacteria feed on diverse plant fibers and fermented foods to boost immunity.",
    keyNutrients: ["Dietary Fiber", "Probiotics", "Polyphenols", "Zinc"],
    hindiSummary:
      "छोटी आंत भोजन से विटामिन, खनिज और प्रोटीन सोखती है और फाइबर अच्छे बैक्टीरिया को पोषण देता है।",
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
    normalFunction:
      "Kidneys filter blood continuously, keeping water, sodium, and potassium balanced in a healthy range.",
    foodEducation:
      "Steady plain water and keeping very salty or ultra-processed snacks moderate makes fluid regulation effortless.",
    whyItNeedsIt:
      "Kidneys filter fluid and minerals cleanly when salt is moderate and water intake is steady.",
    keyNutrients: ["Water", "Potassium", "Citrate", "Antioxidants"],
    hindiSummary:
      "गुर्दे शरीर में पानी, सोडियम और खनिजों का संतुलन बनाए रखते हैं; पर्याप्त पानी इसमें मदद करता है।",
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
    normalFunction:
      "Skin forms a protective barrier that renews cells using structural protein (collagen) and micronutrients.",
    foodEducation:
      "Vitamin C foods like amla and lemon assist collagen formation alongside zinc and hydration.",
    whyItNeedsIt:
      "Skin renews itself continuously using Vitamin C, Vitamin A, Zinc, healthy fats, and water.",
    keyNutrients: ["Vitamin C", "Zinc", "Vitamin E", "Vitamin A"],
    hindiSummary:
      "त्वचा को कोलेजन निर्माण और मरम्मत के लिए विटामिन C, जिंक और पानी की जरूरत होती है।",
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

export const NUTRIENT_FOOD_GUIDE: Record<string, NutrientFoodGuideItem> = {
  protein: {
    id: "protein",
    symbol: "Pr",
    label: "Protein",
    bodyFunctions: [
      "Supplies amino acids for muscle maintenance & recovery",
      "Builds digestive enzymes & immune antibodies",
      "Improves meal fullness and steady post-meal energy",
    ],
    indianFoods: ["Paneer & Curd", "Moong / Toor Dal", "Soya Chunks", "Roasted Chana", "Eggs / Chicken"],
    absorptionNote: "Combining dal (legumes) with roti or rice improves the complete amino acid profile.",
    hindiSummary: "प्रोटीन मांसपेशियों की मरम्मत, इम्युनिटी और देर तक पेट भरा रखने में मदद करता है।",
    targetOrgans: ["muscles", "bones", "stomach"],
  },
  calcium: {
    id: "calcium",
    symbol: "Ca",
    label: "Calcium",
    bodyFunctions: [
      "Supports bone and tooth mineral structure",
      "Enables normal muscle contraction and nerve signaling",
    ],
    indianFoods: ["Dahi / Milk / Paneer", "Ragi (Nachni)", "Sesame Seeds (Til)", "Amaranth / Greens"],
    absorptionNote: "Morning sunlight (Vitamin D) helps the small intestine absorb dietary calcium efficiently.",
    hindiSummary: "कैल्शियम हड्डियों, दांतों और मांसपेशियों के संकुचन को मजबूत रखता है।",
    targetOrgans: ["bones", "muscles"],
  },
  iron: {
    id: "iron",
    symbol: "Fe",
    label: "Iron",
    bodyFunctions: [
      "Part of hemoglobin carrying oxygen from lungs to muscles & brain",
      "Supports cellular energy production and focus",
    ],
    indianFoods: ["Rajma & Chole", "Palak & Methi", "Poha (Flattened Rice)", "Bajra & Soya Chunks"],
    absorptionNote: "Squeeze fresh lemon or eat amla/tomato alongside plant iron to boost intestinal absorption.",
    hindiSummary: "आयरन हीमोग्लोबिन बनाकर शरीर व दिमाग तक ऑक्सीजन पहुंचाने में मुख्य भूमिका निभाता है।",
    targetOrgans: ["heart", "brain", "muscles"],
  },
  b12: {
    id: "b12",
    symbol: "B12",
    label: "Vitamin B12",
    bodyFunctions: [
      "Maintains healthy nerve myelin sheath and focus",
      "Works with folate for red blood cell formation",
    ],
    indianFoods: ["Milk & Dahi", "Paneer", "Eggs", "Fortified Cereals / Milk"],
    absorptionNote: "Vegans rely on fortified foods; lacto-vegetarians get modest B12 from daily milk & dahi.",
    hindiSummary: "विटामिन B12 नसों के स्वास्थ्य, एकाग्रता और लाल रक्त कणिकाओं के लिए जरूरी है।",
    targetOrgans: ["brain", "heart"],
  },
  magnesium: {
    id: "magnesium",
    symbol: "Mg",
    label: "Magnesium",
    bodyFunctions: [
      "Supports normal muscle relaxation after activity",
      "Cofactor in 300+ cellular energy & heart rhythm reactions",
    ],
    indianFoods: ["Whole-Wheat Atta", "Moong Dal & Peanuts", "Pumpkin Seeds", "Spinach"],
    absorptionNote: "Unrefined grains (whole wheat, millets, dals) keep far more magnesium than maida.",
    hindiSummary: "मैग्नीशियम मांसपेशियों को आराम देने और कोशिकाओं की ऊर्जा बनाने में सहायक है।",
    targetOrgans: ["muscles", "heart", "bones"],
  },
  zinc: {
    id: "zinc",
    symbol: "Zn",
    label: "Zinc",
    bodyFunctions: [
      "Supports normal immune cell response and skin repair",
      "Aids protein synthesis and sense of taste",
    ],
    indianFoods: ["Chole & Rajma", "Paneer & Curd", "Til & Pumpkin Seeds", "Whole Wheat"],
    absorptionNote: "Soaking and sprouting dals or chickpeas reduces phytates so zinc absorbs better.",
    hindiSummary: "जिंक इम्युनिटी, त्वचा की मरम्मत और पाचन एंजाइम के लिए आवश्यक है।",
    targetOrgans: ["intestines", "skin", "muscles"],
  },
  potassium: {
    id: "potassium",
    symbol: "K",
    label: "Potassium",
    bodyFunctions: [
      "Helps kidneys balance body sodium and fluid volume",
      "Supports nerve impulses and normal heartbeat",
    ],
    indianFoods: ["Bananas & Coconut Water", "Dal & Rajma", "Tomatoes & Potatoes", "Buttermilk"],
    absorptionNote: "Potassium-rich fresh produce helps counter mildly salty restaurant or street meals.",
    hindiSummary: "पोटैशियम शरीर में सोडियम के संतुलन, हृदय गति और तरल नियंत्रण में मदद करता है।",
    targetOrgans: ["kidneys", "heart", "muscles"],
  },
};

export function getNutrientFoodGuide(nutrientId: string | null | undefined): NutrientFoodGuideItem {
  const key = (nutrientId ?? "protein").toLowerCase();
  if (key.includes("b12")) return NUTRIENT_FOOD_GUIDE.b12;
  if (key.includes("calc") || key === "ca") return NUTRIENT_FOOD_GUIDE.calcium;
  if (key.includes("iron") || key === "fe") return NUTRIENT_FOOD_GUIDE.iron;
  if (key.includes("mag") || key === "mg") return NUTRIENT_FOOD_GUIDE.magnesium;
  if (key.includes("zinc") || key === "zn") return NUTRIENT_FOOD_GUIDE.zinc;
  if (key.includes("potas") || key === "k") return NUTRIENT_FOOD_GUIDE.potassium;
  return NUTRIENT_FOOD_GUIDE.protein;
}
