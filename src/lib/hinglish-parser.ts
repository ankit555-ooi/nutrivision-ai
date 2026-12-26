import {
  INDIAN_FOOD_DB,
  matchIndianFoodDbItem,
  type EditablePlateItem,
  type OilGheeLevel,
} from "@/lib/indian-food-db";

const NUMBER_WORDS: Record<string, number> = {
  "0.5": 0.5,
  "1": 1,
  "2": 2,
  "3": 3,
  "4": 4,
  "5": 5,
  "6": 6,
  half: 0.5,
  quarter: 0.25,
  aadha: 0.5,
  adha: 0.5,
  aadhi: 0.5,
  ek: 1,
  ik: 1,
  one: 1,
  a: 1,
  dedh: 1.5,
  two: 2,
  do: 2,
  teen: 3,
  tin: 3,
  three: 3,
  char: 4,
  chaar: 4,
  four: 4,
  paanch: 5,
  panch: 5,
  five: 5,
  chhe: 6,
  six: 6,
  // Devanagari Hindi words & numerals
  आधा: 0.5,
  आधी: 0.5,
  एक: 1,
  डेढ़: 1.5,
  दो: 2,
  तीन: 3,
  चार: 4,
  पांच: 5,
  पाँच: 5,
  छह: 6,
  "१": 1,
  "२": 2,
  "३": 3,
  "४": 4,
  "५": 5,
  "६": 6,
};

const HINGLISH_FOOD_SYNONYMS: Array<{ patterns: string[]; dbId: string }> = [
  { patterns: ["roti", "rotis", "rotiya", "rotiyan", "chapati", "phulka", "रोटी", "रोटियां", "चपाती"], dbId: "roti_wheat" },
  { patterns: ["paratha", "parathe", "parantha", "पराठा"], dbId: "paratha_plain" },
  { patterns: ["dal", "daal", "toor", "moong dal", "masoor", "दाल"], dbId: "dal_toor_tadka" },
  { patterns: ["rice", "chawal", "chaawal", "bhat", "चावल"], dbId: "rice_steamed" },
  { patterns: ["sabzi", "subzi", "sabji", "bhaji", "aloo", "bhindi", "सब्जी", "सब्ज़ी"], dbId: "mixed_veg_sabzi" },
  { patterns: ["paneer", "पनीर"], dbId: "paneer_dish" },
  { patterns: ["dahi", "curd", "raita", "yogurt", "दही", "रायता"], dbId: "curd_raita" },
  { patterns: ["salad", "kachumber", "kheera", "सलाद", "खीरा"], dbId: "salad_kachumber" },
  { patterns: ["dosa", "डोसा"], dbId: "masala_dosa" },
  { patterns: ["idli", "इडली"], dbId: "idli" },
  { patterns: ["sambar", "sambhar", "सांभर"], dbId: "sambar" },
  { patterns: ["chilla", "cheela", "चीला"], dbId: "moong_chilla" },
  { patterns: ["rajma", "chole", "chana", "राजमा", "छोले", "चना"], dbId: "rajma_curry" },
  { patterns: ["poha", "upma", "dalia", "पोहा", "उपमा"], dbId: "poha" },
  { patterns: ["chicken", "चिकन"], dbId: "chicken_grilled" },
  { patterns: ["egg", "eggs", "anda", "ande", "अंडा", "अंडे"], dbId: "boiled_egg" },
  { patterns: ["samosa", "samose", "समोसा"], dbId: "samosa" },
  { patterns: ["apple", "banana", "mango", "fruit", "seb", "kela", "सेब", "केला", "फल"], dbId: "fresh_fruit" },
];

export interface HinglishParseResult {
  updatedItems: EditablePlateItem[];
  updatedOilLevel?: OilGheeLevel;
  appliedActions: string[];
}

/**
 * Parses spoken or typed Hindi / Hinglish / English portion corrections like:
 * - "do roti aur ek katori dal"
 * - "तीन रोटी और एक कटोरी दही"
 * - "aadha katori rice aur ek chammach ghee"
 * - "remove rice" / "chawal hatao"
 */
export function parseHinglishCorrection(
  transcript: string,
  currentItems: EditablePlateItem[],
  currentOil: OilGheeLevel
): HinglishParseResult {
  const clean = transcript.trim().toLowerCase();
  if (!clean) {
    return { updatedItems: currentItems, appliedActions: [] };
  }

  const nextItems = currentItems.map((i) => ({ ...i }));
  let nextOil: OilGheeLevel | undefined;
  const appliedActions: string[] = [];

  // Split by Indian/English conjunctions ("aur", "and", "और", ",", "+")
  const clauses = clean
    .split(/\s+(?:aur|and|or|plus|with|और|तथा)\s+|[,+&]+/i)
    .map((c) => c.trim())
    .filter(Boolean);

  for (const clause of clauses) {
    // Check ghee / oil adjustments first
    if (
      clause.includes("ghee") ||
      clause.includes("oil") ||
      clause.includes("tel") ||
      clause.includes("घी") ||
      clause.includes("तेल")
    ) {
      if (
        clause.includes("no ") ||
        clause.includes("bina") ||
        clause.includes("zero") ||
        clause.includes("बिना")
      ) {
        nextOil = "none";
        appliedActions.push("Oil/Ghee -> None");
        continue;
      }
      if (
        clause.includes("rich") ||
        clause.includes("jyada") ||
        clause.includes("zyada") ||
        clause.includes("ज्यादा") ||
        clause.includes("do chammach") ||
        clause.includes("2")
      ) {
        nextOil = "rich";
        appliedActions.push("Oil/Ghee -> Rich (2+ tbsp)");
        continue;
      }
      if (
        clause.includes("light") ||
        clause.includes("kam") ||
        clause.includes("thoda") ||
        clause.includes("ek chammach") ||
        clause.includes("एक चम्मच") ||
        clause.includes("1 tsp")
      ) {
        nextOil = "light";
        appliedActions.push("Oil/Ghee -> Light (~1 tsp)");
        continue;
      }
      nextOil = "medium";
      appliedActions.push("Oil/Ghee -> Medium (~1 tbsp)");
      continue;
    }

    // Identify food DB target from synonyms
    let matchedDbId: string | null = null;
    for (const syn of HINGLISH_FOOD_SYNONYMS) {
      if (syn.patterns.some((p) => clause.includes(p))) {
        matchedDbId = syn.dbId;
        break;
      }
    }
    if (!matchedDbId) {
      matchedDbId = matchIndianFoodDbItem(clause)?.id ?? null;
    }
    if (!matchedDbId) continue;

    const dbEntry = INDIAN_FOOD_DB.find((e) => e.id === matchedDbId);
    if (!dbEntry) continue;

    const isRemove =
      clause.includes("remove") ||
      clause.includes("hatao") ||
      clause.includes("delete") ||
      clause.includes("nhi") ||
      clause.includes("nahi") ||
      clause.includes("नहीं") ||
      clause.includes("हटाओ");

    const existingIdx = nextItems.findIndex(
      (item) =>
        item.dbFoodId === dbEntry.id ||
        item.name.toLowerCase().includes(dbEntry.aliases[0])
    );

    if (isRemove) {
      if (existingIdx !== -1 && nextItems.length > 1) {
        const removed = nextItems.splice(existingIdx, 1)[0];
        appliedActions.push(`Removed ${removed.name}`);
      }
      continue;
    }

    // Extract quantity from tokens
    let qty = 1;
    const tokens = clause.split(/\s+/);
    for (const tok of tokens) {
      const cleanedTok = tok.replace(/[.,!?]/g, "");
      if (NUMBER_WORDS[cleanedTok] !== undefined) {
        qty = NUMBER_WORDS[cleanedTok];
        break;
      }
      const numVal = Number(cleanedTok);
      if (Number.isFinite(numVal) && numVal > 0 && numVal <= 20) {
        qty = Math.round(numVal * 2) / 2;
        break;
      }
    }

    // Optional household unit override if explicitly spoken
    let unit = dbEntry.householdUnit;
    if (clause.includes("katori") || clause.includes("कटोरी")) unit = "katori";
    else if (clause.includes("bowl")) unit = "bowl";
    else if (clause.includes("plate") || clause.includes("पलेट")) unit = "plate";
    else if (clause.includes("chammach") || clause.includes("spoon") || clause.includes("चम्मच"))
      unit = "spoon";

    if (existingIdx !== -1) {
      nextItems[existingIdx] = {
        ...nextItems[existingIdx],
        quantity: qty,
        householdUnit: unit,
      };
      appliedActions.push(
        `${nextItems[existingIdx].name.split(" ")[0]} -> ${qty} ${unit}`
      );
    } else {
      nextItems.push({
        id: `${Date.now()}-${dbEntry.id}`,
        name: dbEntry.name,
        category: dbEntry.category,
        quantity: qty,
        householdUnit: unit,
        gramsPerUnit: dbEntry.gramsPerUnit,
        dbFoodId: dbEntry.id,
        confidence: 95,
        confidenceLabel: "high",
        visualCues: `Voice edit: ${qty} ${unit}`,
      });
      appliedActions.push(`+ ${qty} ${unit} ${dbEntry.name.split(" ")[0]}`);
    }
  }

  return {
    updatedItems: nextItems,
    updatedOilLevel: nextOil ?? currentOil,
    appliedActions,
  };
}
