"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  Camera,
  CheckCircle2,
  Eye,
  GitCompareArrows,
  Loader2,
  Repeat,
  Search,
  Send,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  ThermometerSnowflake,
  Trash2,
  Utensils,
  Volume2,
  VolumeX,
} from "lucide-react";
import { DEMO_SAMPLE_MEALS, type DemoSampleMeal } from "@/lib/demo-data";
import {
  getAnatomyDietGuide,
  getNutrientFoodGuide,
} from "@/lib/anatomy-nutrition-guide";
import { prepareFoodImageForUpload } from "@/lib/image-utils";
import { removeFoodScan, saveFoodScan } from "@/lib/data-store";
import {
  addStoredScan,
  clearDraftScan,
  deleteStoredScan,
  getDraftScan,
  getStoredProfile,
  getStoredScanById,
  getTodayScansSummary,
  saveDraftScan,
} from "@/lib/local-store";
import { ShareCardModal } from "@/components/share-card-modal";
import { FoodDnaCard } from "@/components/food-dna-card";
import { EditableThaliPanel } from "@/components/editable-thali-panel";
import { PacketLabelAndSafetyCard } from "@/components/packet-label-card";
import {
  getFilteredIndianSwaps,
  type SwapFilterTag,
} from "@/lib/indian-swaps";
import {
  computeOrganImpactTones,
  HEALTH_SCORE_RULES_SUMMARY,
  resolveExpiryAndLabelInfo,
  resolveHealthAssessment,
} from "@/lib/nutrition-helpers";
import type {
  FoodAnalysisResult,
  FoodComparisonResult,
  OrganId,
  UserProfile,
} from "@/types/nutrition";
import {
  MicronutrientShowcase,
  classifyMicronutrient,
  type InspectedNutrientPayload,
} from "@/components/micronutrient-showcase";
import type { AnatomyLayerMode } from "@/components/anatomy-3d-viewer";
import { BodyJourney2D } from "@/components/body-journey-2d";
import { useWorkspace } from "@/components/workspace-context";
import { useLanguage } from "@/components/language-provider";

const Anatomy3DViewer = dynamic(
  () => import("@/components/anatomy-3d-viewer").then((m) => m.Anatomy3DViewer),
  {
    ssr: false,
    loading: () => (
      <div className="h-[550px] animate-pulse rounded-2xl border border-[var(--nv-border)] bg-[#111114]" />
    ),
  }
);

interface NutrientImpactItem {
  id: string;
  symbol: string;
  label: string;
  amountText: string;
  dv: number;
  isGold: boolean;
  organTarget: OrganId;
  muscleFocus: string | null;
  targetAreas: Array<{ name: string; segments: number }>;
}

function buildNutrientImpactList(analysis: FoodAnalysisResult): NutrientImpactItem[] {
  const fromMicros: NutrientImpactItem[] = analysis.vitaminsAndMinerals
    .slice(0, 5)
    .map((vm) => {
      const { symbol, kind, organTarget, muscleFocus } = classifyMicronutrient(
        vm.name
      );
      const dv = vm.percentDailyValueEstimate ?? 25;
      const lower = vm.name.toLowerCase();
      const isGold = kind === "vitamin" || symbol === "Zn" || symbol === "Fe";

      let areas: Array<{ name: string; segments: number }> = [
        {
          name: "Cellular Metabolism",
          segments: Math.max(2, Math.min(6, Math.round((dv / 100) * 6))),
        },
        {
          name: "Tissue & Enzyme Balance",
          segments: Math.max(1, Math.min(5, Math.round((dv / 100) * 5))),
        },
      ];

      if (lower.includes("calcium") || lower.includes("phosphorus") || lower.includes("vitamin d")) {
        areas = [
          {
            name: "Bones & Skeletal Frame",
            segments: Math.max(2, Math.min(6, Math.round((dv / 100) * 6))),
          },
          {
            name: "Muscle Contraction",
            segments: Math.max(2, Math.min(6, Math.round((dv / 100) * 5))),
          },
        ];
      } else if (lower.includes("iron")) {
        areas = [
          {
            name: "Oxygen Transport & Endurance",
            segments: Math.max(2, Math.min(6, Math.round((dv / 100) * 6))),
          },
          {
            name: "Cellular Energy Pathways",
            segments: Math.max(2, Math.min(6, Math.round((dv / 100) * 5))),
          },
        ];
      } else if (lower.includes("magnesium")) {
        areas = [
          {
            name: "Neuromuscular Recovery",
            segments: Math.max(2, Math.min(6, Math.round((dv / 100) * 6))),
          },
          {
            name: "ATP Energy Synthesis",
            segments: Math.max(2, Math.min(6, Math.round((dv / 100) * 5))),
          },
        ];
      } else if (lower.includes("b12") || lower.includes("folate") || lower.includes("b9")) {
        areas = [
          {
            name: "Nerve Function & Focus",
            segments: Math.max(2, Math.min(6, Math.round((dv / 100) * 6))),
          },
          {
            name: "Red Blood Cell Synthesis",
            segments: Math.max(2, Math.min(6, Math.round((dv / 100) * 5))),
          },
        ];
      } else if (lower.includes("zinc")) {
        areas = [
          {
            name: "Immune Cell Defense",
            segments: Math.max(2, Math.min(6, Math.round((dv / 100) * 6))),
          },
          {
            name: "Protein Synthesis & Repair",
            segments: Math.max(2, Math.min(6, Math.round((dv / 100) * 5))),
          },
        ];
      } else if (lower.includes("potassium")) {
        areas = [
          {
            name: "Electrolyte & Fluid Balance",
            segments: Math.max(2, Math.min(6, Math.round((dv / 100) * 6))),
          },
          {
            name: "Cardiac & Muscle Firing",
            segments: Math.max(1, Math.min(6, Math.round((dv / 100) * 5))),
          },
        ];
      }

      return {
        id: vm.name,
        symbol,
        label: vm.name,
        amountText: `${vm.amount} ${vm.unit}${
          vm.percentDailyValueEstimate !== null
            ? ` (${vm.percentDailyValueEstimate}% DV)`
            : ""
        }`,
        dv,
        isGold,
        organTarget,
        muscleFocus,
        targetAreas: areas,
      };
    });

  const proteinGrams = analysis.macros.proteinGrams.value;
  const proteinPct = Math.min(100, Math.round((proteinGrams / 65) * 100));
  fromMicros.push({
    id: "protein",
    symbol: "Pr",
    label: "Protein",
    amountText: `${proteinGrams} g (${Math.round((proteinGrams / 65) * 100)}% Daily Goal)`,
    dv: proteinPct,
    isGold: true,
    organTarget: "muscles",
    muscleFocus: null,
    targetAreas: [
      {
        name: "Skeletal Muscle Repair",
        segments: Math.max(2, Math.min(6, Math.round((proteinGrams / 45) * 6))),
      },
      {
        name: "Satiety & Nitrogen Balance",
        segments: Math.max(2, Math.min(6, Math.round((proteinGrams / 50) * 6))),
      },
    ],
  });

  return fromMicros;
}

function shortenDishHeading(mealId: string, fullTitle: string): string {
  if (mealId === "demo-paneer-thali") return "Paneer Tikka & Dal Thali";
  if (mealId === "demo-masala-dosa") return "Masala Dosa & Sambar";
  if (mealId === "demo-moong-chilla") return "Moong Dal Chilla Plate";
  return fullTitle;
}

const PLATE_PIN_COORDS: Record<string, Array<{ x: number; y: number }>> = {
  "demo-paneer-thali": [
    { x: 38, y: 38 },
    { x: 64, y: 26 },
    { x: 74, y: 60 },
    { x: 28, y: 65 },
  ],
  "demo-masala-dosa": [
    { x: 46, y: 52 },
    { x: 75, y: 32 },
    { x: 28, y: 30 },
    { x: 64, y: 68 },
  ],
  "demo-moong-chilla": [
    { x: 40, y: 52 },
    { x: 72, y: 36 },
    { x: 66, y: 70 },
  ],
};

const DEFAULT_PIN_COORDS: Array<{ x: number; y: number }> = [
  { x: 35, y: 42 },
  { x: 66, y: 34 },
  { x: 54, y: 66 },
  { x: 28, y: 68 },
];

export function HomeCommandCenter() {
  const {
    homeTab,
    setHomeTab,
    setSearchQuery,
    isAnalyzing,
    setIsAnalyzing,
    registerHandlers,
  } = useWorkspace();
  const { language, copy } = useLanguage();
  const ov = copy.overview;

  const [selectedDemoId, setSelectedDemoId] = useState<string>(
    DEMO_SAMPLE_MEALS[0].id
  );
  const [liveAnalysis, setLiveAnalysis] = useState<FoodAnalysisResult | null>(null);
  const [liveImageUrl, setLiveImageUrl] = useState<string | null>(null);
  const [liveScanId, setLiveScanId] = useState<string | null>(null);
  const [liveModelUsed, setLiveModelUsed] = useState<string | undefined>(undefined);
  const [isPendingDraft, setIsPendingDraft] = useState(false);
  const [editThaliOpen, setEditThaliOpen] = useState(false);
  const [actionToast, setActionToast] = useState<string | null>(null);
  const [todayLogStats, setTodayLogStats] = useState<{ count: number; calories: number }>({
    count: 0,
    calories: 0,
  });
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [plateLensOpen, setPlateLensOpen] = useState(true);
  const [activePlatePin, setActivePlatePin] = useState<number | null>(null);
  const [mobileSection, setMobileSection] = useState<"meal" | "micros" | "health">("meal");
  const [overviewRightTab, setOverviewRightTab] = useState<"micros" | "health" | "dna">("micros");

  // 3D / 2D Body Journey & 12-Second Guided Tour state (8.25 MB GLB loaded strictly on demand)
  const [view3d, setView3d] = useState<"front" | "back">("front");
  const [layerMode3d, setLayerMode3d] = useState<AnatomyLayerMode>("combined");
  const [selectedOrgan3d, setSelectedOrgan3d] = useState<OrganId>("muscles");
  const [focusedMuscle3d, setFocusedMuscle3d] = useState<string | null>(null);
  const [selectedNutrientId, setSelectedNutrientId] = useState<string | null>(null);
  const [anatomyScanQuery, setAnatomyScanQuery] = useState("");
  const anatomyFileRef = useRef<HTMLInputElement | null>(null);
  const [swapFilter, setSwapFilter] = useState<SwapFilterTag>("all");
  const [interactive3DOpen, setInteractive3DOpen] = useState(false);
  const [explodeLayers3d, setExplodeLayers3d] = useState(false);
  const [storyPlaying, setStoryPlaying] = useState(false);
  const [storyStep, setStoryStep] = useState<0 | 1 | 2 | 3>(0);
  const [hindiNarrationOn, setHindiNarrationOn] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [journeyCompareMealId, setJourneyCompareMealId] = useState<string>(
    DEMO_SAMPLE_MEALS[1]?.id ?? DEMO_SAMPLE_MEALS[0].id
  );
  const [viewingCompareMeal, setViewingCompareMeal] = useState(false);

  // Inline Q&A state
  const [chatQuestion, setChatQuestion] = useState("");
  const [chatReply, setChatReply] = useState<string | null>(null);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  // Inline Compare state
  const [compareA, setCompareA] = useState("Paneer Tikka, Dal Tadka & 2 Rotis");
  const [compareB, setCompareB] = useState("Masala Dosa with Sambar & Chutney");
  const [compareResult, setCompareResult] = useState<FoodComparisonResult | null>(null);
  const [compareLoading, setCompareLoading] = useState(false);
  const [compareError, setCompareError] = useState<string | null>(null);

  const analyzingRef = useRef(false);

  // 15-Second Guided Body Journey Player:
  // Step 0 (0-4s: Meal & Nutrients) -> Step 1 (4-8s: Digestion zoom on stomach/intestines) ->
  // Step 2 (8-12s: Exploded Anatomy & Muscle/Heart support) -> Step 3 (12-15s: Practical food suggestion)
  useEffect(() => {
    if (!storyPlaying) return;
    const t1 = setTimeout(() => {
      setStoryStep(1);
      setSelectedOrgan3d("stomach");
      setLayerMode3d("combined");
      setExplodeLayers3d(false);
    }, 3750);
    const t2 = setTimeout(() => {
      setStoryStep(2);
      setSelectedOrgan3d("muscles");
      setExplodeLayers3d(true);
    }, 7500);
    const t3 = setTimeout(() => {
      setStoryStep(3);
      setExplodeLayers3d(false);
    }, 11250);
    const t4 = setTimeout(() => {
      setStoryPlaying(false);
      setExplodeLayers3d(false);
    }, 15000);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, [storyPlaying]);

  // Support deep links like /overview?tab=anatomy, ?sample=..., or ?scanId=...
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const t = params.get("tab");
    if (t === "anatomy" || t === "compare" || t === "qa" || t === "overview") {
      queueMicrotask(() => setHomeTab(t));
    }
    const sampleParam = params.get("sample");
    if (sampleParam && DEMO_SAMPLE_MEALS.some((m) => m.id === sampleParam)) {
      queueMicrotask(() => {
        setSelectedDemoId(sampleParam);
        setLiveAnalysis(null);
        setLiveImageUrl(null);
        setLiveScanId(null);
      });
    }
    try {
      const s = getTodayScansSummary();
      queueMicrotask(() => setTodayLogStats({ count: s.count, calories: s.calories }));
    } catch {
      // Ignore storage error
    }
    const draftParam = params.get("draft");
    if (draftParam === "1") {
      const draft = getDraftScan();
      if (draft) {
        queueMicrotask(() => {
          setLiveAnalysis(draft.analysis);
          setLiveImageUrl(draft.image_data_url ?? null);
          setLiveScanId(draft.id);
          setLiveModelUsed(draft.model_used);
          setIsPendingDraft(true);
          setEditThaliOpen(true);
          setOverviewRightTab("health");
          setMobileSection("meal");
        });
      }
    }
    const scanIdParam = params.get("scanId");
    if (scanIdParam) {
      const stored = getStoredScanById(scanIdParam);
      if (stored) {
        queueMicrotask(() => {
          setLiveAnalysis(stored.analysis);
          setLiveImageUrl(stored.image_data_url ?? null);
          setLiveScanId(stored.id);
          setIsPendingDraft(false);
          setOverviewRightTab("health");
          setMobileSection("health");
        });
      }
    }
  }, [setHomeTab]);

  const activeDemo: DemoSampleMeal =
    DEMO_SAMPLE_MEALS.find((m) => m.id === selectedDemoId) ?? DEMO_SAMPLE_MEALS[0];
  const activeAnalysis: FoodAnalysisResult = liveAnalysis ?? activeDemo.analysis;
  const activeProfile: UserProfile = liveAnalysis
    ? getStoredProfile()
    : activeDemo.profile;
  const activeImageUrl = liveAnalysis ? liveImageUrl : activeDemo.imageUrl;

  const displayHeading = liveAnalysis
    ? activeAnalysis.primaryFood
    : shortenDishHeading(activeDemo.id, activeAnalysis.primaryFood);

  // Calories & Macro Bar math
  const dailyCalTarget = activeProfile.daily_calorie_target || 2050;
  const calVal = activeAnalysis.macros.calories.value;
  const calPct = Math.min(100, Math.round((calVal / Math.max(1, dailyCalTarget)) * 100));

  const pGrams = activeAnalysis.macros.proteinGrams.value;
  const cGrams = activeAnalysis.macros.carbohydratesGrams.value;
  const fGrams = activeAnalysis.macros.fatGrams.value;
  const fibGrams = activeAnalysis.macros.fiberGrams.value;
  const totalGramsBar = Math.max(1, pGrams + cGrams + fGrams + fibGrams);
  const pWidth = Math.max(8, Math.round((pGrams / totalGramsBar) * 100));
  const cWidth = Math.max(12, Math.round((cGrams / totalGramsBar) * 100));
  const fWidth = Math.max(8, Math.round((fGrams / totalGramsBar) * 100));
  const fibWidth = Math.max(4, 100 - pWidth - cWidth - fWidth);

  const healthScore = resolveHealthAssessment(activeAnalysis);
  const expiryInfo = resolveExpiryAndLabelInfo(activeAnalysis);
  const anatomyDiet = getAnatomyDietGuide(selectedOrgan3d, focusedMuscle3d);

  const journeyCompareMeal =
    DEMO_SAMPLE_MEALS.find((m) => m.id === journeyCompareMealId) ??
    DEMO_SAMPLE_MEALS[1] ??
    DEMO_SAMPLE_MEALS[0];
  const journeyAnalysis = viewingCompareMeal
    ? journeyCompareMeal.analysis
    : activeAnalysis;
  const journeyHealth = resolveHealthAssessment(journeyAnalysis);
  const journeyHeading = viewingCompareMeal
    ? shortenDishHeading(journeyCompareMeal.id, journeyCompareMeal.analysis.primaryFood)
    : displayHeading;

  const nutrientImpacts = useMemo(() => {
    const compareMeal =
      DEMO_SAMPLE_MEALS.find((m) => m.id === journeyCompareMealId) ??
      DEMO_SAMPLE_MEALS[1] ??
      DEMO_SAMPLE_MEALS[0];
    const baseDemo =
      DEMO_SAMPLE_MEALS.find((m) => m.id === selectedDemoId) ?? DEMO_SAMPLE_MEALS[0];
    const target = viewingCompareMeal
      ? compareMeal.analysis
      : (liveAnalysis ?? baseDemo.analysis);
    return buildNutrientImpactList(target);
  }, [liveAnalysis, selectedDemoId, journeyCompareMealId, viewingCompareMeal]);

  const activeNutrientImpact =
    nutrientImpacts.find((n) => n.id === selectedNutrientId) ?? nutrientImpacts[0];
  const activeNutrientGuide = getNutrientFoodGuide(
    activeNutrientImpact?.id ?? activeNutrientImpact?.label
  );

  const organTones = useMemo(() => {
    const compareMeal =
      DEMO_SAMPLE_MEALS.find((m) => m.id === journeyCompareMealId) ??
      DEMO_SAMPLE_MEALS[1] ??
      DEMO_SAMPLE_MEALS[0];
    const baseDemo =
      DEMO_SAMPLE_MEALS.find((m) => m.id === selectedDemoId) ?? DEMO_SAMPLE_MEALS[0];
    const target = viewingCompareMeal
      ? compareMeal.analysis
      : (liveAnalysis ?? baseDemo.analysis);
    return computeOrganImpactTones(target);
  }, [liveAnalysis, selectedDemoId, journeyCompareMealId, viewingCompareMeal]);

  const journeyStages = useMemo(() => {
    const compareMeal =
      DEMO_SAMPLE_MEALS.find((m) => m.id === journeyCompareMealId) ??
      DEMO_SAMPLE_MEALS[1] ??
      DEMO_SAMPLE_MEALS[0];
    const baseDemo =
      DEMO_SAMPLE_MEALS.find((m) => m.id === selectedDemoId) ?? DEMO_SAMPLE_MEALS[0];
    const target = viewingCompareMeal
      ? compareMeal.analysis
      : (liveAnalysis ?? baseDemo.analysis);
    const heading = viewingCompareMeal
      ? shortenDishHeading(compareMeal.id, compareMeal.analysis.primaryFood)
      : liveAnalysis
        ? liveAnalysis.primaryFood
        : shortenDishHeading(baseDemo.id, baseDemo.analysis.primaryFood);
    const jCal = target.macros.calories.value;
    const jP = target.macros.proteinGrams.value;
    const jC = target.macros.carbohydratesGrams.value;
    const jF = target.macros.fatGrams.value;
    const jFib = target.macros.fiberGrams.value;
    const swaps = getFilteredIndianSwaps(target, "all");

    return [
      {
        idx: 0 as const,
        badge: "0–4s • Meal & Nutrients",
        title: "The Meal & Key Nutrients",
        focus: "full" as const,
        enCaption: `${heading} provides ~${jCal} kcal, ${jP}g protein, ${jC}g carbs, ${jF}g fats, and ${jFib}g dietary fiber.`,
        hiCaption: `${heading} से लगभग ${jCal} kcal ऊर्जा, ${jP}g प्रोटीन, ${jC}g कार्ब्स और ${jFib}g फाइबर मिलता है।`,
      },
      {
        idx: 1 as const,
        badge: "4–8s • Digestive Zoom",
        title: "Digestion & Absorption",
        focus: "digestive" as const,
        enCaption: `Stomach enzymes break protein (${jP}g) & carbs (${jC}g) down while your small intestine absorbs vitamins & minerals; ${jFib}g fiber feeds helpful gut bacteria.`,
        hiCaption: `पेट भोजन को छोटे हिस्सों में तोड़ता है, छोटी आंत प्रोटीन (${jP}g) व खनिज सोखती है और फाइबर आंतों के अच्छे बैक्टीरिया को पोषण देता है।`,
      },
      {
        idx: 2 as const,
        badge: "8–12s • Exploded Layers",
        title: "Body Functions Supported",
        focus: "exploded" as const,
        enCaption:
          target.bodyImpact[0]?.explanation ||
          `${jP}g protein supports normal muscle maintenance while micronutrients fuel energy metabolism & focus.`,
        hiCaption: `${jP}g प्रोटीन मांसपेशियों की मरम्मत में मदद करता है और विटामिन-खनिज दिनभर ऊर्जा व नसों का संतुलन बनाए रखते हैं।`,
      },
      {
        idx: 3 as const,
        badge: "12–15s • Smart Next Step",
        title: "1 Practical Food Tip",
        focus: "full" as const,
        enCaption: swaps[0]
          ? `${swaps[0].name} — ${swaps[0].actionSummary}`
          : "Pair your next meal with a katori of plain dahi or squeeze fresh lemon on dal/salad to improve mineral uptake.",
        hiCaption: swaps[0]
          ? `सुझाव: ${swaps[0].name} — ताकि प्रोटीन और पोषण का संतुलन बेहतर रहे।`
          : "अगला सुझाव: भोजन में एक कटोरी दही या दाल पर ताज़ा नींबू शामिल करें ताकि पाचन और आयरन अवशोषण बेहतर हो।",
      },
    ];
  }, [liveAnalysis, selectedDemoId, journeyCompareMealId, viewingCompareMeal]);

  // Speak Hindi captions cleanly when Audio Narration is enabled during Body Journey
  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (!hindiNarrationOn || (!storyPlaying && homeTab !== "anatomy")) {
      window.speechSynthesis.cancel();
      return;
    }
    const stage = journeyStages[storyStep] ?? journeyStages[0];
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(stage.hiCaption);
    utter.lang = "hi-IN";
    utter.rate = 0.96;
    window.speechSynthesis.speak(utter);
    return () => {
      window.speechSynthesis.cancel();
    };
  }, [hindiNarrationOn, storyStep, storyPlaying, homeTab, journeyStages]);

  const activeJourneyStage = journeyStages[storyStep] ?? journeyStages[0];
  const activeJourneyFocus: "full" | "digestive" | "muscles" | "exploded" =
    explodeLayers3d
      ? "exploded"
      : storyPlaying || storyStep === 1 || storyStep === 2
        ? activeJourneyStage.focus
        : "full";

  const ORGAN_HUMAN_LABELS: Record<OrganId, string> = {
    muscles: "Muscles",
    bones: "Bones",
    heart: "Heart",
    brain: "Brain",
    liver: "Liver",
    stomach: "Stomach",
    intestines: "Gut / Intestines",
    kidneys: "Kidneys",
    skin: "Skin",
  };
  const affectedGoodOrgans = (Object.keys(organTones) as OrganId[]).filter(
    (k) => organTones[k] === "benefit"
  );
  const affectedHarmfulOrgans = (Object.keys(organTones) as OrganId[]).filter(
    (k) => organTones[k] === "risk"
  );

  const selectDemoMeal = (mealId: string) => {
    setSelectedDemoId(mealId);
    setLiveAnalysis(null);
    setLiveImageUrl(null);
    setLiveScanId(null);
    setLiveModelUsed(undefined);
    setIsPendingDraft(false);
    setEditThaliOpen(false);
    setAnalyzeError(null);
    setChatReply(null);
    setChatError(null);
    setSelectedNutrientId(null);
    setActivePlatePin(null);
  };

  const showQuickToast = (msg: string) => {
    setActionToast(msg);
    setTimeout(() => setActionToast(null), 3500);
  };

  const handleDraftRecalculated = (updated: FoodAnalysisResult) => {
    setLiveAnalysis(updated);
    if (isPendingDraft && liveScanId) {
      saveDraftScan({
        id: liveScanId,
        meal_type: "lunch",
        image_data_url: liveImageUrl,
        created_at: new Date().toISOString(),
        model_used: liveModelUsed,
        analysis: updated,
      });
    }
  };

  const confirmAndLogMeal = () => {
    const finalId = liveScanId || crypto.randomUUID();
    const targetAnalysis = activeAnalysis;
    addStoredScan({
      id: finalId,
      primary_food: targetAnalysis.primaryFood,
      serving_description: targetAnalysis.estimatedServingSize.description,
      serving_grams_estimate: Math.round(
        targetAnalysis.estimatedServingSize.gramsEstimate || 100
      ),
      confidence_score: Math.round(
        targetAnalysis.scientificExplanation.overallConfidence || 70
      ),
      meal_type: "lunch",
      image_data_url: activeImageUrl ?? null,
      created_at: new Date().toISOString(),
      confirmed: true,
      analysis: targetAnalysis,
    });
    void saveFoodScan({
      id: finalId,
      analysis: targetAnalysis,
      mealType: "lunch",
      thumbnailDataUrl: activeImageUrl ?? null,
      uploadFile: null,
      modelUsed: liveModelUsed,
    }).catch(() => {});
    clearDraftScan();
    setLiveAnalysis(targetAnalysis);
    setLiveScanId(finalId);
    setIsPendingDraft(false);
    setEditThaliOpen(false);
    const s = getTodayScansSummary();
    setTodayLogStats({ count: s.count, calories: s.calories });
    showQuickToast(
      language === "hi"
        ? "भोजन आज के दैनिक लॉग में सहेजा गया ✓"
        : "Meal confirmed & saved to Today's Daily Log ✓"
    );
  };

  const discardPendingDraft = () => {
    clearDraftScan();
    selectDemoMeal(DEMO_SAMPLE_MEALS[0].id);
    showQuickToast(language === "hi" ? "अनुमान हटा दिया गया" : "Draft AI guess discarded");
  };

  const handleRepeatCurrentMeal = () => {
    const repeatId = crypto.randomUUID();
    addStoredScan({
      id: repeatId,
      primary_food: activeAnalysis.primaryFood,
      serving_description: activeAnalysis.estimatedServingSize.description,
      serving_grams_estimate: Math.round(
        activeAnalysis.estimatedServingSize.gramsEstimate || 100
      ),
      confidence_score: Math.round(
        activeAnalysis.scientificExplanation.overallConfidence || 70
      ),
      meal_type: "lunch",
      image_data_url: activeImageUrl ?? null,
      created_at: new Date().toISOString(),
      confirmed: true,
      analysis: activeAnalysis,
    });
    void saveFoodScan({
      id: repeatId,
      analysis: activeAnalysis,
      mealType: "lunch",
      thumbnailDataUrl: activeImageUrl ?? null,
      uploadFile: null,
    }).catch(() => {});
    const s = getTodayScansSummary();
    setTodayLogStats({ count: s.count, calories: s.calories });
    showQuickToast(
      language === "hi"
        ? `फिर से लॉग किया गया (${Math.round(activeAnalysis.macros.calories.value)} kcal)`
        : `Repeated in Today's Log (+${Math.round(activeAnalysis.macros.calories.value)} kcal)`
    );
  };

  const handleDeleteCurrentScan = () => {
    if (!liveScanId) return;
    deleteStoredScan(liveScanId);
    void removeFoodScan(liveScanId).catch(() => {});
    const s = getTodayScansSummary();
    setTodayLogStats({ count: s.count, calories: s.calories });
    selectDemoMeal(DEMO_SAMPLE_MEALS[0].id);
    showQuickToast(language === "hi" ? "स्कैन डिलीट किया गया" : "Scan deleted from history");
  };

  const handleShareCard = () => {
    setShareModalOpen(true);
  };

  const runLiveAnalyze = useCallback(
    async (opts: { file?: File; promptText?: string }) => {
      if (analyzingRef.current) return;
      const text = (opts.promptText ?? "").trim();
      const file = opts.file;
      if (!file && text.length < 2) {
        setAnalyzeError("Type a dish or click the camera icon to scan a meal photo.");
        return;
      }

      analyzingRef.current = true;
      setIsAnalyzing(true);
      setAnalyzeError(null);

      try {
        const prepared = file ? await prepareFoodImageForUpload(file) : null;
        const fd = new FormData();
        if (prepared) fd.append("image", prepared.uploadFile);
        if (text) fd.append("foodCorrection", text);
        fd.append("language", language);
        fd.append("stream", "1");
        fd.append("profileJson", JSON.stringify(getStoredProfile()));

        const res = await fetch("/api/analyze-food", {
          method: "POST",
          headers: { Accept: "application/x-ndjson" },
          body: fd,
        });
        if (!res.ok) {
          const errJson = await res.json().catch(() => ({}));
          setAnalyzeError(
            (errJson as { error?: string }).error || "Unable to analyze meal right now."
          );
          return;
        }

        const ctype = res.headers.get("content-type") || "";
        let analyzed: FoodAnalysisResult | null = null;
        let newId: string | null = null;
        let resolvedModel: string | undefined;

        if (!ctype.includes("application/x-ndjson") || !res.body) {
          const json = await res.json();
          if (!json.analysis) {
            setAnalyzeError(json.error || "Unable to analyze meal right now.");
            return;
          }
          analyzed = json.analysis as FoodAnalysisResult;
          newId = (json.scanId as string) || crypto.randomUUID();
          resolvedModel = json.modelUsed;
        } else {
          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          let buf = "";
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            buf += decoder.decode(value, { stream: true });
            const lines = buf.split("\n");
            buf = lines.pop() ?? "";
            for (const line of lines) {
              const trimmed = line.trim();
              if (!trimmed) continue;
              let evt: {
                type: string;
                scanId?: string;
                analysis?: FoodAnalysisResult;
                modelUsed?: string;
                error?: string;
              };
              try {
                evt = JSON.parse(trimmed);
              } catch {
                continue;
              }
              if (evt.type === "complete" && evt.analysis) {
                analyzed = evt.analysis;
                newId = evt.scanId || crypto.randomUUID();
                resolvedModel = evt.modelUsed;
              } else if (evt.type === "error") {
                setAnalyzeError(evt.error || "Unable to analyze meal right now.");
                return;
              }
            }
          }
        }

        if (!analyzed) {
          setAnalyzeError("Unable to analyze meal right now.");
          return;
        }

        const finalId = newId || crypto.randomUUID();
        setLiveAnalysis(analyzed);
        setLiveImageUrl(prepared ? prepared.thumbnailDataUrl : null);
        setLiveScanId(finalId);
        setLiveModelUsed(resolvedModel);
        setIsPendingDraft(true);
        setEditThaliOpen(true);
        setChatReply(null);
        setSelectedNutrientId(null);
        setOverviewRightTab("health");
        setMobileSection("meal");

        const freshTones = computeOrganImpactTones(analyzed);
        const firstRiskOrgan = (
          ["stomach", "intestines", "heart", "liver", "kidneys", "brain", "muscles", "bones", "skin"] as OrganId[]
        ).find((id) => freshTones[id] === "risk");
        const firstGoodOrgan = (
          ["muscles", "bones", "intestines", "heart", "brain", "stomach", "liver", "kidneys", "skin"] as OrganId[]
        ).find((id) => freshTones[id] === "benefit");
        const focusOrg = firstRiskOrgan ?? firstGoodOrgan ?? "muscles";
        setSelectedOrgan3d(focusOrg);
        setFocusedMuscle3d(null);
        setView3d(focusOrg === "kidneys" ? "back" : "front");
        if (homeTab === "anatomy") {
          setLayerMode3d("combined");
        } else {
          setHomeTab("overview");
        }
        if (text) setSearchQuery("");

        // Stage as Draft until user confirms portions & oil/ghee
        saveDraftScan({
          id: finalId,
          meal_type: "lunch",
          image_data_url: prepared?.thumbnailDataUrl ?? null,
          created_at: new Date().toISOString(),
          model_used: resolvedModel,
          analysis: analyzed,
        });
      } catch {
        setAnalyzeError("Network error while analyzing. Please retry.");
      } finally {
        analyzingRef.current = false;
        setIsAnalyzing(false);
      }
    },
    [homeTab, language, setHomeTab, setIsAnalyzing, setSearchQuery]
  );

  // Connect floating topbar search & camera directly to HomeCommandCenter
  useEffect(() => {
    registerHandlers({
      onSubmitSearch: (query) => {
        void runLiveAnalyze({ promptText: query });
      },
      onUploadFile: (file) => {
        void runLiveAnalyze({ file });
      },
    });
    return () => registerHandlers(null);
  }, [registerHandlers, runLiveAnalyze]);

  const handleInspectNutrientFromRing = (payload: InspectedNutrientPayload) => {
    setSelectedNutrientId(payload.name);
    setSelectedOrgan3d(payload.organTarget);
    setFocusedMuscle3d(payload.muscleFocus);
    setView3d(payload.organTarget === "kidneys" ? "back" : "front");
    setHomeTab("anatomy");
  };

  const handleSelectNutrientImpact = (item: NutrientImpactItem) => {
    setSelectedNutrientId(item.id);
    setSelectedOrgan3d(item.organTarget);
    setFocusedMuscle3d(item.muscleFocus);
    setView3d(item.organTarget === "kidneys" ? "back" : "front");
  };

  const handleQuickChat = async (question: string) => {
    const q = question.trim();
    if (!q || chatLoading) return;
    setChatError(null);
    setChatLoading(true);
    setChatQuestion(q);
    try {
      const res = await fetch("/api/food-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: q,
          history: [],
          profile: activeProfile,
          analysisContext: activeAnalysis,
          language,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setChatError(json.error || "Could not generate reply.");
        return;
      }
      setChatReply(json.reply || "");
    } catch {
      setChatError("Network error during Q&A.");
    } finally {
      setChatLoading(false);
    }
  };

  const handleQuickCompare = async (e: FormEvent) => {
    e.preventDefault();
    if (!compareA.trim() || !compareB.trim() || compareLoading) return;
    setCompareError(null);
    setCompareLoading(true);
    try {
      const res = await fetch("/api/compare-foods", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          foodA: compareA.trim(),
          foodB: compareB.trim(),
          profile: activeProfile,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setCompareError(json.error || "Comparison failed.");
        return;
      }
      setCompareResult(json.comparison as FoodComparisonResult);
    } catch {
      setCompareError("Network error during comparison.");
    } finally {
      setCompareLoading(false);
    }
  };

  return (
    <div
      className={
        homeTab === "overview"
          ? "mx-auto max-w-[1400px] px-3.5 pt-3 pb-4 sm:px-6 lg:h-full lg:overflow-y-auto min-[960px]:pt-1 min-[960px]:pb-5"
          : "mx-auto max-w-[1400px] px-3.5 pt-3 pb-10 sm:px-6 min-[960px]:pt-1"
      }
    >
      {analyzeError && (
        <div className="mb-3 flex items-center justify-between rounded-xl border border-[var(--nv-border)] bg-[var(--nv-danger-bg)] px-4 py-2 text-[13px] font-medium text-[var(--nv-danger-ink)]">
          <span>{analyzeError}</span>
          <button
            type="button"
            onClick={() => setAnalyzeError(null)}
            className="ml-3 font-semibold underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* VIEW 1: ZERO-SCROLL ASYMMETRIC 2-COLUMN BENTO OVERVIEW (38% LEFT / 62% RIGHT) */}
      {homeTab === "overview" && (
        <div className="space-y-2.5 lg:space-y-0">
          {/* Mobile Sub-Switcher with crisp spacing */}
          <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-[var(--nv-border)] bg-[var(--nv-surface)] p-1.5 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileSection("meal")}
              className={`rounded-xl py-2 text-xs font-semibold transition-all ${
                mobileSection === "meal"
                  ? "bg-[#059669] text-white shadow-sm dark:bg-[#10B981] dark:text-[#04140E]"
                  : "text-[var(--nv-ink-muted)]"
              }`}
            >
              {ov.tabMeal}
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileSection("health");
                setOverviewRightTab("health");
              }}
              className={`rounded-xl py-2 text-xs font-semibold transition-all ${
                mobileSection === "health"
                  ? "bg-[#059669] text-white shadow-sm dark:bg-[#10B981] dark:text-[#04140E]"
                  : "text-[var(--nv-ink-muted)]"
              }`}
            >
              {ov.tabHealth}
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileSection("micros");
                setOverviewRightTab("micros");
              }}
              className={`rounded-xl py-2 text-xs font-semibold transition-all ${
                mobileSection === "micros"
                  ? "bg-[#059669] text-white shadow-sm dark:bg-[#10B981] dark:text-[#04140E]"
                  : "text-[var(--nv-ink-muted)]"
              }`}
            >
              {ov.tabVitamins}
            </button>
          </div>

          <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-[minmax(0,38%)_minmax(0,1fr)]">
            {/* LEFT HERO COLUMN (38%): Full-Bleed Meal Card + Switcher + Calories & Macro Legend */}
            <article
              className={`nv-card min-w-0 flex-col overflow-hidden ${
                mobileSection === "meal" ? "flex" : "hidden lg:flex"
              }`}
            >
              {/* Full-Bleed Top Image with Seamless Surface Gradient Fade + Interactive Plate Lens Pins */}
              <div className="relative h-48 w-full shrink-0 overflow-hidden bg-[var(--nv-surface-nested)] sm:h-56 xl:h-[220px]">
              {activeImageUrl ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={activeImageUrl}
                    alt={activeAnalysis.primaryFood}
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute top-3.5 left-3.5 z-10 rounded-full border border-[#E5B869]/35 bg-[#0B0B0D]/80 px-3 py-1 text-[11px] font-medium tracking-wide text-[#E5B869]">
                    {liveAnalysis ? "Live Scan" : "Indian Meal Profile"}
                  </span>

                  <button
                    type="button"
                    onClick={() => {
                      setPlateLensOpen((v) => !v);
                      setActivePlatePin(null);
                    }}
                    className={`absolute top-3.5 right-3.5 z-10 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      plateLensOpen
                        ? "border-[#E5B869]/45 bg-[#0B0B0D]/85 text-[#E5B869]"
                        : "border-[#26262B] bg-[#0B0B0D]/75 text-[#8E8C86] hover:text-[#F6F4EE]"
                    }`}
                  >
                    <Eye className="h-3 w-3" />
                    Tap Items
                  </button>

                  {plateLensOpen &&
                    activeAnalysis.identifiedFoods.slice(0, 4).map((item, idx) => {
                      const coords =
                        (!liveAnalysis && PLATE_PIN_COORDS[activeDemo.id]?.[idx]) ||
                        DEFAULT_PIN_COORDS[idx % DEFAULT_PIN_COORDS.length];
                      const isPinActive = activePlatePin === idx;
                      return (
                        <button
                          key={`${item.name}-${idx}`}
                          type="button"
                          onClick={() =>
                            setActivePlatePin((cur) => (cur === idx ? null : idx))
                          }
                          aria-label={`Inspect ${item.name}`}
                          style={{ left: `${coords.x}%`, top: `${coords.y}%` }}
                          className={`absolute z-10 -translate-x-1/2 -translate-y-1/2 rounded-full border font-mono text-[10px] font-bold transition-transform ${
                            isPinActive
                              ? "h-6 w-6 scale-110 border-[#0B0B0D] bg-[#E5B869] text-[#0B0B0D]"
                              : "h-5 w-5 border-[#E5B869]/75 bg-[#0B0B0D]/85 text-[#E5B869] hover:scale-110"
                          }`}
                        >
                          {idx + 1}
                        </button>
                      );
                    })}

                  {plateLensOpen &&
                    activePlatePin !== null &&
                    activeAnalysis.identifiedFoods[activePlatePin] && (
                      <div className="absolute right-3 bottom-3 left-3 z-20 rounded-xl border border-[#E5B869]/35 bg-[#0B0B0D]/90 px-3 py-2 text-xs text-[#F6F4EE]">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#E5B869]">
                            {activeAnalysis.identifiedFoods[activePlatePin].name}
                          </span>
                          <span className="shrink-0 font-mono text-[11px] text-[#F6F4EE]/80">
                            {activeAnalysis.identifiedFoods[activePlatePin].confidence}% match
                          </span>
                        </div>
                        <p className="mt-0.5 line-clamp-1 text-[11px] text-[#8E8C86]">
                          {activeAnalysis.identifiedFoods[activePlatePin].visualCues}
                        </p>
                      </div>
                    )}

                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[var(--nv-surface)] via-[var(--nv-surface)]/55 to-transparent" />
                </>
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center">
                  <Sparkles className="h-6 w-6 text-[var(--nv-gold)]" />
                  <span className="text-sm font-medium text-[var(--nv-ink-muted)]">
                    Text-Described Meal Analysis
                  </span>
                </div>
              )}
            </div>

            {/* Hero Body */}
            <div className="flex flex-1 flex-col justify-between gap-3 px-4 pb-4 pt-2 sm:px-5">
              <div className="space-y-2.5">
                {/* Editorial Serif Title + Weight Pill */}
                <div className="flex min-w-0 items-start justify-between gap-2">
                  <h1 className="nv-serif min-w-0 text-[26px] leading-[1.08] font-normal text-[var(--nv-ink)] sm:text-[34px]">
                    {displayHeading}
                  </h1>
                  <div className="mt-1 flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setOverviewRightTab("health");
                        setMobileSection("health");
                      }}
                      title={`${healthScore.verdictSummary} (Click for Benefits & Disease Risks)`}
                      className={`rounded-full border px-2.5 py-1 font-mono text-[11px] font-bold tabular-nums transition-opacity hover:opacity-85 ${
                        healthScore.isHealthy
                          ? "border-[#B6842D]/40 bg-[#F5EBD8] text-[#8F651C] dark:border-[#E5B869]/40 dark:bg-[#241E14] dark:text-[#E5B869]"
                          : "border-[#C45B3E]/40 bg-[#FAEAE5] text-[#A5442A] dark:border-[#E07A5F]/40 dark:bg-[#281916] dark:text-[#E07A5F]"
                      }`}
                    >
                      {healthScore.isHealthy
                        ? `${healthScore.healthPercentage}% Healthy`
                        : `${healthScore.healthPercentage}% • Not Healthy`}
                    </button>
                    <span className="rounded-full border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-2.5 py-1 font-mono text-xs font-medium text-[var(--nv-ink-muted)] tabular-nums">
                      {activeAnalysis.estimatedServingSize.gramsEstimate}g
                    </span>
                  </div>
                </div>

                {/* Concise Identified Plate Line */}
                <p className="line-clamp-1 text-[13px] text-[var(--nv-ink-muted)]">
                  {activeAnalysis.identifiedFoods
                    .slice(0, 3)
                    .map((f) => f.name.split(" (")[0])
                    .join(" • ")}
                </p>

                {/* Compact Action Toolbar: Edit Thali Portions | Confirm Meal | Repeat | Share */}
                <div className="space-y-2 pt-0.5">
                  {actionToast && (
                    <div className="rounded-xl border border-[#059669]/35 bg-[#059669]/12 px-3 py-1.5 text-xs font-semibold text-[#059669] dark:text-[#34D399]">
                      {actionToast}
                    </div>
                  )}

                  {isPendingDraft ? (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#D97706]/45 bg-[#F59E0B]/12 px-3 py-2 text-xs">
                      <span className="font-semibold text-[#B45309] dark:text-[#F3CA7A]">
                        {language === "hi"
                          ? "AI अनुमान — लॉग करने से पहले मात्रा जांचें"
                          : "Unconfirmed AI estimate — review portions before saving"}
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditThaliOpen((v) => !v)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--nv-ink)]"
                        >
                          <SlidersHorizontal className="h-3 w-3" />
                          {editThaliOpen ? "Hide Editor" : "Edit Portions"}
                        </button>
                        <button
                          type="button"
                          onClick={confirmAndLogMeal}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#059669] px-3 py-1 text-[11px] font-bold text-white shadow-sm hover:bg-[#047857] dark:bg-[#10B981] dark:text-[#04140E]"
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          {language === "hi" ? "पुष्टि करें और सेव करें" : "Confirm & Save Meal"}
                        </button>
                        <button
                          type="button"
                          onClick={discardPendingDraft}
                          className="rounded-lg border border-[var(--nv-border)] px-2 py-1 text-[11px] font-medium text-[var(--nv-ink-muted)] hover:text-[#EF4444]"
                        >
                          Discard
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11.5px]">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditThaliOpen((v) => !v)}
                          className="inline-flex items-center gap-1 rounded-full border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-2.5 py-1 font-semibold text-[var(--nv-ink)] hover:border-[#059669]"
                        >
                          <SlidersHorizontal className="h-3 w-3 text-[#059669] dark:text-[#34D399]" />
                          {editThaliOpen ? "Close Edit" : "Edit Thali"}
                        </button>
                        <button
                          type="button"
                          onClick={handleRepeatCurrentMeal}
                          className="inline-flex items-center gap-1 rounded-full border border-[#059669]/30 bg-[#059669]/10 px-2.5 py-1 font-semibold text-[#059669] hover:bg-[#059669]/18 dark:text-[#34D399]"
                        >
                          <Repeat className="h-3 w-3" />
                          Repeat Today
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleShareCard()}
                          className="inline-flex items-center gap-1 rounded-full border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-2.5 py-1 font-semibold text-[var(--nv-ink)] hover:border-[#E5B869]"
                        >
                          <Share2 className="h-3 w-3 text-[var(--nv-gold)]" />
                          Share Card
                        </button>
                        {liveScanId && (
                          <button
                            type="button"
                            onClick={handleDeleteCurrentScan}
                            aria-label="Delete this scan"
                            className="inline-flex items-center gap-1 rounded-full border border-[var(--nv-border)] px-2 py-1 text-[var(--nv-ink-muted)] hover:border-[#EF4444] hover:text-[#EF4444]"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                      {todayLogStats.count > 0 && (
                        <span className="font-mono text-[10.5px] font-semibold text-[var(--nv-ink-muted)] tabular-nums">
                          Today: {todayLogStats.count} ({todayLogStats.calories} kcal)
                        </span>
                      )}
                    </div>
                  )}

                  {editThaliOpen && (
                    <EditableThaliPanel
                      analysis={activeAnalysis}
                      language={language}
                      onRecalculated={handleDraftRecalculated}
                    />
                  )}
                </div>

                {/* Compact 1-Click Indian Meal Switcher Chips */}
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  {DEMO_SAMPLE_MEALS.map((meal) => {
                    const active = !liveAnalysis && meal.id === selectedDemoId;
                    const label =
                      meal.id === "demo-paneer-thali"
                        ? "Paneer Thali"
                        : meal.id === "demo-masala-dosa"
                          ? "Masala Dosa"
                          : "Moong Chilla";
                    return (
                      <button
                        key={meal.id}
                        type="button"
                        onClick={() => selectDemoMeal(meal.id)}
                        className={`rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-colors ${
                          active
                            ? "border-[#B6842D] bg-[#F5EBD8] text-[#8F651C] dark:border-[#E5B869] dark:bg-[#241E14] dark:text-[#E5B869]"
                            : "border-[var(--nv-border)] bg-[var(--nv-surface-nested)] text-[var(--nv-ink-muted)] hover:border-[var(--nv-border-hover)] hover:text-[var(--nv-ink)]"
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Oversized Caloric Energy Readout + Stacked Macro Bar + 4-Item Macro Tiles */}
              <div className="space-y-3.5 border-t border-[var(--nv-border)] pt-4">
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <div className="flex items-baseline gap-1.5 tabular-nums">
                      <span className="text-[42px] leading-none font-semibold tracking-tight text-[var(--nv-ink)] sm:text-[46px]">
                        {calVal}
                      </span>
                      <span className="text-base font-medium text-[var(--nv-ink-muted)]">
                        kcal
                      </span>
                    </div>
                    <p className="mt-1.5 text-[13px] text-[var(--nv-ink-muted)] tabular-nums">
                      {calPct}{ov.dailyCaloriesSuffix}
                    </p>
                  </div>
                  <div className="text-right font-mono text-xs text-[var(--nv-ink-muted)] tabular-nums">
                    About {activeAnalysis.estimatedServingSize.minGrams}–
                    {activeAnalysis.estimatedServingSize.maxGrams}g
                  </div>
                </div>

                {/* Slim Horizontal Stacked Macro Bar */}
                <div className="flex h-2.5 w-full gap-0.5 overflow-hidden rounded-full bg-[var(--nv-track)]">
                  <div
                    style={{ width: `${pWidth}%` }}
                    className="h-full rounded-l-full bg-[#C45B3E] dark:bg-[#E07A5F]"
                    title={`Protein ${pGrams}g`}
                  />
                  <div
                    style={{ width: `${cWidth}%` }}
                    className="h-full bg-[#B9854B] dark:bg-[#D99B66]"
                    title={`Carbs ${cGrams}g`}
                  />
                  <div
                    style={{ width: `${fWidth}%` }}
                    className="h-full bg-[#B6842D] dark:bg-[#E5B869]"
                    title={`Fats ${fGrams}g`}
                  />
                  <div
                    style={{ width: `${fibWidth}%` }}
                    className="h-full rounded-r-full bg-[#7A756C] dark:bg-[#8E8C86]"
                    title={`Fiber ${fibGrams}g`}
                  />
                </div>

                {/* High-Legibility 4-Column Macro Breakdown Strip with Micro Share Bars */}
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 tabular-nums">
                  {[
                    {
                      label: ov.protein,
                      value: `${pGrams}g`,
                      pct: Math.min(100, Math.round((pGrams / (activeProfile.daily_protein_target || 65)) * 100)),
                      dot: "bg-[#C45B3E] dark:bg-[#E07A5F]",
                    },
                    {
                      label: ov.carbs,
                      value: `${cGrams}g`,
                      pct: Math.min(100, Math.round((cGrams / (activeProfile.daily_carbs_target || 260)) * 100)),
                      dot: "bg-[#B9854B] dark:bg-[#D99B66]",
                    },
                    {
                      label: ov.fats,
                      value: `${fGrams}g`,
                      pct: Math.min(100, Math.round((fGrams / (activeProfile.daily_fat_target || 70)) * 100)),
                      dot: "bg-[#B6842D] dark:bg-[#E5B869]",
                    },
                    {
                      label: ov.fiber,
                      value: `${fibGrams}g`,
                      pct: Math.min(100, Math.round((fibGrams / (activeProfile.daily_fiber_target || 32)) * 100)),
                      dot: "bg-[#10B981] dark:bg-[#34D399]",
                    },
                  ].map((m) => (
                    <div
                      key={m.label}
                      className="rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3 py-2"
                    >
                      <div className="flex items-center justify-between gap-1 text-[11px] text-[var(--nv-ink-muted)]">
                        <span className="flex items-center gap-1.5 truncate">
                          <span className={`h-2 w-2 shrink-0 rounded-full ${m.dot}`} />
                          <span>{m.label}</span>
                        </span>
                        <span className="font-mono text-[10px] opacity-80">{m.pct}%</span>
                      </div>
                      <div className="mt-0.5 text-[15px] font-bold text-[var(--nv-ink)]">
                        {m.value}
                      </div>
                      <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-[var(--nv-track)]">
                        <div
                          style={{ width: `${Math.max(8, m.pct)}%` }}
                          className={`h-full rounded-full transition-all duration-500 ${m.dot}`}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Concise Verdict + Label/Freshness Expiry Strip */}
                <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3 py-1.5 text-[11.5px]">
                  <span className="truncate font-medium text-[var(--nv-ink)]">
                    {expiryInfo.labelType === "labelled_packaged" ? ov.packaged : ov.freshFood}:{" "}
                    <span className="text-[var(--nv-ink-muted)]">
                      {expiryInfo.expiryDate || expiryInfo.shelfLifeWindow}
                    </span>
                  </span>
                  <span
                    className={`shrink-0 font-mono text-[10px] font-bold uppercase ${
                      expiryInfo.expiryStatus === "expired_or_spoiled"
                        ? "text-[var(--nv-coral)]"
                        : "text-[var(--nv-gold)]"
                    }`}
                  >
                    {expiryInfo.expiryStatus === "fresh_safe"
                      ? "In Date"
                      : expiryInfo.expiryStatus === "use_soon"
                        ? "Use Soon"
                        : expiryInfo.expiryStatus === "expired_or_spoiled"
                          ? "Expired"
                          : expiryInfo.expiryStatus === "estimated_shelf_life"
                            ? "Fresh Guide"
                            : "Check Pack"}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-0.5 text-[13px] text-[var(--nv-ink-muted)]">
                  <Link
                    href="/safety"
                    className="inline-flex items-center gap-1.5 hover:text-[var(--nv-ink)]"
                  >
                    <ShieldCheck className="h-4 w-4 text-[var(--nv-coral)]" />
                    {ov.checkExpirySwaps}
                  </Link>
                  <Link
                    href={liveScanId ? `/analysis/${liveScanId}` : "/demo"}
                    className="inline-flex items-center gap-1 font-semibold text-[var(--nv-gold)] hover:underline"
                  >
                    {ov.fullDetails}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </article>

          {/* RIGHT MAIN PANEL (62%): Switchable Health Verdict/Benefits/Disease Risks OR Vitamins & Minerals */}
          <div
            className={
              mobileSection === "micros" || mobileSection === "health"
                ? "flex flex-col gap-2.5"
                : "hidden lg:flex lg:flex-col lg:gap-2.5"
            }
          >
            {/* Clean Desktop Toggle Bar: Health, Benefits & Disease Risks <-> Vitamins & Minerals */}
            <div className="hidden items-center justify-between gap-2 rounded-2xl border border-[var(--nv-border)] bg-[var(--nv-surface)] px-4 py-1.5 lg:flex">
              <div className="flex min-w-0 items-center gap-2 text-xs">
                <span
                  className={`inline-flex shrink-0 whitespace-nowrap items-center gap-1 rounded-full px-2.5 py-0.5 font-semibold ${
                    healthScore.isHealthy
                      ? "bg-[#F5EBD8] text-[#8F651C] dark:bg-[#241E14] dark:text-[#E5B869]"
                      : "bg-[#FAEAE5] text-[#A5442A] dark:border-[#E07A5F]/30 dark:bg-[#281916] dark:text-[#E07A5F]"
                  }`}
                >
                  {healthScore.isHealthy ? "Healthy" : "Limit"} •{" "}
                  {healthScore.healthPercentage}%
                </span>
                <span className="truncate text-[var(--nv-ink-muted)]">
                  {healthScore.verdictSummary}
                </span>
              </div>

              <div className="inline-flex shrink-0 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setOverviewRightTab("health");
                    setMobileSection("health");
                  }}
                  className={`rounded-lg px-3 py-1 font-semibold transition-colors ${
                    overviewRightTab === "health"
                      ? "bg-[#059669] text-white dark:bg-[#10B981] dark:text-[#04140E]"
                      : "text-[var(--nv-ink-muted)] hover:text-[var(--nv-ink)]"
                  }`}
                >
                  {ov.tabHealthyBtn}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOverviewRightTab("micros");
                    setMobileSection("micros");
                  }}
                  className={`rounded-lg px-3 py-1 font-semibold transition-colors ${
                    overviewRightTab === "micros"
                      ? "bg-[#059669] text-white dark:bg-[#10B981] dark:text-[#04140E]"
                      : "text-[var(--nv-ink-muted)] hover:text-[var(--nv-ink)]"
                  }`}
                >
                  {ov.tabVitaminsBtn}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOverviewRightTab("dna");
                    setMobileSection("health");
                  }}
                  className={`rounded-lg px-3 py-1 font-semibold transition-colors ${
                    overviewRightTab === "dna"
                      ? "bg-[#B6842D] text-white dark:bg-[#E5B869] dark:text-[#0B0B0D]"
                      : "text-[var(--nv-ink-muted)] hover:text-[var(--nv-ink)]"
                  }`}
                >
                  Food DNA
                </button>
              </div>
            </div>

            {overviewRightTab === "dna" ? (
              <div className="flex-1">
                <FoodDnaCard
                  analysis={activeAnalysis}
                  imageUrl={activeImageUrl}
                  isIllustrativeExample={!liveAnalysis}
                  onAnalysisChange={handleDraftRecalculated}
                  onOpenBodyJourney={() => setHomeTab("anatomy")}
                  compact
                />
              </div>
            ) : overviewRightTab === "health" ? (
              <section
                aria-label="Health Verdict, Benefits and Disease Risks"
                className="nv-card flex flex-1 flex-col justify-between gap-3 p-4 sm:p-5"
              >
                <div className="space-y-3">
                  {/* Radial Health Gauge + Verdict Banner */}
                  <div className="flex flex-col gap-2.5 border-b border-[var(--nv-border)] pb-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                    <div className="flex min-w-0 flex-1 items-center gap-3.5">
                      <div className="relative h-[68px] w-[68px] shrink-0">
                        <svg viewBox="0 0 72 72" className="h-full w-full -rotate-90">
                          <circle
                            cx="36"
                            cy="36"
                            r="29"
                            fill="none"
                            stroke="var(--nv-track)"
                            strokeWidth="6.5"
                          />
                          <circle
                            cx="36"
                            cy="36"
                            r="29"
                            fill="none"
                            stroke={healthScore.isHealthy ? "#22C55E" : "#EF4444"}
                            strokeWidth="6.5"
                            strokeLinecap="round"
                            strokeDasharray={2 * Math.PI * 29}
                            strokeDashoffset={
                              2 *
                              Math.PI *
                              29 *
                              (1 - Math.max(0, Math.min(100, healthScore.healthPercentage)) / 100)
                            }
                            className="transition-[stroke-dashoffset] duration-500 ease-out"
                          />
                        </svg>
                        <div className="absolute inset-0 flex items-center justify-center">
                          <span
                            className={`text-base font-bold tabular-nums ${
                              healthScore.verdictLabel === "Insufficient Information"
                                ? "text-[var(--nv-ink-muted)]"
                                : healthScore.isHealthy
                                  ? "text-[#15803D] dark:text-[#4ADE80]"
                                  : "text-[#B91C1C] dark:text-[#F87171]"
                            }`}
                          >
                            {healthScore.verdictLabel === "Insufficient Information"
                              ? "N/A"
                              : `${healthScore.healthPercentage}%`}
                          </span>
                        </div>
                      </div>

                      <div className="min-w-0">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--nv-ink-muted)]">
                          {ov.isHealthyEyebrow}
                        </div>
                        <h2 className="nv-serif mt-0.5 text-[24px] leading-tight font-normal text-[var(--nv-ink)] sm:text-[26px]">
                          {healthScore.verdictLabel === "Insufficient Information"
                            ? "Insufficient Information"
                            : healthScore.isHealthy
                              ? ov.yesHealthy
                              : ov.limitFood}
                        </h2>
                        <p className="mt-0.5 line-clamp-2 text-[12.5px] text-[var(--nv-ink-muted)]">
                          {healthScore.verdictSummary}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`self-start shrink-0 rounded-full border px-3 py-1 text-xs font-bold sm:self-center ${
                        healthScore.verdictLabel === "Insufficient Information"
                          ? "border-[var(--nv-border)] bg-[var(--nv-surface-nested)] text-[var(--nv-ink-muted)]"
                          : healthScore.isHealthy
                            ? "border-[#22C55E]/40 bg-[#22C55E]/10 text-[#15803D] dark:text-[#86EFAC]"
                            : "border-[#D97706]/40 bg-[#F59E0B]/10 text-[#B45309] dark:text-[#F3CA7A]"
                      }`}
                    >
                      {healthScore.verdictLabel}
                    </span>
                  </div>

                  {/* Transparent Visible Health Score Rules */}
                  <div className="rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3 py-2 text-[10.5px] leading-snug text-[var(--nv-ink-muted)]">
                    <strong className="text-[var(--nv-ink)]">How Score Works:</strong>{" "}
                    {HEALTH_SCORE_RULES_SUMMARY}
                  </div>

                  {/* 2-Column Benefits vs Possible Health / Disease Risks */}
                  <div className="grid gap-3 sm:grid-cols-2">
                    {/* Benefits Column */}
                    <div className="nv-card-nested space-y-2 p-3.5">
                      <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#15803D] dark:text-[#4ADE80]">
                        <CheckCircle2 className="h-4 w-4" />
                        {ov.benefitsTitle}
                      </div>
                      <ul className="space-y-1.5 text-[12px]">
                        {activeAnalysis.potentialBenefits.slice(0, 3).map((b) => (
                          <li key={b.title} className="leading-snug">
                            <span className="font-semibold text-[var(--nv-ink)]">
                              {b.title}:
                            </span>{" "}
                            <span className="text-[var(--nv-ink-muted)]">
                              {b.description}
                            </span>
                          </li>
                        ))}
                        {activeAnalysis.potentialBenefits.length === 0 &&
                          healthScore.keyPositives.map((p) => (
                            <li key={p} className="text-[var(--nv-ink-muted)]">
                              • {p}
                            </li>
                          ))}
                      </ul>
                    </div>

                    {/* Nutrient-Based Considerations (never disease-prediction) */}
                    <div className="nv-card-nested space-y-2 p-3.5">
                      <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#B45309] dark:text-[#F3CA7A]">
                        <AlertTriangle className="h-4 w-4" />
                        Nutrient Balance &amp; Excess Watch
                      </div>
                      <ul className="space-y-1.5 text-[12px]">
                        {(healthScore.potentialDiseaseRisks ?? []).map((risk) => (
                          <li
                            key={risk}
                            className="leading-snug text-[var(--nv-ink-muted)]"
                          >
                            • {risk}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {activeAnalysis.multiAngleScan && (
                    <div className="rounded-xl border border-[#D97706]/35 bg-[#F59E0B]/8 p-3 text-xs space-y-1.5">
                      <div className="flex items-center justify-between gap-2 font-bold text-[#B45309] dark:text-[#F3CA7A]">
                        <span>
                          360° Multi-Angle Check ({activeAnalysis.multiAngleScan.angleCount} sides)
                        </span>
                        <span className="rounded-full border border-current/30 px-2 py-0.5 font-mono text-[10px] uppercase">
                          {activeAnalysis.multiAngleScan.overallSurfaceCondition.replace(/_/g, " ")}
                        </span>
                      </div>
                      {activeAnalysis.multiAngleScan.sideNotes.length > 0 && (
                        <ul className="space-y-0.5 text-[11.5px] text-[var(--nv-ink-muted)]">
                          {activeAnalysis.multiAngleScan.sideNotes.map((note) => (
                            <li key={note}>• {note}</li>
                          ))}
                        </ul>
                      )}
                      <p className="text-[11px] font-medium text-[var(--nv-ink)]">
                        ⚠️ {activeAnalysis.multiAngleScan.internalSpoilageWarning}
                      </p>
                    </div>
                  )}

                  {/* Packet Label Confirmation OR Fresh Cooked-When & Storage Check */}
                  <PacketLabelAndSafetyCard
                    analysis={activeAnalysis}
                    onUpdateAnalysis={handleDraftRecalculated}
                  />

                  {/* Budget-Aware Indian Meal Swaps (Vegetarian / Hostel / Low-Cost — Zero Invented Prices) */}
                  <div className="space-y-2 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] p-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-[var(--nv-gold)]">
                        {language === "hi"
                          ? "भारतीय किफ़ायती विकल्प"
                          : "Smart Indian Meal Additions & Swaps"}
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {(
                          [
                            { id: "all", label: "All" },
                            { id: "vegetarian", label: "Vegetarian" },
                            { id: "hostel", label: "Hostel / No-Cook" },
                            { id: "low_cost", label: "Low-Cost Staple" },
                          ] as const
                        ).map((pill) => (
                          <button
                            key={pill.id}
                            type="button"
                            onClick={() => setSwapFilter(pill.id)}
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                              swapFilter === pill.id
                                ? "border-[#059669] bg-[#059669] text-white dark:border-[#10B981] dark:bg-[#10B981] dark:text-[#04140E]"
                                : "border-[var(--nv-border)] bg-[var(--nv-surface)] text-[var(--nv-ink-muted)] hover:text-[var(--nv-ink)]"
                            }`}
                          >
                            {pill.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid gap-1.5 sm:grid-cols-2">
                      {getFilteredIndianSwaps(activeAnalysis, swapFilter)
                        .slice(0, 2)
                        .map((swap) => (
                          <div
                            key={swap.id}
                            className="rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface)] p-2.5"
                          >
                            <div className="font-semibold text-[var(--nv-ink)]">
                              {swap.name}
                            </div>
                            <p className="mt-0.5 text-[11px] leading-snug text-[var(--nv-ink-muted)]">
                              {swap.actionSummary}
                            </p>
                            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1 text-[10px]">
                              <span className="font-mono font-semibold text-[#059669] dark:text-[#34D399]">
                                {swap.nutritionImpact}
                              </span>
                              <span className="rounded bg-[var(--nv-surface-nested)] px-1.5 py-0.5 text-[var(--nv-ink-muted)]">
                                {swap.guidanceNote}
                              </span>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                </div>

                {/* Footer Tip + Quick Body Map Chips + Switch to Vitamins / 3D Body */}
                <div className="space-y-2.5 border-t border-[var(--nv-border)] pt-3">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="font-semibold text-[var(--nv-ink-muted)]">
                      3D Body Effects:
                    </span>
                    {affectedGoodOrgans.slice(0, 3).map((org) => (
                      <button
                        key={`good-${org}`}
                        type="button"
                        onClick={() => {
                          setSelectedOrgan3d(org);
                          setFocusedMuscle3d(null);
                          setLayerMode3d("combined");
                          setHomeTab("anatomy");
                        }}
                        className="inline-flex items-center gap-1 rounded-full border border-[#22C55E]/35 bg-[#22C55E]/10 px-2 py-0.5 font-semibold text-[#15803D] dark:text-[#86EFAC]"
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-[#22C55E]" />
                        {ORGAN_HUMAN_LABELS[org]} (Good)
                      </button>
                    ))}
                    {affectedHarmfulOrgans.slice(0, 3).map((org) => (
                      <button
                        key={`risk-${org}`}
                        type="button"
                        onClick={() => {
                          setSelectedOrgan3d(org);
                          setFocusedMuscle3d(null);
                          setLayerMode3d("combined");
                          setHomeTab("anatomy");
                        }}
                        className="inline-flex items-center gap-1 rounded-full border border-[#D97706]/35 bg-[#F59E0B]/10 px-2 py-0.5 font-semibold text-[#B45309] dark:text-[#F3CA7A]"
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-[#F59E0B]" />
                        {ORGAN_HUMAN_LABELS[org]} (Moderation Watch)
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[11px] leading-snug text-[var(--nv-ink-muted)]">
                      Guardrail: Photos cannot prove internal safety or diagnose disease; inspect smell &amp; inside before eating.
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setOverviewRightTab("micros");
                          setMobileSection("micros");
                        }}
                        className="rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3 py-1.5 text-xs font-semibold text-[var(--nv-ink)] hover:border-[var(--nv-gold)]"
                      >
                        {ov.viewVitamins}
                      </button>
                      <button
                        type="button"
                        onClick={() => setHomeTab("anatomy")}
                        className="rounded-xl bg-[#059669] px-3.5 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-[#047857] dark:bg-[#10B981] dark:text-[#04140E] dark:hover:bg-[#34D399]"
                      >
                        {ov.see3DBody}
                      </button>
                    </div>
                  </div>
                </div>
              </section>
            ) : (
              <div className="flex-1">
                <MicronutrientShowcase
                  analysis={activeAnalysis}
                  maxItems={6}
                  compactHeader
                  onInspectNutrient={handleInspectNutrientFromRing}
                  onOpen3DBody={() => setHomeTab("anatomy")}
                />
              </div>
            )}
          </div>
          </div>
        </div>
      )}

      {/* VIEW 2: NUTRIVISION BODY JOURNEY (54% STAGE LEFT / 46% EDUCATIONAL PANELS RIGHT) */}
      {homeTab === "anatomy" && (
        <div className="space-y-3.5">
          {/* Header Bar: Journey Identity + Compare Switcher + Quick Scan */}
          <div className="nv-card space-y-3 px-4 py-3.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-[#059669]/35 bg-[#059669]/12 px-2.5 py-0.5 font-mono text-[10.5px] font-bold uppercase tracking-wider text-[#059669] dark:text-[#34D399]">
                    NutriVision Body Journey
                  </span>
                  <span className="truncate text-sm font-bold text-[var(--nv-ink)]">
                    {journeyHeading}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      journeyHealth.isHealthy
                        ? "bg-[#10B981]/15 text-[#15803D] dark:text-[#86EFAC]"
                        : "bg-[#F59E0B]/15 text-[#B45309] dark:text-[#F3CA7A]"
                    }`}
                  >
                    {journeyHealth.isHealthy
                      ? `${journeyHealth.healthPercentage}% Balanced`
                      : `${journeyHealth.healthPercentage}% Moderation`}
                  </span>
                </div>

                {/* Organ System Status Chips (Support vs Moderation Context — never alarmist red heart!) */}
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  {affectedGoodOrgans.map((org) => (
                    <button
                      key={`3d-good-${org}`}
                      type="button"
                      onClick={() => {
                        setSelectedOrgan3d(org);
                        setFocusedMuscle3d(null);
                        setView3d(org === "kidneys" ? "back" : "front");
                      }}
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-semibold transition-colors ${
                        selectedOrgan3d === org
                          ? "border-[#10B981] bg-[#10B981]/20 text-[#15803D] dark:text-[#86EFAC]"
                          : "border-[#10B981]/35 bg-[#10B981]/10 text-[#15803D] hover:border-[#10B981] dark:text-[#86EFAC]"
                      }`}
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
                      {ORGAN_HUMAN_LABELS[org]} (Supports)
                    </button>
                  ))}
                  {affectedHarmfulOrgans.map((org) => (
                    <button
                      key={`3d-mod-${org}`}
                      type="button"
                      onClick={() => {
                        setSelectedOrgan3d(org);
                        setFocusedMuscle3d(null);
                        setLayerMode3d("combined");
                        setView3d(org === "kidneys" ? "back" : "front");
                      }}
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-semibold transition-colors ${
                        selectedOrgan3d === org
                          ? "border-[#F59E0B] bg-[#F59E0B]/20 text-[#B45309] dark:text-[#F3CA7A]"
                          : "border-[#F59E0B]/35 bg-[#F59E0B]/10 text-[#B45309] hover:border-[#F59E0B] dark:text-[#F3CA7A]"
                      }`}
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-[#F59E0B]" />
                      {ORGAN_HUMAN_LABELS[org]} (Moderation)
                    </button>
                  ))}
                </div>
              </div>

              {/* Direct Scan Form inside Body Journey */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (anatomyScanQuery.trim().length >= 2) {
                    setViewingCompareMeal(false);
                    void runLiveAnalyze({ promptText: anatomyScanQuery });
                  }
                }}
                className="flex w-full flex-wrap items-center gap-1.5 lg:w-auto"
              >
                <div className="relative flex flex-1 items-center sm:w-64 lg:flex-none">
                  <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[var(--nv-ink-muted)]" />
                  <input
                    type="text"
                    value={anatomyScanQuery}
                    onChange={(e) => setAnatomyScanQuery(e.target.value)}
                    placeholder={ov.anatomyPlaceholder}
                    aria-label="Scan food directly in Body Journey"
                    className="h-9 w-full rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] pr-9 pl-8 text-xs text-[var(--nv-ink)] placeholder:text-[var(--nv-ink-muted)] outline-none focus:border-[var(--nv-gold)]"
                  />
                  <button
                    type="button"
                    onClick={() => anatomyFileRef.current?.click()}
                    aria-label="Upload meal photo for Body Journey scan"
                    className="absolute right-2 rounded-md p-1 text-[var(--nv-ink-muted)] hover:text-[var(--nv-gold)]"
                  >
                    <Camera className="h-3.5 w-3.5" />
                  </button>
                  <input
                    ref={anatomyFileRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/heic"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      if (f) {
                        setViewingCompareMeal(false);
                        void runLiveAnalyze({ file: f });
                      }
                    }}
                    className="hidden"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isAnalyzing}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#059669] px-3.5 text-xs font-bold text-white shadow-sm hover:bg-[#047857] disabled:opacity-60 dark:bg-[#10B981] dark:text-[#04140E] dark:hover:bg-[#34D399]"
                >
                  {isAnalyzing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                  {ov.anatomyBtn}
                </button>
              </form>
            </div>

            {/* Credibility Strip + Compare Two Meals Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--nv-border)] pt-2.5 text-[11px]">
              <p className="text-[var(--nv-ink-muted)]">
                Educational physiology guide: a single meal shows digestion &amp; nutrient support—never organ damage or disease risk.
              </p>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-semibold text-[var(--nv-ink-muted)]">
                  Compare Meal:
                </span>
                <button
                  type="button"
                  onClick={() => setViewingCompareMeal(false)}
                  className={`rounded-lg border px-2.5 py-1 font-semibold transition-colors ${
                    !viewingCompareMeal
                      ? "border-[#059669] bg-[#059669]/12 text-[#059669] dark:text-[#34D399]"
                      : "border-[var(--nv-border)] bg-[var(--nv-surface-nested)] text-[var(--nv-ink-muted)]"
                  }`}
                >
                  Meal A: {displayHeading.slice(0, 22)} ({activeAnalysis.macros.calories.value} kcal)
                </button>
                <button
                  type="button"
                  onClick={() => setViewingCompareMeal(true)}
                  className={`rounded-lg border px-2.5 py-1 font-semibold transition-colors ${
                    viewingCompareMeal
                      ? "border-[#B6842D] bg-[#F59E0B]/15 text-[#B45309] dark:text-[#E5B869]"
                      : "border-[var(--nv-border)] bg-[var(--nv-surface-nested)] text-[var(--nv-ink-muted)]"
                  }`}
                >
                  Meal B: {shortenDishHeading(journeyCompareMeal.id, journeyCompareMeal.analysis.primaryFood)} ({journeyCompareMeal.analysis.macros.calories.value} kcal)
                </button>
                <select
                  aria-label="Pick second meal to compare on Body Journey"
                  value={journeyCompareMealId}
                  onChange={(e) => {
                    setJourneyCompareMealId(e.target.value);
                    setViewingCompareMeal(true);
                  }}
                  className="h-7 rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-2 text-[11px] font-semibold text-[var(--nv-ink)]"
                >
                  {DEMO_SAMPLE_MEALS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {shortenDishHeading(m.id, m.analysis.primaryFood)}
                    </option>
                  ))}
                </select>
                <span className="rounded-md bg-[var(--nv-surface-nested)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--nv-ink)]">
                  Δ {activeAnalysis.macros.proteinGrams.value - journeyCompareMeal.analysis.macros.proteinGrams.value >= 0 ? "+" : ""}
                  {Math.round((activeAnalysis.macros.proteinGrams.value - journeyCompareMeal.analysis.macros.proteinGrams.value) * 10) / 10}g P
                </span>
              </div>
            </div>
          </div>

          {/* 15-Second Guided Body Journey Player (4 Stages + Exploded Anatomy + Hindi Narration) */}
          <div className="nv-card space-y-3 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#059669] dark:text-[#34D399]">
                  15-Second Guided Body Journey
                </div>
                <h2 className="nv-serif text-xl text-[var(--nv-ink)]">
                  Meal &rarr; Digestive Zoom &rarr; Exploded Layers &rarr; Practical Suggestion
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (storyPlaying) {
                      setStoryPlaying(false);
                      setExplodeLayers3d(false);
                    } else {
                      setExplodeLayers3d(false);
                      setStoryStep(0);
                      setStoryPlaying(true);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#059669] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#047857] dark:bg-[#10B981] dark:text-[#04140E]"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {storyPlaying ? "Pause Journey" : "Start 15s Body Journey"}
                </button>

                <button
                  type="button"
                  onClick={() => setExplodeLayers3d((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                    explodeLayers3d
                      ? "border-[#B6842D] bg-[#F59E0B]/15 text-[#B45309] dark:text-[#E5B869]"
                      : "border-[var(--nv-border)] bg-[var(--nv-surface-nested)] text-[var(--nv-ink)] hover:border-[var(--nv-gold)]"
                  }`}
                >
                  {explodeLayers3d ? "Exploded: ON" : "Explode Layers"}
                </button>

                <button
                  type="button"
                  onClick={() => setHindiNarrationOn((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                    hindiNarrationOn
                      ? "border-[#B6842D] bg-[#F59E0B]/15 text-[#B45309] dark:text-[#E5B869]"
                      : "border-[var(--nv-border)] bg-[var(--nv-surface-nested)] text-[var(--nv-ink)] hover:border-[var(--nv-gold)]"
                  }`}
                >
                  {hindiNarrationOn ? (
                    <Volume2 className="h-3.5 w-3.5" />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5" />
                  )}
                  {hindiNarrationOn ? "हिंदी Audio: ON" : "हिंदी Narration"}
                </button>

                {/* Lightweight 2D vs Full 3D Toggle */}
                <div className="inline-flex rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setInteractive3DOpen(false)}
                    className={`rounded-lg px-2.5 py-1.5 font-semibold transition-colors ${
                      !interactive3DOpen
                        ? "bg-[#059669] text-white dark:bg-[#10B981] dark:text-[#04140E]"
                        : "text-[var(--nv-ink-muted)] hover:text-[var(--nv-ink)]"
                    }`}
                  >
                    2D Lightweight
                  </button>
                  <button
                    type="button"
                    onClick={() => setInteractive3DOpen(true)}
                    className={`rounded-lg px-2.5 py-1.5 font-semibold transition-colors ${
                      interactive3DOpen
                        ? "bg-[#B6842D] text-white dark:bg-[#E5B869] dark:text-[#0B0B0D]"
                        : "text-[var(--nv-ink-muted)] hover:text-[var(--nv-ink)]"
                    }`}
                  >
                    3D Full Atlas
                  </button>
                </div>
              </div>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {journeyStages.map((s) => (
                <button
                  key={s.idx}
                  type="button"
                  onClick={() => {
                    setStoryPlaying(false);
                    setStoryStep(s.idx);
                    if (s.idx === 1) {
                      setSelectedOrgan3d("stomach");
                      setLayerMode3d("combined");
                      setExplodeLayers3d(false);
                    } else if (s.idx === 2) {
                      setSelectedOrgan3d("muscles");
                      setExplodeLayers3d(true);
                    } else {
                      setExplodeLayers3d(false);
                    }
                  }}
                  className={`rounded-xl border p-3 text-left transition-all ${
                    storyStep === s.idx
                      ? "border-[#059669] bg-[#059669]/10 dark:border-[#34D399]"
                      : "border-[var(--nv-border)] bg-[var(--nv-surface-nested)] opacity-85 hover:opacity-100"
                  }`}
                >
                  <div className="font-mono text-[10px] font-bold uppercase text-[#059669] dark:text-[#34D399]">
                    {s.badge}
                  </div>
                  <div className="mt-0.5 text-sm font-bold text-[var(--nv-ink)]">
                    {s.title}
                  </div>
                  <p className="mt-1 line-clamp-3 text-[11.5px] leading-snug text-[var(--nv-ink-muted)]">
                    {s.enCaption}
                  </p>
                </button>
              ))}
            </div>

            {/* Bilingual Synchronized Caption Strip */}
            <div className="rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3.5 py-2.5 text-xs">
              <div className="font-semibold text-[var(--nv-ink)]">
                {activeJourneyStage.enCaption}
              </div>
              <div className="mt-1 text-[11.5px] font-medium text-[#059669] dark:text-[#34D399]">
                हिंदी कैप्शन: {activeJourneyStage.hiCaption}
              </div>
            </div>
          </div>

          <div className="grid items-start gap-4 lg:grid-cols-[54%_1fr]">
          <div className="lg:sticky lg:top-20 space-y-2">
            {interactive3DOpen ? (
              <Anatomy3DViewer
                view={view3d}
                layerMode={layerMode3d}
                onChangeLayerMode={(nextMode) => {
                  setLayerMode3d(nextMode);
                  if (nextMode === "skeleton") {
                    setSelectedOrgan3d("bones");
                    setFocusedMuscle3d(null);
                  } else if (nextMode === "muscles") {
                    setSelectedOrgan3d("muscles");
                    setFocusedMuscle3d(null);
                  }
                }}
                selectedOrgan={selectedOrgan3d}
                focusedMuscleLabel={focusedMuscle3d}
                muscleTone={organTones.muscles}
                organTones={organTones}
                onSelectOrgan={(org, mLabel = null) => {
                  setSelectedOrgan3d(org);
                  setFocusedMuscle3d(mLabel ?? null);
                }}
                onChangeView={setView3d}
                studioStage
                journeyFocus={activeJourneyFocus}
                explodeLayers={explodeLayers3d}
                onToggleExplode={setExplodeLayers3d}
              />
            ) : (
              <BodyJourney2D
                selectedOrgan={selectedOrgan3d}
                organTones={organTones}
                journeyFocus={activeJourneyFocus}
                explodeLayers={explodeLayers3d}
                onToggleExplode={setExplodeLayers3d}
                caption={
                  language === "hi" || hindiNarrationOn
                    ? activeJourneyStage.hiCaption
                    : activeJourneyStage.enCaption
                }
                onSelectOrgan={(org, mLabel = null) => {
                  setSelectedOrgan3d(org);
                  setFocusedMuscle3d(mLabel ?? null);
                }}
              />
            )}
            <div className="flex items-center justify-between px-1 text-[10.5px] text-[var(--nv-ink-muted)]">
              <span>
                {interactive3DOpen
                  ? "Interactive 3D Atlas active • Drag to orbit"
                  : "Fast 0 MB 2D Mode • Switch to 3D Full Atlas anytime"}
              </span>
              <span>Roadmap: WebXR AR Mode after telemetry check</span>
            </div>
          </div>

          <div className="space-y-4">
            {/* Tap an Organ: Normal Physiology + Food Education + Recommended Foods */}
            <div className="nv-card space-y-3.5 p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Utensils className="h-5 w-5 text-[var(--nv-gold)]" />
                  <h2 className="nv-serif text-[24px] font-normal leading-tight text-[var(--nv-ink)]">
                    {anatomyDiet.heading}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setHomeTab("overview")}
                  className="text-[13px] font-medium text-[var(--nv-ink-muted)] hover:text-[var(--nv-gold)]"
                >
                  ← Back to Overview
                </button>
              </div>

              {/* Organ Selector Pills */}
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: "stomach", label: "Stomach" },
                    { id: "intestines", label: "Gut / Intestines" },
                    { id: "muscles", label: "Muscles" },
                    { id: "heart", label: "Heart" },
                    { id: "liver", label: "Liver" },
                    { id: "bones", label: "Bones" },
                    { id: "brain", label: "Brain" },
                    { id: "kidneys", label: "Kidneys" },
                  ] as const
                ).map((part) => {
                  const active = selectedOrgan3d === part.id;
                  return (
                    <button
                      key={part.id}
                      type="button"
                      onClick={() => {
                        setSelectedOrgan3d(part.id);
                        setFocusedMuscle3d(null);
                        if (part.id === "bones") setLayerMode3d("skeleton");
                        else if (part.id === "muscles") setLayerMode3d("muscles");
                        else setLayerMode3d("combined");
                      }}
                      className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                        active
                          ? "border-[#B6842D] bg-[#F5EBD8] text-[#8F651C] dark:border-[#E5B869] dark:bg-[#241E14] dark:text-[#E5B869]"
                          : "border-[var(--nv-border)] bg-[var(--nv-surface-nested)] text-[var(--nv-ink-muted)] hover:text-[var(--nv-ink)]"
                      }`}
                    >
                      {part.label}
                    </button>
                  );
                })}
                {focusedMuscle3d && (
                  <span className="rounded-full border border-[#C45B3E]/35 bg-[#FAEAE5] px-2.5 py-1 text-[11px] font-semibold text-[#A5442A] dark:border-[#E07A5F]/30 dark:bg-[#281916] dark:text-[#E07A5F]">
                    {focusedMuscle3d.replace(/^Bone:\s*/i, "")}
                  </span>
                )}
              </div>

              {/* Normal Function & Food Education Box */}
              <div className="grid gap-2.5 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] p-3 text-xs sm:grid-cols-2">
                <div>
                  <div className="font-bold text-[#059669] dark:text-[#34D399]">
                    Normal Organ Function
                  </div>
                  <p className="mt-1 leading-relaxed text-[var(--nv-ink-muted)]">
                    {anatomyDiet.normalFunction}
                  </p>
                </div>
                <div>
                  <div className="font-bold text-[var(--nv-gold)]">
                    How Food Relates to It
                  </div>
                  <p className="mt-1 leading-relaxed text-[var(--nv-ink-muted)]">
                    {anatomyDiet.foodEducation}
                  </p>
                </div>
              </div>

              {/* Recommended Foods Grid */}
              <div className="grid gap-2.5 sm:grid-cols-2">
                {anatomyDiet.foodsToEat.map((food) => (
                  <div
                    key={food.name}
                    className="nv-card-nested flex flex-col justify-between gap-1 px-3.5 py-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[13px] font-semibold text-[var(--nv-ink)]">
                        {food.name}
                      </span>
                      <span className="shrink-0 rounded-full border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2 py-0.5 text-[10px] font-semibold text-[var(--nv-gold)]">
                        {food.keyNutrient}
                      </span>
                    </div>
                    <p className="text-[11.5px] leading-snug text-[var(--nv-ink-muted)]">
                      {food.benefit}
                    </p>
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3 py-2 text-[12px] text-[var(--nv-ink-muted)]">
                <strong className="font-semibold text-[var(--nv-gold)]">Daily Tip:</strong>{" "}
                {anatomyDiet.dailyTip}
              </div>
            </div>

            {/* Tap a Nutrient: Foods Containing It + Body Functions */}
            <div className="nv-card space-y-4 p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <h2 className="nv-serif text-[24px] font-normal leading-tight text-[var(--nv-ink)]">
                  Tap a Nutrient: Foods &amp; Functions
                </h2>
              </div>

              <div className="flex flex-wrap gap-2">
                {nutrientImpacts.map((item) => {
                  const active = item.id === activeNutrientImpact.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectNutrientImpact(item)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[13px] font-semibold transition-colors ${
                        active
                          ? "border-[#B6842D] bg-[#F5EBD8] text-[#8F651C] dark:border-[#E5B869] dark:bg-[#241E14] dark:text-[#E5B869]"
                          : "border-[var(--nv-border)] bg-[var(--nv-surface-nested)] text-[var(--nv-ink-muted)] hover:border-[var(--nv-border-hover)] hover:text-[var(--nv-ink)]"
                      }`}
                    >
                      <span className="font-mono text-xs opacity-80">
                        {item.symbol}
                      </span>
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>

              {activeNutrientImpact && (
                <div className="space-y-3 border-t border-[var(--nv-border)] pt-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-[15px] font-semibold text-[var(--nv-ink)] tabular-nums">
                      {activeNutrientImpact.label} •{" "}
                      <span className="font-mono text-[13px] font-medium text-[var(--nv-ink-muted)]">
                        {activeNutrientImpact.amountText}
                      </span>
                    </div>
                    <span
                      className={`rounded-full border px-3 py-0.5 text-xs font-medium ${
                        activeNutrientImpact.isGold
                          ? "border-[#B6842D]/30 bg-[#F5EBD8] text-[#8F651C] dark:border-[#E5B869]/25 dark:bg-[#241E14] dark:text-[#E5B869]"
                          : "border-[#C45B3E]/30 bg-[#FAEAE5] text-[#A5442A] dark:border-[#E07A5F]/25 dark:bg-[#281916] dark:text-[#E07A5F]"
                      }`}
                    >
                      {activeNutrientImpact.isGold ? "Primary" : "Mineral"}
                    </span>
                  </div>

                  {/* Body Functions Progress Bars */}
                  <div className="space-y-2">
                    {activeNutrientImpact.targetAreas.map((area) => (
                      <div
                        key={area.name}
                        className="grid grid-cols-12 items-center gap-3"
                      >
                        <span className="col-span-6 truncate text-[13px] text-[var(--nv-ink)]">
                          • {area.name}
                        </span>
                        <div className="col-span-6 grid grid-cols-6 gap-1.5">
                          {[0, 1, 2, 3, 4, 5].map((i) => (
                            <span
                              key={i}
                              className={`h-2 rounded-full ${
                                i < area.segments
                                  ? activeNutrientImpact.isGold
                                    ? "bg-[#B6842D] dark:bg-[#E5B869]"
                                    : "bg-[#C45B3E] dark:bg-[#E07A5F]"
                                  : "bg-[var(--nv-track)]"
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Indian Foods Containing This Nutrient + Normal Functions */}
                  <div className="space-y-2 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] p-3 text-xs">
                    <div className="font-semibold text-[var(--nv-ink)]">
                      Indian Foods Rich in {activeNutrientGuide.label}:
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {activeNutrientGuide.indianFoods.map((foodName) => (
                        <span
                          key={foodName}
                          className="rounded-full border border-[#059669]/30 bg-[#059669]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#059669] dark:text-[#34D399]"
                        >
                          {foodName}
                        </span>
                      ))}
                    </div>
                    <p className="text-[11px] leading-snug text-[var(--nv-ink-muted)]">
                      {activeNutrientGuide.absorptionNote}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Active Organ Insights for Current Meal */}
            <div className="nv-card p-5 sm:p-6">
              <h3 className="nv-serif text-2xl font-normal text-[var(--nv-ink)]">
                How This Meal Connects to Your Body
              </h3>
              <div className="mt-2.5 divide-y divide-[var(--nv-border)]">
                {journeyAnalysis.bodyImpact.slice(0, 4).map((bi) => {
                  const isSelected = selectedOrgan3d === bi.organId;
                  const isAmberMod = bi.category === "risks";
                  const badgeLabel = isAmberMod
                    ? "Moderation Watch"
                    : bi.organId === "bones"
                      ? "Bone Strength"
                      : bi.organId === "muscles"
                        ? "Main Benefit"
                        : "Body Support";

                  return (
                    <button
                      key={`${bi.organId}-${bi.headline}`}
                      type="button"
                      onClick={() => {
                        setSelectedOrgan3d(bi.organId);
                        setFocusedMuscle3d(null);
                        setView3d(bi.organId === "kidneys" ? "back" : "front");
                      }}
                      className={`flex w-full items-start justify-between gap-3 py-3 text-left transition-opacity ${
                        isSelected ? "opacity-100" : "opacity-85 hover:opacity-100"
                      }`}
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="text-[14px] font-semibold text-[var(--nv-ink)]">
                          {bi.headline}
                        </div>
                        <p className="text-[13px] leading-relaxed text-[var(--nv-ink-muted)]">
                          {bi.explanation}
                        </p>
                      </div>
                      <span
                        className={`mt-0.5 shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                          isAmberMod
                            ? "border-[#D97706]/30 bg-[#F59E0B]/12 text-[#B45309] dark:text-[#F3CA7A]"
                            : "border-[#059669]/30 bg-[#059669]/12 text-[#059669] dark:text-[#34D399]"
                        }`}
                      >
                        {badgeLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          </div>
        </div>
      )}

      {/* VIEW 3: COMPARE MEALS */}
      {homeTab === "compare" && (
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="nv-card space-y-4 p-5 lg:col-span-7">
            <div className="flex items-center justify-between gap-2">
              <h2 className="nv-serif flex items-center gap-2 text-2xl font-normal text-[var(--nv-ink)]">
                <GitCompareArrows className="h-5 w-5 text-[var(--nv-gold)]" />
                Side-by-Side Meal Comparison
              </h2>
              <Link
                href="/compare"
                className="text-xs font-semibold text-[var(--nv-gold)] hover:underline"
              >
                Open Full Compare →
              </Link>
            </div>

            <form onSubmit={handleQuickCompare} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  value={compareA}
                  onChange={(e) => setCompareA(e.target.value)}
                  aria-label="Meal Option A"
                  className="rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3.5 py-2.5 text-xs text-[var(--nv-ink)] outline-none focus:border-[var(--nv-gold)]"
                />
                <input
                  type="text"
                  value={compareB}
                  onChange={(e) => setCompareB(e.target.value)}
                  aria-label="Meal Option B"
                  className="rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3.5 py-2.5 text-xs text-[var(--nv-ink)] outline-none focus:border-[var(--nv-gold)]"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {[
                  ["Paneer Tikka & Dal Thali", "Rajma Chawal with Onion Salad"],
                  ["Masala Dosa with Sambar", "3 Steamed Idlis with Sambar & Chutney"],
                  ["2 Moong Dal Chillas & Dahi", "2 Boiled Eggs & Multigrain Toast"],
                ].map(([a, b]) => (
                  <button
                    key={`${a}-${b}`}
                    type="button"
                    onClick={() => {
                      setCompareA(a);
                      setCompareB(b);
                    }}
                    className="rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-2.5 py-1 text-[11px] font-medium text-[var(--nv-ink-muted)] hover:border-[var(--nv-gold)] hover:text-[var(--nv-ink)]"
                  >
                    {a.split(" with")[0]} vs. {b.split(" with")[0]}
                  </button>
                ))}
              </div>

              <button
                type="submit"
                disabled={compareLoading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#B6842D] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#9E7122] disabled:opacity-55 dark:bg-[#E5B869] dark:text-[#0B0B0D] dark:hover:bg-[#ECC67F]"
              >
                {compareLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <GitCompareArrows className="h-3.5 w-3.5" />
                )}
                {compareLoading ? "Comparing…" : "Compare Option A vs. Option B"}
              </button>
            </form>

            {compareError && (
              <p className="rounded-xl bg-[var(--nv-danger-bg)] px-3.5 py-2 text-xs text-[var(--nv-danger-ink)]">
                {compareError}
              </p>
            )}

            {compareResult && (
              <div className="space-y-3 rounded-xl border border-[#B6842D]/35 bg-[var(--nv-gold-soft)] p-4 text-xs dark:border-[#E5B869]/30">
                <div className="font-semibold text-[var(--nv-ink)]">
                  Best Match:{" "}
                  {compareResult.goalMatch.winner === "foodA"
                    ? compareResult.foodA.name
                    : compareResult.goalMatch.winner === "foodB"
                      ? compareResult.foodB.name
                      : "Balanced"}
                </div>
                <p className="text-[var(--nv-ink-muted)]">
                  {compareResult.goalMatch.rationale}
                </p>
                <div className="grid grid-cols-2 gap-2.5 font-mono text-[11px] tabular-nums">
                  <div className="rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface)] p-3">
                    <strong className="text-[var(--nv-ink)]">
                      {compareResult.foodA.name}
                    </strong>
                    <div className="mt-1 text-[var(--nv-ink-muted)]">
                      {compareResult.foodA.calories} kcal •{" "}
                      {compareResult.foodA.proteinGrams}g P
                    </div>
                  </div>
                  <div className="rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface)] p-3">
                    <strong className="text-[var(--nv-ink)]">
                      {compareResult.foodB.name}
                    </strong>
                    <div className="mt-1 text-[var(--nv-ink-muted)]">
                      {compareResult.foodB.calories} kcal •{" "}
                      {compareResult.foodB.proteinGrams}g P
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="nv-card space-y-3 p-5 lg:col-span-5">
            <h3 className="nv-serif flex items-center gap-2 text-xl font-normal text-[var(--nv-ink)]">
              <CheckCircle2 className="h-4 w-4 text-[var(--nv-gold)]" />
              Smarter Alternatives &amp; Benefits
            </h3>
            {activeAnalysis.potentialBenefits.slice(0, 2).map((b) => (
              <div key={b.title} className="nv-card-nested p-3.5 text-xs">
                <div className="font-semibold text-[var(--nv-ink)]">{b.title}</div>
                <p className="mt-1 leading-relaxed text-[var(--nv-ink-muted)]">
                  {b.description}
                </p>
              </div>
            ))}
            {activeAnalysis.smartAlternatives[0] && (
              <div className="rounded-xl border border-[#B6842D]/30 bg-[var(--nv-gold-soft)] p-3.5 text-xs dark:border-[#E5B869]/25">
                <div className="font-semibold text-[var(--nv-gold)]">
                  Swap Suggestion: {activeAnalysis.smartAlternatives[0].name}
                </div>
                <p className="mt-1 text-[var(--nv-ink-muted)]">
                  {activeAnalysis.smartAlternatives[0].calorieDeltaNote} •{" "}
                  {activeAnalysis.smartAlternatives[0].proteinDeltaNote}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* VIEW 4: NUTRITION Q&A + STORAGE & SAFETY */}
      {homeTab === "qa" && (
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="nv-card flex flex-col justify-between space-y-4 p-5 lg:col-span-7">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h2 className="nv-serif flex items-center gap-2 text-2xl font-normal text-[var(--nv-ink)]">
                  <Bot className="h-5 w-5 text-[var(--nv-gold)]" />
                  Nutrition Q&amp;A — {displayHeading}
                </h2>
                <Link
                  href="/chat?demo=1"
                  className="text-xs font-semibold text-[var(--nv-gold)] hover:underline"
                >
                  Open Full Chat →
                </Link>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {[
                  "Explain the nutritional balance of this meal in simple terms.",
                  "How can I raise protein without adding excess fat?",
                  "How long can leftovers stay safe in the fridge?",
                ].map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void handleQuickChat(q)}
                    className="rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3 py-1.5 text-left text-xs font-medium text-[var(--nv-ink)] hover:border-[var(--nv-gold)]"
                  >
                    {q}
                  </button>
                ))}
              </div>

              {chatError && (
                <p className="mt-3 rounded-xl bg-[var(--nv-danger-bg)] px-3.5 py-2 text-xs text-[var(--nv-danger-ink)]">
                  {chatError}
                </p>
              )}

              {chatReply && (
                <div className="mt-3 max-h-56 overflow-y-auto rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] p-3.5 text-xs leading-relaxed whitespace-pre-wrap text-[var(--nv-ink)]">
                  {chatReply}
                </div>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleQuickChat(chatQuestion);
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={chatQuestion}
                onChange={(e) => setChatQuestion(e.target.value)}
                placeholder="Ask any nutrition, portion, or food safety question..."
                className="flex-1 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3.5 py-2.5 text-xs text-[var(--nv-ink)] outline-none focus:border-[var(--nv-gold)]"
              />
              <button
                type="submit"
                disabled={chatLoading || !chatQuestion.trim()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#B6842D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#9E7122] disabled:opacity-50 dark:bg-[#E5B869] dark:text-[#0B0B0D] dark:hover:bg-[#ECC67F]"
              >
                {chatLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                Ask
              </button>
            </form>
          </div>

          <div className="nv-card space-y-3 p-5 lg:col-span-5">
            <h3 className="nv-serif flex items-center gap-2 text-xl font-normal text-[var(--nv-ink)]">
              <ThermometerSnowflake className="h-4 w-4 text-[var(--nv-gold)]" />
              Storage &amp; Food Safety
            </h3>
            <div className="nv-card-nested space-y-2 p-3.5 text-xs text-[var(--nv-ink-muted)]">
              <p>
                <strong className="text-[var(--nv-ink)]">Room Temp:</strong>{" "}
                {activeAnalysis.storageRecommendations.roomTemp}
              </p>
              <p>
                <strong className="text-[var(--nv-ink)]">Fridge:</strong>{" "}
                {activeAnalysis.storageRecommendations.refrigeration}
              </p>
            </div>
            <div className="rounded-xl border border-[#C45B3E]/30 bg-[#FAEAE5] p-3.5 text-xs dark:border-[#E07A5F]/25 dark:bg-[#281916]">
              <div className="flex items-center gap-1.5 font-semibold text-[#A5442A] dark:text-[#E07A5F]">
                <AlertTriangle className="h-3.5 w-3.5" />
                Cannot Detect From Photo
              </div>
              <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[var(--nv-ink)]">
                {activeAnalysis.foodSafety.cannotDetectFromPhoto.slice(0, 2).map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
            <div className="nv-card-nested p-3.5 text-xs">
              <div className="font-semibold text-[var(--nv-ink)]">
                {activeAnalysis.knowledgeCard.title}
              </div>
              <p className="mt-1 leading-relaxed text-[var(--nv-ink-muted)]">
                {activeAnalysis.knowledgeCard.fact}
              </p>
            </div>
          </div>
        </div>
      )}

      <ShareCardModal
        open={shareModalOpen}
        onClose={() => setShareModalOpen(false)}
        analysis={activeAnalysis}
        imageUrl={activeImageUrl}
        onShareFeedback={(msg) => showQuickToast(msg)}
      />
    </div>
  );
}
