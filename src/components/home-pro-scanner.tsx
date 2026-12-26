"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Camera,
  HeartPulse,
  Loader2,
  Mic,
  MicOff,
  RotateCcw,
  ScanLine,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  Video,
  X,
} from "lucide-react";
import { DEMO_SAMPLE_MEALS } from "@/lib/demo-data";
import {
  prepareFoodImageForUpload,
  validateFoodImageFile,
} from "@/lib/image-utils";
import { saveFoodScan } from "@/lib/data-store";
import {
  addStoredScan,
  getStoredProfile,
  getStoredScans,
  getTodayScansSummary,
  saveDraftScan,
  type StoredFoodScan,
} from "@/lib/local-store";
import {
  buildDailyCoachBrief,
  type DailyCoachBrief,
} from "@/lib/daily-coach";
import {
  buildFoodAnalysisFromRecipe,
  getKitchenRecipes,
  incrementKitchenRecipeUse,
  type FamilyRecipe,
} from "@/lib/kitchen-memory";
import { useVoiceDishInput } from "@/lib/use-voice-input";
import { useWorkspace } from "@/components/workspace-context";
import { useLanguage } from "@/components/language-provider";
import type { FoodAnalysisResult, MealType } from "@/types/nutrition";

const ANGLE_SLOT_LABELS = ["Front Side", "Opposite Side", "Stem / Bottom"] as const;

interface CapturedAngle {
  file: File;
  previewUrl: string;
  label: string;
}

const MEAL_PILLS: Array<{ id: "breakfast" | "lunch" | "dinner" | "snack"; label: string }> = [
  { id: "breakfast", label: "Breakfast" },
  { id: "lunch", label: "Lunch" },
  { id: "dinner", label: "Dinner" },
  { id: "snack", label: "Snack" },
];

const STAGE_LABELS: Record<string, string> = {
  uploading: "Preparing image & nutrition request…",
  identifying: "Identifying plate items & portion cues…",
  nutrition: "Estimating calories, macros & micronutrients…",
  insights: "Mapping active muscles & organ targets…",
  preparing: "Opening detailed Meal Overview…",
};

export function HomeProScanner() {
  const router = useRouter();
  const { setIsAnalyzing, registerHandlers, setSearchQuery } = useWorkspace();
  const { language, copy } = useLanguage();
  const sc = copy.scanner;

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const analyzingRef = useRef(false);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [scanMode, setScanMode] = useState<"standard" | "packet_label" | "produce_360">(
    "standard"
  );
  const [angleShots, setAngleShots] = useState<Array<CapturedAngle | null>>([
    null,
    null,
    null,
  ]);
  const [activeAngleIdx, setActiveAngleIdx] = useState(0);
  const [cameraOpen, setCameraOpen] = useState(false);

  const [description, setDescription] = useState("");
  const [mealType, setMealType] = useState<MealType>("lunch");
  const [gramsHint, setGramsHint] = useState("");
  const [stageText, setStageText] = useState<string | null>(null);
  const [localAnalyzing, setLocalAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [repeatNotice, setRepeatNotice] = useState<string | null>(null);
  const [kitchenRecipes, setKitchenRecipes] = useState<FamilyRecipe[]>([]);
  const [coachBrief, setCoachBrief] = useState<DailyCoachBrief | null>(null);
  const [todaySummary, setTodaySummary] = useState<{
    count: number;
    calories: number;
    latestScans: StoredFoodScan[];
  }>({ count: 0, calories: 0, latestScans: [] });

  useEffect(() => {
    try {
      const summary = getTodayScansSummary();
      const allScans = getStoredScans();
      const prof = getStoredProfile();
      const brief = buildDailyCoachBrief({ profile: prof, scans: allScans });
      const recipes = getKitchenRecipes();
      const qParam =
        typeof window !== "undefined"
          ? new URLSearchParams(window.location.search).get("q")
          : null;
      queueMicrotask(() => {
        setTodaySummary(summary);
        setCoachBrief(brief);
        setKitchenRecipes(recipes);
        if (qParam && qParam.trim()) {
          setDescription(qParam.trim());
        }
      });
    } catch {
      // Ignore storage read error
    }
  }, []);

  const lastScan =
    todaySummary.latestScans[0]?.id && todaySummary.latestScans[0]?.primary_food
      ? {
          id: todaySummary.latestScans[0].id,
          title: todaySummary.latestScans[0].primary_food,
        }
      : null;

  const {
    supported: voiceSupported,
    listening: voiceListening,
    toggleListening: toggleVoice,
  } = useVoiceDishInput(
    (spoken) => {
      setDescription(spoken);
      setSearchQuery(spoken);
    },
    language === "hi" ? "hi-IN" : "en-IN"
  );

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  }, []);

  // Warm-prefetch only lightweight /overview route; keep 8.25MB 3D GLB strictly on-demand!
  useEffect(() => {
    router.prefetch("/overview");
  }, [router]);
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const acceptFile = useCallback(
    (file: File) => {
      setError(null);
      const err = validateFoodImageFile(file);
      if (err) {
        setError(err);
        return;
      }
      if (scanMode === "produce_360") {
        const nextUrl = URL.createObjectURL(file);
        setAngleShots((prev) => {
          const copy = [...prev];
          const old = copy[activeAngleIdx];
          if (old) URL.revokeObjectURL(old.previewUrl);
          copy[activeAngleIdx] = {
            file,
            previewUrl: nextUrl,
            label: ANGLE_SLOT_LABELS[activeAngleIdx] ?? `Side ${activeAngleIdx + 1}`,
          };
          const nextEmpty = copy.findIndex((s, i) => i > activeAngleIdx && s === null);
          if (nextEmpty !== -1) setActiveAngleIdx(nextEmpty);
          return copy;
        });
        return;
      }
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    },
    [previewUrl, scanMode, activeAngleIdx]
  );

  const handleRepeatMeal = (scan: StoredFoodScan) => {
    const newId = crypto.randomUUID();
    const nowIso = new Date().toISOString();
    addStoredScan({
      ...scan,
      id: newId,
      meal_type: mealType,
      confirmed: true,
      created_at: nowIso,
    });
    void saveFoodScan({
      id: newId,
      analysis: scan.analysis,
      mealType,
      thumbnailDataUrl: scan.image_data_url ?? null,
      uploadFile: null,
    }).catch(() => {});
    setTodaySummary(getTodayScansSummary());
    setCoachBrief(buildDailyCoachBrief({ profile: getStoredProfile(), scans: getStoredScans() }));
    setRepeatNotice(
      language === "hi"
        ? `आज के लॉग में जोड़ा गया: ${scan.primary_food}`
        : `Logged again for today: ${scan.primary_food}`
    );
    setTimeout(() => setRepeatNotice(null), 3500);
  };

  const handleOneTapKitchenRecipe = (recipe: FamilyRecipe) => {
    const analysis = buildFoodAnalysisFromRecipe(recipe);
    const id = crypto.randomUUID();
    addStoredScan({
      id,
      primary_food: recipe.name,
      serving_description: analysis.estimatedServingSize.description,
      serving_grams_estimate: recipe.totalGrams,
      confidence_score: 96,
      meal_type: mealType,
      image_data_url: null,
      created_at: new Date().toISOString(),
      confirmed: true,
      analysis,
    });
    void saveFoodScan({
      id,
      analysis,
      mealType,
      thumbnailDataUrl: null,
      uploadFile: null,
    }).catch(() => {});
    setKitchenRecipes(incrementKitchenRecipeUse(recipe.id));
    setTodaySummary(getTodayScansSummary());
    setCoachBrief(buildDailyCoachBrief({ profile: getStoredProfile(), scans: getStoredScans() }));
    setRepeatNotice(`Logged "${recipe.name}" (+${recipe.calories} kcal) from My Kitchen ✓`);
    setTimeout(() => setRepeatNotice(null), 3500);
  };

  const runAnalysis = useCallback(
    async (opts?: { fileOverride?: File; textOverride?: string }) => {
      if (analyzingRef.current) return;
      const multiFiles =
        scanMode === "produce_360" && !opts?.fileOverride
          ? angleShots.filter((s): s is CapturedAngle => s !== null)
          : [];
      const targetFile = opts?.fileOverride ?? selectedFile;
      const targetText = (opts?.textOverride ?? description).trim();

      if (!targetFile && multiFiles.length === 0 && targetText.length < 2) {
        setError(
          scanMode === "produce_360"
            ? "Capture at least Front & Opposite Side photos of the fruit/food."
            : "Snap or upload a meal photo, or describe a dish to scan."
        );
        return;
      }

      analyzingRef.current = true;
      setLocalAnalyzing(true);
      setIsAnalyzing(true);
      setError(null);
      setStageText(STAGE_LABELS.uploading);

      try {
        const localProfile = getStoredProfile();
        const fd = new FormData();
        let primaryThumb: string | null = null;

        if (multiFiles.length > 0) {
          for (let i = 0; i < multiFiles.length; i++) {
            const shot = multiFiles[i];
            const preparedShot = await prepareFoodImageForUpload(shot.file);
            fd.append("image", preparedShot.uploadFile);
            fd.append("angleLabel", shot.label);
            if (i === 0) primaryThumb = preparedShot.thumbnailDataUrl;
          }
          fd.append("scanMode", "produce_360");
        } else if (targetFile) {
          const prepared = await prepareFoodImageForUpload(targetFile);
          fd.append("image", prepared.uploadFile);
          fd.append(
            "scanMode",
            scanMode === "packet_label" ? "packet_label" : "standard"
          );
          primaryThumb = prepared.thumbnailDataUrl;
        } else {
          fd.append("scanMode", scanMode);
        }

        if (targetText) fd.append("foodCorrection", targetText);
        if (gramsHint.trim()) {
          fd.append("servingGramsCorrection", gramsHint.trim());
        }
        fd.append("mealType", mealType);
        fd.append("language", language);
        fd.append("stream", "1");
        fd.append("profileJson", JSON.stringify(localProfile));

        const res = await fetch("/api/analyze-food", {
          method: "POST",
          headers: { Accept: "application/x-ndjson" },
          body: fd,
        });

        if (!res.ok) {
          const errJson = await res.json().catch(() => ({}));
          setError(
            (errJson as { error?: string }).error ||
              `Scan failed (${res.status}). Please retry.`
          );
          return;
        }

        const ctype = res.headers.get("content-type") || "";
        let analyzed: FoodAnalysisResult | null = null;
        let resolvedScanId: string | null = null;
        let resolvedModel: string | undefined;

        if (!ctype.includes("application/x-ndjson") || !res.body) {
          const json = await res.json();
          analyzed = json.analysis as FoodAnalysisResult;
          resolvedScanId = (json.scanId as string) || crypto.randomUUID();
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
                stage?: string;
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
              if (evt.stage && STAGE_LABELS[evt.stage]) {
                setStageText(STAGE_LABELS[evt.stage]);
              }
              if (evt.type === "complete" && evt.analysis) {
                analyzed = evt.analysis;
                resolvedScanId = evt.scanId || crypto.randomUUID();
                resolvedModel = evt.modelUsed;
              } else if (evt.type === "error") {
                setError(evt.error || "Unable to analyze meal. Please retry.");
                return;
              }
            }
          }
        }

        if (!analyzed) {
          setError("Could not complete nutrition analysis. Please try again.");
          return;
        }

        setStageText(STAGE_LABELS.preparing);
        const finalId = resolvedScanId ?? crypto.randomUUID();

        // Stage as Draft first so user can edit thali portions/oil & confirm before logging!
        saveDraftScan({
          id: finalId,
          meal_type: mealType,
          image_data_url: primaryThumb,
          created_at: new Date().toISOString(),
          model_used: resolvedModel,
          analysis: analyzed,
        });

        router.push(`/overview?draft=1`);
      } catch {
        setError("Network or server error during scan. Please retry.");
      } finally {
        analyzingRef.current = false;
        setLocalAnalyzing(false);
        setIsAnalyzing(false);
        setStageText(null);
      }
    },
    [
      selectedFile,
      angleShots,
      scanMode,
      description,
      gramsHint,
      mealType,
      language,
      setIsAnalyzing,
      router,
    ]
  );

  // Connect global topbar search/camera directly to this scanner when on /
  useEffect(() => {
    registerHandlers({
      onSubmitSearch: (query) => {
        setDescription(query);
        void runAnalysis({ textOverride: query });
      },
      onUploadFile: (file) => {
        acceptFile(file);
        void runAnalysis({ fileOverride: file });
      },
    });
    return () => registerHandlers(null);
  }, [registerHandlers, acceptFile, runAnalysis]);

  const openCamera = async () => {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("Live camera unavailable in this browser. Upload a photo instead.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 60);
    } catch {
      setError("Camera access denied. Choose a meal image or type a dish.");
    }
  };

  const captureFromCamera = () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const captured = new File([blob], `meal-capture-${Date.now()}.jpg`, {
          type: "image/jpeg",
        });
        if (scanMode === "produce_360") {
          acceptFile(captured);
          // Stay in camera or close only when 2+ shots captured so user can flip fruit cleanly
          const filledCount =
            angleShots.filter((s, idx) => s !== null || idx === activeAngleIdx).length;
          if (filledCount >= 3) {
            stopCamera();
          }
          return;
        }
        acceptFile(captured);
        stopCamera();
        void runAnalysis({ fileOverride: captured });
      },
      "image/jpeg",
      0.88
    );
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (f) acceptFile(f);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const f = e.dataTransfer.files?.[0];
    if (f) acceptFile(f);
  };

  const captured360Count = angleShots.filter(Boolean).length;
  const canAnalyze =
    Boolean(selectedFile) || captured360Count > 0 || description.trim().length >= 2;

  return (
    <div className="mx-auto flex h-full max-w-[1400px] flex-col px-3.5 pt-3 pb-4 lg:overflow-hidden min-[960px]:px-6 min-[960px]:pt-1 min-[960px]:pb-4">
      {/* Main Optical Scanner Grid */}
      <div className="flex min-h-0 flex-1 flex-col gap-3.5 lg:grid lg:grid-cols-[minmax(0,55%)_minmax(0,1fr)] lg:gap-4">
        {/* LEFT / TOP: Flagship Optical Camera Stage */}
        <section
          className={`nv-card relative flex flex-col justify-between overflow-hidden p-3.5 sm:p-5 ${
            cameraOpen || previewUrl ? "min-h-[380px] lg:min-h-0" : "min-h-[300px] lg:min-h-0"
          }`}
        >
          {/* HUD Top Row */}
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-2.5 py-1">
                <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-[#10B981]" />
                <span className="font-mono text-[10px] font-bold tracking-wider uppercase text-[var(--nv-ink)]">
                  {sc.lensBadge}
                </span>
              </div>

              <div className="inline-flex rounded-full border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setScanMode("standard")}
                  className={`rounded-full px-2.5 py-0.5 font-semibold transition-colors ${
                    scanMode === "standard"
                      ? "bg-[#059669] text-white dark:bg-[#10B981] dark:text-[#04140E]"
                      : "text-[var(--nv-ink-muted)] hover:text-[var(--nv-ink)]"
                  }`}
                >
                  {language === "hi" ? "थाली" : "Meal"}
                </button>
                <button
                  type="button"
                  onClick={() => setScanMode("packet_label")}
                  className={`rounded-full px-2.5 py-0.5 font-semibold transition-colors ${
                    scanMode === "packet_label"
                      ? "bg-[#059669] text-white dark:bg-[#10B981] dark:text-[#04140E]"
                      : "text-[var(--nv-ink-muted)] hover:text-[var(--nv-ink)]"
                  }`}
                >
                  {language === "hi" ? "पैकेट लेबल" : "Packet Label"}
                </button>
                <button
                  type="button"
                  onClick={() => setScanMode("produce_360")}
                  className={`rounded-full px-2.5 py-0.5 font-semibold transition-colors ${
                    scanMode === "produce_360"
                      ? "bg-[#D97706] text-white dark:bg-[#E5B869] dark:text-[#111114]"
                      : "text-[var(--nv-ink-muted)] hover:text-[var(--nv-ink)]"
                  }`}
                >
                  {language === "hi" ? "360° फल जांच" : "360° Fruit Check"}
                </button>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {!cameraOpen ? (
                <button
                  type="button"
                  onClick={openCamera}
                  disabled={localAnalyzing}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3 py-1.5 text-[11.5px] font-semibold text-[var(--nv-ink)] transition-colors hover:border-[#059669] dark:hover:border-[#34D399]"
                >
                  <Video className="h-3.5 w-3.5 text-[#059669] dark:text-[#34D399]" />
                  {sc.cameraBtn}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopCamera}
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--nv-border)] bg-[var(--nv-danger-bg)] px-3 py-1.5 text-[11.5px] font-semibold text-[var(--nv-danger-ink)]"
                >
                  <X className="h-3.5 w-3.5" />
                  {sc.closeCam}
                </button>
              )}

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={localAnalyzing}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3 py-1.5 text-[11.5px] font-semibold text-[var(--nv-ink)] transition-colors hover:border-[#059669] dark:hover:border-[#34D399]"
              >
                <UploadCloud className="h-3.5 w-3.5 text-[#059669] dark:text-[#34D399]" />
                {sc.galleryBtn}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/heic"
                capture="environment"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>
          </div>

          {/* Center Viewfinder Stage */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            className={`relative my-3 flex flex-1 items-center justify-center overflow-hidden rounded-2xl border border-[var(--nv-border)] bg-gradient-to-br from-[#ECF7F1] via-[#F7FAF8] to-[#EEF3F0] dark:from-[#0E1E19] dark:via-[#0B1215] dark:to-[#080A0D] ${
              cameraOpen || previewUrl
                ? "min-h-[300px] lg:min-h-0"
                : "min-h-[210px] lg:min-h-0"
            }`}
          >
            {/* Subtle Ambient Optical Glow + Sweep Line */}
            {!cameraOpen && !previewUrl && (
              <>
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(16,185,129,0.14),transparent_62%)]" />
                <div className="nv-scan-beam pointer-events-none absolute inset-x-6 top-0 h-16 bg-gradient-to-b from-transparent via-[#10B981]/18 to-transparent" />
              </>
            )}

            {/* Corner Reticles */}
            <span className="pointer-events-none absolute top-3.5 left-3.5 z-20 h-5 w-5 rounded-tl-lg border-t-2 border-l-2 border-[#059669] dark:border-[#F3CA7A]" />
            <span className="pointer-events-none absolute top-3.5 right-3.5 z-20 h-5 w-5 rounded-tr-lg border-t-2 border-r-2 border-[#059669] dark:border-[#F3CA7A]" />
            <span className="pointer-events-none absolute bottom-3.5 left-3.5 z-20 h-5 w-5 rounded-bl-lg border-b-2 border-l-2 border-[#059669] dark:border-[#F3CA7A]" />
            <span className="pointer-events-none absolute bottom-3.5 right-3.5 z-20 h-5 w-5 rounded-br-lg border-b-2 border-r-2 border-[#059669] dark:border-[#F3CA7A]" />

            {cameraOpen ? (
              <div className="relative h-full min-h-[300px] w-full bg-black lg:min-h-0">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="absolute inset-0 h-full w-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-4 z-20 flex justify-center">
                  <button
                    type="button"
                    onClick={captureFromCamera}
                    className="inline-flex items-center gap-2 rounded-full bg-[#10B981] px-6 py-3 text-xs font-bold text-[#04140E] shadow-xl transition-transform hover:scale-105"
                  >
                    <Camera className="h-4 w-4" />
                    Capture &amp; Scan Meal
                  </button>
                </div>
              </div>
            ) : previewUrl ? (
              <div className="relative h-full min-h-[270px] w-full lg:min-h-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewUrl}
                  alt="Meal queued for AI analysis"
                  className="h-full w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (previewUrl) URL.revokeObjectURL(previewUrl);
                    setPreviewUrl(null);
                    setSelectedFile(null);
                  }}
                  disabled={localAnalyzing}
                  aria-label="Clear selected meal photo"
                  className="absolute top-3.5 right-3.5 z-20 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#07090B]/85 px-3 py-1.5 text-[11px] font-semibold text-white backdrop-blur-md hover:border-[#34D399]"
                >
                  <RotateCcw className="h-3 w-3 text-[#34D399]" />
                  Retake
                </button>
                {localAnalyzing && (
                  <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2.5 bg-[#07090B]/75 px-4 text-center backdrop-blur-sm">
                    <Loader2 className="h-8 w-8 animate-spin text-[#34D399]" />
                    <span className="text-xs font-semibold text-white">
                      {stageText || "Analyzing meal…"}
                    </span>
                  </div>
                )}
              </div>
            ) : (
              <div className="relative z-10 flex flex-col items-center justify-center gap-3.5 px-5 py-4 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#059669]/25 bg-[#059669]/10 text-[#059669] shadow-sm dark:border-[#34D399]/25 dark:bg-[#10B981]/12 dark:text-[#34D399]">
                  {localAnalyzing ? (
                    <Loader2 className="h-7 w-7 animate-spin" />
                  ) : (
                    <ScanLine className="h-7 w-7" />
                  )}
                </div>

                {localAnalyzing ? (
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-[#059669] dark:text-[#34D399]">
                      {stageText || "Analyzing dish…"}
                    </p>
                    <p className="text-xs text-[var(--nv-ink-muted)]">
                      Calculating calories, vitamins &amp; 3D body impact
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="max-w-xs space-y-1">
                      <p className="text-sm font-bold tracking-tight text-[var(--nv-ink)] sm:text-base">
                        {sc.snapTitle}
                      </p>
                      <p className="text-xs leading-relaxed text-[var(--nv-ink-muted)]">
                        {sc.snapDesc}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-2.5">
                      <button
                        type="button"
                        onClick={openCamera}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#059669] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition-all hover:bg-[#047857] dark:bg-[#10B981] dark:text-[#04140E] dark:hover:bg-[#34D399]"
                      >
                        <Camera className="h-4 w-4" />
                        {sc.openCam}
                      </button>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-2 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface)] px-4 py-2.5 text-xs font-semibold text-[var(--nv-ink)] shadow-sm transition-colors hover:border-[#059669] dark:hover:border-[#34D399]"
                      >
                        <UploadCloud className="h-4 w-4 text-[#059669] dark:text-[#34D399]" />
                        {sc.uploadPhoto}
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Packet Label Extraction Hint Strip */}
          {scanMode === "packet_label" && (
            <div className="mb-2 flex items-center justify-between gap-2 rounded-xl border border-[#059669]/35 bg-[#059669]/8 px-3 py-2 text-[11px]">
              <span className="font-medium text-[var(--nv-ink)]">
                {language === "hi"
                  ? "पैकेट का पोषण चार्ट, सर्विंग, सामग्री और Best Before / Use By तारीख की साफ़ फ़ोटो लें।"
                  : "Capture the Nutrition Facts table, Ingredients & Best Before / Use By date stamp clearly."}
              </span>
            </div>
          )}

          {/* 360° Fruit / All-Sides Multi-Angle Strip */}
          {scanMode === "produce_360" && (
            <div className="mb-2 flex flex-col gap-1.5 rounded-xl border border-[#D97706]/35 bg-[#F59E0B]/8 p-2.5 text-[11px]">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#B45309] dark:text-[#F3CA7A]">
                  {language === "hi"
                    ? "फल या भोजन को घुमाकर सभी साइड की फ़ोटो लें (सड़न/दाग जांच):"
                    : "Flip fruit/food to check opposite side for hidden bruises or mold:"}
                </span>
                <span className="shrink-0 font-mono text-[10px] font-bold text-[var(--nv-ink-muted)]">
                  {captured360Count}/3 sides
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {ANGLE_SLOT_LABELS.map((slotLabel, idx) => {
                  const shot = angleShots[idx];
                  const isActive = activeAngleIdx === idx;
                  return (
                    <button
                      key={slotLabel}
                      type="button"
                      onClick={() => {
                        setActiveAngleIdx(idx);
                        if (!shot && !cameraOpen) fileInputRef.current?.click();
                      }}
                      className={`relative flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-left transition-all ${
                        isActive
                          ? "border-[#D97706] bg-[var(--nv-surface)] dark:border-[#E5B869]"
                          : "border-[var(--nv-border)] bg-[var(--nv-surface-nested)]"
                      }`}
                    >
                      {shot ? (
                        <>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={shot.previewUrl}
                            alt={slotLabel}
                            className="h-6 w-6 shrink-0 rounded object-cover"
                          />
                          <span className="truncate font-semibold text-[#059669] dark:text-[#34D399]">
                            {idx + 1}. ✓
                          </span>
                        </>
                      ) : (
                        <span className="truncate text-[10.5px] text-[var(--nv-ink-muted)]">
                          + {idx + 1}. {slotLabel.split(" ")[0]}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Bottom Strip: Visual Indian Meal Thumbnails + Today Log + Repeat */}
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[var(--nv-border)] pt-3">
            <div className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto no-scrollbar">
              <span className="shrink-0 text-[11px] font-semibold text-[var(--nv-ink-muted)]">
                {sc.samplesLabel}
              </span>
              {DEMO_SAMPLE_MEALS.map((meal) => {
                const shortName =
                  meal.id === "demo-paneer-thali"
                    ? "Paneer Thali"
                    : meal.id === "demo-masala-dosa"
                      ? "Masala Dosa"
                      : "Moong Chilla";
                return (
                  <Link
                    key={meal.id}
                    href={`/overview?sample=${meal.id}`}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] py-1 pr-3 pl-1 text-[11.5px] font-semibold text-[var(--nv-ink)] transition-all hover:-translate-y-0.5 hover:border-[#059669] dark:hover:border-[#34D399]"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={meal.imageUrl}
                      alt={shortName}
                      className="h-6 w-6 rounded-full object-cover ring-1 ring-white/10"
                    />
                    <span>{shortName}</span>
                  </Link>
                );
              })}
            </div>

            <Link
              href={lastScan ? `/overview?scanId=${encodeURIComponent(lastScan.id)}` : "/overview"}
              className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#059669]/25 bg-[#059669]/10 px-2.5 py-1 text-[11.5px] font-bold text-[#059669] transition-colors hover:bg-[#059669]/18 dark:border-[#34D399]/25 dark:bg-[#10B981]/12 dark:text-[#34D399]"
            >
              <span className="max-w-[96px] truncate">
                {lastScan ? lastScan.title : sc.resultsLink}
              </span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" />
            </Link>
          </div>
        </section>

        {/* RIGHT / BOTTOM: Flagship Dish & Meal Control Deck */}
        <section
          className={`nv-card shrink-0 flex-col justify-between gap-3.5 p-4 sm:p-6 lg:min-h-0 ${
            cameraOpen ? "hidden lg:flex" : "flex"
          }`}
        >
          <div className="space-y-3.5 sm:space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-[var(--nv-ink)] sm:text-[32px]">
                  {sc.scanHeading}
                </h1>
                <p className="mt-1 text-xs leading-relaxed text-[var(--nv-ink-muted)] sm:text-[13.5px]">
                  {sc.scanSub}
                </p>
              </div>
              <span className="shrink-0 items-center gap-1 rounded-full border border-[#059669]/25 bg-[#059669]/10 px-2.5 py-1 text-[11px] font-semibold text-[#059669] inline-flex dark:border-[#34D399]/25 dark:bg-[#10B981]/12 dark:text-[#34D399]">
                <Sparkles className="h-3 w-3" />
                {sc.aiBadge}
              </span>
            </div>

            {/* Dish Description / Voice Input */}
            <div className="space-y-2.5">
              <div className="relative">
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && canAnalyze) {
                      e.preventDefault();
                      void runAnalysis();
                    }
                  }}
                  placeholder={
                    voiceListening ? copy.nav.listening : sc.inputPlaceholder
                  }
                  aria-label="Describe meal or add photo hint"
                  className={`h-12 w-full rounded-2xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] pl-4 text-sm text-[var(--nv-ink)] placeholder:text-[var(--nv-ink-muted)] outline-none transition-colors focus:border-[#059669] dark:focus:border-[#34D399] ${
                    voiceSupported ? "pr-11" : "pr-4"
                  }`}
                />
                {voiceSupported && (
                  <button
                    type="button"
                    onClick={toggleVoice}
                    aria-label={voiceListening ? "Stop voice input" : "Speak dish name"}
                    className={`absolute top-1/2 right-3 -translate-y-1/2 rounded-xl p-2 ${
                      voiceListening
                        ? "animate-pulse bg-[#EF4444]/15 text-[#EF4444]"
                        : "text-[var(--nv-ink-muted)] hover:bg-[var(--nv-surface-muted)] hover:text-[#059669] dark:hover:text-[#34D399]"
                    }`}
                  >
                    {voiceListening ? (
                      <MicOff className="h-4 w-4" />
                    ) : (
                      <Mic className="h-4 w-4" />
                    )}
                  </button>
                )}
              </div>

              {/* Quick Indian Dish Presets (full readability, zero truncation) */}
              <div className="flex flex-wrap gap-1.5">
                {sc.presets.map((dish) => {
                  const selected = description.trim() === dish;
                  return (
                    <button
                      key={dish}
                      type="button"
                      onClick={() => {
                        setDescription(dish);
                        setError(null);
                      }}
                      className={`rounded-full border px-3 py-1.5 text-left text-[11.5px] font-medium transition-colors ${
                        selected
                          ? "border-[#059669] bg-[#059669]/12 text-[#059669] dark:border-[#34D399] dark:bg-[#10B981]/15 dark:text-[#34D399]"
                          : "border-[var(--nv-border)] bg-[var(--nv-surface-nested)] text-[var(--nv-ink-muted)] hover:border-[var(--nv-border-hover)] hover:text-[var(--nv-ink)]"
                      }`}
                    >
                      + {dish}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tactile Meal Type Pills + Optional Weight */}
            <div className="grid gap-2.5 sm:grid-cols-[1fr_132px] sm:items-end">
              <div>
                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--nv-ink-muted)]">
                  {sc.mealTimeLabel}
                </label>
                <div className="grid grid-cols-4 gap-1 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] p-1">
                  {MEAL_PILLS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMealType(m.id)}
                      className={`rounded-lg py-2 text-[11.5px] font-semibold transition-all ${
                        mealType === m.id
                          ? "bg-[#059669] text-white shadow-sm dark:bg-[#10B981] dark:text-[#04140E]"
                          : "text-[var(--nv-ink-muted)] hover:text-[var(--nv-ink)]"
                      }`}
                    >
                      {sc[m.id]}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--nv-ink-muted)]">
                  {sc.weightLabel}
                </label>
                <input
                  type="number"
                  min={10}
                  max={5000}
                  value={gramsHint}
                  onChange={(e) => setGramsHint(e.target.value)}
                  placeholder={sc.weightPlaceholder}
                  aria-label="Serving weight in grams"
                  className="h-[42px] w-full rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3 text-xs text-[var(--nv-ink)] placeholder:text-[var(--nv-ink-muted)] outline-none focus:border-[#059669] dark:focus:border-[#34D399]"
                />
              </div>
            </div>

            {/* Instant Capability Preview Cards (clean on BOTH mobile & desktop) */}
            <div className="grid grid-cols-3 gap-2">
              <div className="nv-card-nested p-2.5 sm:p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#059669] dark:text-[#34D399]">
                  <HeartPulse className="h-3.5 w-3.5 shrink-0" />
                  <span>{sc.capHealthTitle}</span>
                </div>
                <p className="mt-1 text-[10.5px] leading-snug text-[var(--nv-ink-muted)] sm:text-[11px]">
                  {sc.capHealthDesc}
                </p>
              </div>
              <div className="nv-card-nested p-2.5 sm:p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#D97706] dark:text-[#F3CA7A]">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                  <span>{sc.capFreshTitle}</span>
                </div>
                <p className="mt-1 text-[10.5px] leading-snug text-[var(--nv-ink-muted)] sm:text-[11px]">
                  {sc.capFreshDesc}
                </p>
              </div>
              <div className="nv-card-nested p-2.5 sm:p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#10B981] dark:text-[#6EE7B7]">
                  <Sparkles className="h-3.5 w-3.5 shrink-0" />
                  <span>{sc.capBodyTitle}</span>
                </div>
                <p className="mt-1 text-[10.5px] leading-snug text-[var(--nv-ink-muted)] sm:text-[11px]">
                  {sc.capBodyDesc}
                </p>
              </div>
            </div>

            {repeatNotice && (
              <div className="rounded-xl border border-[#059669]/35 bg-[#059669]/10 px-3 py-2 text-xs font-semibold text-[#059669] dark:text-[#34D399]">
                {repeatNotice}
              </div>
            )}

            {/* Today Daily Log + Daily Coach + My Kitchen Quick-Log */}
            {(todaySummary.count > 0 || todaySummary.latestScans.length > 0 || coachBrief || kitchenRecipes.length > 0) && (
              <div className="space-y-1.5 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3 py-2 text-[11.5px]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-[var(--nv-ink)] tabular-nums">
                    {language === "hi" ? "आज का लॉग:" : "Today:"}{" "}
                    <span className="text-[#059669] dark:text-[#34D399]">
                      {todaySummary.count} {todaySummary.count === 1 ? "meal" : "meals"} •{" "}
                      {todaySummary.calories} kcal
                    </span>
                    {coachBrief && (
                      <span className="ml-1.5 text-[var(--nv-ink-muted)]">
                        • {coachBrief.remainingProtein}g P left
                      </span>
                    )}
                  </span>
                  {todaySummary.latestScans[0] && (
                    <button
                      type="button"
                      onClick={() => handleRepeatMeal(todaySummary.latestScans[0])}
                      className="inline-flex items-center gap-1 rounded-full border border-[#059669]/35 bg-[#059669]/12 px-2.5 py-0.5 text-[11px] font-bold text-[#059669] transition-colors hover:bg-[#059669]/20 dark:border-[#34D399]/35 dark:text-[#34D399]"
                    >
                      + Repeat {todaySummary.latestScans[0].primary_food.split(",")[0].slice(0, 16)}
                    </button>
                  )}
                </div>

                {coachBrief && (
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--nv-border)] pt-1.5 text-[11px]">
                    <span className="truncate text-[var(--nv-ink-muted)]">
                      <strong className="text-[#059669] dark:text-[#34D399]">Next Coach Idea:</strong>{" "}
                      {coachBrief.quickSuggestionTitle}
                    </span>
                    <Link
                      href="/dashboard#daily-coach"
                      className="shrink-0 font-bold text-[#059669] hover:underline dark:text-[#34D399]"
                    >
                      Daily Coach &rarr;
                    </Link>
                  </div>
                )}

                {kitchenRecipes.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 border-t border-[var(--nv-border)] pt-1.5">
                    <span className="text-[10.5px] font-semibold text-[var(--nv-gold)]">
                      My Kitchen:
                    </span>
                    {kitchenRecipes.slice(0, 2).map((kr) => (
                      <button
                        key={kr.id}
                        type="button"
                        onClick={() => handleOneTapKitchenRecipe(kr)}
                        className="rounded-full border border-[#D97706]/35 bg-[#F59E0B]/10 px-2 py-0.5 text-[10.5px] font-semibold text-[#B45309] hover:bg-[#F59E0B]/20 dark:text-[#F3CA7A]"
                      >
                        + {kr.name.slice(0, 20)} ({kr.calories} kcal)
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-[var(--nv-border)] bg-[var(--nv-danger-bg)] px-3.5 py-2.5 text-xs font-medium text-[var(--nv-danger-ink)]">
                {error}
              </div>
            )}
          </div>

          {/* Primary Scan CTA + Quick Utility Links */}
          <div className="space-y-2.5 border-t border-[var(--nv-border)] pt-3.5">
            <button
              type="button"
              onClick={() => void runAnalysis()}
              disabled={localAnalyzing}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#059669] px-5 py-3.5 text-sm font-bold text-white shadow-md transition-all hover:bg-[#047857] disabled:opacity-60 dark:bg-[#10B981] dark:text-[#04140E] dark:hover:bg-[#34D399]"
            >
              {localAnalyzing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {stageText || "Analyzing Meal…"}
                </>
              ) : (
                <>
                  <Camera className="h-4 w-4" />
                  {sc.ctaAnalyze}
                </>
              )}
            </button>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[var(--nv-ink-muted)]">
              <span>{sc.footerHint} • 5 free/day</span>
              <div className="flex items-center gap-3 font-semibold">
                <Link href="/dashboard#weekly-plan" className="text-[#059669] hover:underline dark:text-[#34D399]">
                  {language === "hi" ? "साप्ताहिक प्लान" : "Weekly Plan"}
                </Link>
                <Link href="/overview?tab=anatomy" className="hover:text-[#059669] dark:hover:text-[#34D399]">
                  {copy.nav.anatomy3d}
                </Link>
                <Link href="/qr" className="hover:text-[#059669] dark:hover:text-[#34D399]">
                  {copy.nav.dockGetApp}
                </Link>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
