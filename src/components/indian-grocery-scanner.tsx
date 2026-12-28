"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
} from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Barcode,
  BookmarkCheck,
  Camera,
  CheckCircle2,
  GitCompareArrows,
  IndianRupee,
  Loader2,
  PlusCircle,
  ScanLine,
  Search,
  Sparkles,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import {
  buildFoodAnalysisFromGroceryProduct,
  computePricePerServingInr,
  deleteGroceryProduct,
  getSavedGroceryProducts,
  HYPOTHETICAL_SNACK_A,
  HYPOTHETICAL_SNACK_B,
  INDIAN_PANTRY_REFERENCE_PRODUCTS,
  lookupSavedGroceryByBarcodeOrQuery,
  saveGroceryProduct,
  scaleProductMetrics,
  type GroceryProduct,
} from "@/lib/grocery-scanner";
import { loadUserProfile, saveFoodScan } from "@/lib/data-store";
import {
  prepareFoodImageForUpload,
  validateFoodImageFile,
} from "@/lib/image-utils";
import { recordFunnelEvent } from "@/lib/funnel-telemetry";
import { MEAL_TYPES, type FoodAnalysisResult, type MealType } from "@/types/nutrition";

type ComparisonBasis = "30g" | "100g" | "serving";

interface BarcodeDetectorLike {
  detect: (source: ImageBitmapSource) => Promise<Array<{ rawValue?: string }>>;
}

declare global {
  interface Window {
    BarcodeDetector?: new (opts?: { formats?: string[] }) => BarcodeDetectorLike;
  }
}

function createBlankDraft(): GroceryProduct {
  return {
    id: "grocery-draft",
    barcode: "",
    name: "",
    brand: "",
    servingGrams: 30,
    packGrams: 90,
    packPriceInr: 30,
    caloriesPerServing: 120,
    proteinPerServing: 4,
    carbsPerServing: 16,
    fatPerServing: 4,
    fiberPerServing: 2,
    sugarPerServing: 3,
    sodiumMgPerServing: 140,
    ingredients: "",
    allergenSummary: "",
    dateLabelKind: "best_before",
    dateLabelText: "",
    recordCategory: "user_entered",
    sourceProvenance: "Manual FSSAI nutrition label entry (unconfirmed until saved)",
    lastVerifiedDate: null,
    confidenceScore: null,
    verifiedByUser: false,
    createdAt: "",
  };
}

export function IndianGroceryScanner() {
  const [searchQuery, setSearchQuery] = useState("");
  const [savedProducts, setSavedProducts] = useState<GroceryProduct[]>([]);
  const [draft, setDraft] = useState<GroceryProduct>(createBlankDraft);

  // Side-by-side comparison defaults cleanly to the illustrative 30 g snack pair
  const [compareA, setCompareA] = useState<GroceryProduct>(HYPOTHETICAL_SNACK_A);
  const [compareB, setCompareB] = useState<GroceryProduct>(HYPOTHETICAL_SNACK_B);
  const [comparisonBasis, setComparisonBasis] = useState<ComparisonBasis>("30g");

  // Barcode camera state
  const [barcodeCamOpen, setBarcodeCamOpen] = useState(false);
  const [barcodeCamSupported, setBarcodeCamSupported] = useState(false);
  const [barcodeStatus, setBarcodeStatus] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanRafRef = useRef<number | null>(null);

  // Label OCR photo upload state
  const labelFileRef = useRef<HTMLInputElement | null>(null);
  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrNote, setOcrNote] = useState<string | null>(null);
  const [ocrError, setOcrError] = useState<string | null>(null);

  // Logging & save feedback state
  const [servingsToLog, setServingsToLog] = useState(1);
  const [mealType, setMealType] = useState<MealType>("snack");
  const [savingToLog, setSavingToLog] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  useEffect(() => {
    queueMicrotask(() => {
      setSavedProducts(getSavedGroceryProducts());
      setBarcodeCamSupported(
        typeof window !== "undefined" && "BarcodeDetector" in window
      );
    });
  }, []);

  const stopBarcodeCamera = useCallback(() => {
    if (scanRafRef.current != null) {
      window.cancelAnimationFrame(scanRafRef.current);
      scanRafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setBarcodeCamOpen(false);
  }, []);

  useEffect(() => {
    return () => {
      stopBarcodeCamera();
    };
  }, [stopBarcodeCamera]);

  const lookupResults = useMemo(() => {
    return lookupSavedGroceryByBarcodeOrQuery(searchQuery, savedProducts);
  }, [searchQuery, savedProducts]);

  const handleLoadProduct = (item: GroceryProduct, asVerifiedDraft = false) => {
    setDraft({
      ...item,
      verifiedByUser: asVerifiedDraft ? true : item.verifiedByUser,
    });
    setActionMessage(
      `Loaded "${item.name}" into the label confirmation editor.`
    );
  };

  const [unrecognizedBarcode, setUnrecognizedBarcode] = useState<string | null>(null);
  const [showIllustrativeTemplates, setShowIllustrativeTemplates] = useState(false);

  const applyScannedBarcode = useCallback((code: string) => {
    setSearchQuery(code);
    setUnrecognizedBarcode(null);
    const { verifiedMatches, savedMatches } = lookupSavedGroceryByBarcodeOrQuery(
      code,
      savedProducts
    );
    if (verifiedMatches[0]) {
      setDraft(verifiedMatches[0]);
      setBarcodeStatus(
        `Verified product match for barcode ${code}: ${verifiedMatches[0].name}.`
      );
      return;
    }
    if (savedMatches[0]) {
      setDraft(savedMatches[0]);
      setBarcodeStatus(
        `Matched your User-Entered product for barcode ${code}: ${savedMatches[0].name}.`
      );
      return;
    }
    setUnrecognizedBarcode(code);
    setDraft({
      ...createBlankDraft(),
      name: "",
      barcode: code,
      recordCategory: "user_entered",
      sourceProvenance: `Unrecognized barcode (${code}) — snap Nutrition Facts OCR or enter label values`,
      verifiedByUser: false,
    });
    setBarcodeStatus(
      `Unrecognized barcode ${code}: not in verified catalog yet. Snap the Nutrition Facts panel (OCR) or enter printed packet numbers below to save it as a User-Entered Product.`
    );
  }, [savedProducts]);

  const startBarcodeCamera = async () => {
    setBarcodeStatus(null);
    if (!window.BarcodeDetector || !navigator.mediaDevices?.getUserMedia) {
      setBarcodeStatus(
        "Live barcode camera scanning is unsupported in this browser. Type the EAN/UPC digits manually or upload a photo of the nutrition label."
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      streamRef.current = stream;
      setBarcodeCamOpen(true);

      const detector = new window.BarcodeDetector({
        formats: ["ean_13", "ean_8", "upc_a", "upc_e", "code_128"],
      });

      const tick = async () => {
        if (!videoRef.current || !streamRef.current) return;
        if (videoRef.current.readyState >= 2) {
          try {
            const codes = await detector.detect(videoRef.current);
            const hit = codes.find((c) => c.rawValue && c.rawValue.trim().length >= 4);
            if (hit?.rawValue) {
              const code = hit.rawValue.trim();
              stopBarcodeCamera();
              applyScannedBarcode(code);
              return;
            }
          } catch {
            // Continue polling frame cleanly
          }
        }
        scanRafRef.current = window.requestAnimationFrame(() => {
          void tick();
        });
      };

      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        scanRafRef.current = window.requestAnimationFrame(() => {
          void tick();
        });
      }, 80);
    } catch {
      setBarcodeStatus(
        "Camera access was blocked or unavailable. Enter the barcode manually or upload a label photo instead."
      );
    }
  };

  const handleLabelOcrUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const validErr = validateFoodImageFile(file);
    if (validErr) {
      setOcrError(validErr);
      return;
    }

    setOcrLoading(true);
    setOcrError(null);
    setOcrNote(null);

    try {
      const prepared = await prepareFoodImageForUpload(file);
      const profileRes = await loadUserProfile();

      const fd = new FormData();
      fd.append("image", prepared.uploadFile);
      fd.append("scanMode", "packet_label");
      fd.append("profileJson", JSON.stringify(profileRes.profile));
      if (draft.barcode?.trim()) {
        fd.append(
          "notes",
          `Barcode: ${draft.barcode.trim()}. Extract nutrition facts table (per serving & per 100g), ingredients, sugar, sodium, and Best Before / Use By date accurately.`
        );
      }

      const res = await fetch("/api/analyze-food", {
        method: "POST",
        body: fd,
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok || !(json as { analysis?: FoodAnalysisResult }).analysis) {
        setOcrError(
          (json as { error?: string }).error ||
            "Could not extract packet label automatically. Please enter values manually."
        );
        return;
      }

      const analysis = (json as { analysis: FoodAnalysisResult }).analysis;
      const pkt = analysis.packetLabelData;
      const servG =
        pkt?.servingSizeValue && pkt.servingSizeValue > 0
          ? pkt.servingSizeValue
          : Math.max(10, analysis.estimatedServingSize.gramsEstimate || 30);

      setDraft((prev) => ({
        ...prev,
        id: `grocery-${Date.now()}`,
        name:
          pkt?.brandOrProductName?.trim() ||
          analysis.primaryFood ||
          prev.name ||
          "Scanned Packaged Item",
        servingGrams: servG,
        caloriesPerServing: Math.round(
          pkt?.perServing?.calories ?? analysis.macros.calories.value ?? 0
        ),
        proteinPerServing:
          Math.round(
            ((pkt?.perServing?.proteinG ??
              analysis.macros.proteinGrams.value ??
              0) as number) * 10
          ) / 10,
        carbsPerServing:
          Math.round(
            ((pkt?.perServing?.carbsG ??
              analysis.macros.carbohydratesGrams.value ??
              0) as number) * 10
          ) / 10,
        fatPerServing:
          Math.round((analysis.macros.fatGrams.value ?? 0) * 10) / 10,
        fiberPerServing:
          Math.round((analysis.macros.fiberGrams.value ?? 0) * 10) / 10,
        sugarPerServing:
          Math.round(
            ((pkt?.perServing?.sugarG ??
              analysis.macros.sugarGrams?.value ??
              0) as number) * 10
          ) / 10,
        sodiumMgPerServing: Math.round(
          pkt?.perServing?.sodiumMg ?? analysis.macros.sodiumMg?.value ?? 0
        ),
        ingredients: pkt?.ingredientsText || prev.ingredients || "",
        dateLabelKind: pkt?.dateLabelType ?? "not_visible",
        dateLabelText:
          pkt?.extractedDateText ?? analysis.expiryAndLabelInfo?.expiryDate ?? "",
        sourceProvenance:
          "Extracted via Gemini Label OCR — review & confirm numbers against physical packet",
        verifiedByUser: false,
      }));

      setOcrNote(
        "Label OCR extracted! Please check serving size, sugar, sodium, and printed price before saving or logging."
      );
    } catch (err) {
      setOcrError(
        err instanceof Error ? err.message : "Failed to extract nutrition panel."
      );
    } finally {
      setOcrLoading(false);
    }
  };

  const handleSaveConfirmedProduct = () => {
    if (!draft.name.trim()) {
      setActionMessage("Please enter the product name before saving.");
      return;
    }
    const todayDate = new Date().toISOString().slice(0, 10);
    const confirmed: GroceryProduct = {
      ...draft,
      id:
        draft.id === "grocery-draft" || draft.recordCategory === "illustrative_template"
          ? `grocery-${Date.now()}`
          : draft.id,
      name: draft.name.trim(),
      brand: draft.brand?.trim() || undefined,
      barcode: draft.barcode?.trim() || undefined,
      recordCategory: "user_entered",
      verifiedByUser: true,
      isHypotheticalExample: false,
      lastVerifiedDate: todayDate,
      confidenceScore: 95,
      createdAt: draft.createdAt || new Date().toISOString(),
      sourceProvenance: draft.barcode?.trim()
        ? `User-entered from physical FSSAI label (Barcode: ${draft.barcode.trim()} • ${todayDate})`
        : `User-entered from physical FSSAI nutrition label (${todayDate})`,
    };
    const next = saveGroceryProduct(confirmed);
    setSavedProducts(next);
    setDraft(confirmed);
    setActionMessage(
      `Saved "${confirmed.name}" privately for instant future shop scans.`
    );
  };

  const handleLogConfirmedServing = async () => {
    if (!draft.name.trim()) {
      setActionMessage("Enter a product name first to log a serving.");
      return;
    }
    setSavingToLog(true);
    try {
      const analysis = buildFoodAnalysisFromGroceryProduct(
        { ...draft, verifiedByUser: true },
        servingsToLog
      );
      await saveFoodScan({
        analysis,
        mealType,
        thumbnailDataUrl: null,
        modelUsed: "grocery-label-confirmed",
      });
      recordFunnelEvent("meal_logged");
      setActionMessage(
        `Logged ${servingsToLog} serving (${Math.round(
          draft.servingGrams * servingsToLog
        )} g) of "${draft.name}" to Today's meals.`
      );
    } catch {
      setActionMessage("Could not save to Today's log. Please try again.");
    } finally {
      setSavingToLog(false);
    }
  };

  const draftPriceStats = useMemo(() => computePricePerServingInr(draft), [draft]);

  const compareMetrics = useMemo(() => {
    const gramsA =
      comparisonBasis === "100g"
        ? 100
        : comparisonBasis === "30g"
          ? 30
          : compareA.servingGrams;
    const gramsB =
      comparisonBasis === "100g"
        ? 100
        : comparisonBasis === "30g"
          ? 30
          : compareB.servingGrams;

    const a = scaleProductMetrics(compareA, gramsA);
    const b = scaleProductMetrics(compareB, gramsB);
    const aPrice = computePricePerServingInr(compareA);
    const bPrice = computePricePerServingInr(compareB);

    const isExactExamplePair =
      compareA.id === HYPOTHETICAL_SNACK_A.id &&
      compareB.id === HYPOTHETICAL_SNACK_B.id &&
      comparisonBasis === "30g";

    let summary = "";
    if (isExactExamplePair) {
      summary =
        "Snack B provides more protein and fiber in this example. Actual values depend on the product label.";
    } else {
      const highlights: string[] = [];
      if (Math.abs(a.proteinG - b.proteinG) >= 0.5) {
        const higher = a.proteinG > b.proteinG ? compareA.name : compareB.name;
        highlights.push(`${higher} has higher protein`);
      }
      if (Math.abs(a.fiberG - b.fiberG) >= 0.5) {
        const higher = a.fiberG > b.fiberG ? compareA.name : compareB.name;
        highlights.push(`${higher} has more dietary fiber`);
      }
      if (Math.abs(a.sodiumMg - b.sodiumMg) >= 20) {
        const lower = a.sodiumMg < b.sodiumMg ? compareA.name : compareB.name;
        highlights.push(`${lower} keeps sodium lower`);
      }
      if (Math.abs(a.sugarG - b.sugarG) >= 1) {
        const lower = a.sugarG < b.sugarG ? compareA.name : compareB.name;
        highlights.push(`${lower} is lower in sugar`);
      }
      summary =
        highlights.length > 0
          ? `Trade-off summary: ${highlights.join("; ")}. Actual nutrition depends on the physical batch label.`
          : "Both products have close macronutrients on this basis. Check ingredients, serving cost, and sodium before choosing.";
    }

    return { gramsA, gramsB, a, b, aPrice, bPrice, summary };
  }, [compareA, compareB, comparisonBasis]);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {/* Header Banner */}
      <div className="nv-dark-panel space-y-3 p-6 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#E5B869]/35 bg-[#241E14] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#F3CA7A]">
              <Barcode className="h-3.5 w-3.5" />
              Indian Grocery &amp; Shop Label Scanner
            </div>
            <h1 className="nv-serif mt-2 text-2xl font-normal text-[#F6F4EE] sm:text-3xl">
              Scan Barcodes, Confirm FSSAI Labels &amp; Compare Shop Snacks
            </h1>
            <p className="mt-1 max-w-3xl text-xs leading-relaxed text-[#B6B3AC] sm:text-sm">
              Check real sugar, sodium, protein, fiber, and price per serving (₹) in a shop before buying—without getting fooled by tiny printed serving sizes.
            </p>
          </div>
          <Link
            href="/scanner"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#2D3A34] bg-[#141A18] px-3.5 py-2 text-xs font-semibold text-[#F6F4EE] hover:border-[#E5B869]"
          >
            <Camera className="h-3.5 w-3.5 text-[#E5B869]" />
            Switch to Plated Meal Scanner
          </Link>
        </div>

        <div className="flex items-start gap-2 rounded-xl border border-[#F59E0B]/30 bg-[#231B0E] px-3.5 py-2.5 text-xs text-[#FCD34D]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#FBBF24]" />
          <span>
            <strong>Provenance guard:</strong> A barcode alone does not guarantee current batch nutrition. Start with label OCR and manually confirm the printed serving size, sugar, and sodium on your packet before saving.
          </span>
        </div>
      </div>

      {/* Main 2-Column Workspace: Lookup/OCR + Confirmation Editor */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Barcode Lookup + Camera + Label OCR */}
        <div className="space-y-4 lg:col-span-5">
          <section className="nv-card space-y-4 p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--nv-ink)]">
                1. Barcode Lookup or Label Photo
              </h2>
              <button
                type="button"
                onClick={barcodeCamOpen ? stopBarcodeCamera : startBarcodeCamera}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#059669] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#047857] dark:bg-[#10B981] dark:text-[#04140E]"
              >
                {barcodeCamOpen ? (
                  <>
                    <X className="h-3.5 w-3.5" />
                    Stop Barcode Cam
                  </>
                ) : (
                  <>
                    <ScanLine className="h-3.5 w-3.5" />
                    Scan Barcode
                  </>
                )}
              </button>
            </div>

            {barcodeCamOpen && (
              <div className="relative overflow-hidden rounded-xl border border-[var(--nv-border)] bg-black">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="h-44 w-full object-cover"
                />
                <div className="pointer-events-none absolute inset-4 rounded-lg border-2 border-dashed border-[#34D399]/75" />
                <span className="absolute bottom-2 left-2 rounded-md bg-black/75 px-2 py-0.5 text-[10px] font-medium text-white">
                  Align EAN-13 / UPC barcode inside frame
                </span>
              </div>
            )}

            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--nv-ink-muted)]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && searchQuery.trim()) {
                    e.preventDefault();
                    applyScannedBarcode(searchQuery.trim());
                  }
                }}
                placeholder="Enter EAN/UPC barcode or search saved product name"
                className="h-10 w-full rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] pl-9 pr-20 text-xs text-[var(--nv-ink)] placeholder:text-[var(--nv-ink-muted)] focus:border-[var(--nv-gold)] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  if (searchQuery.trim()) applyScannedBarcode(searchQuery.trim());
                }}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg bg-[var(--nv-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--nv-ink)] hover:text-[var(--nv-gold)]"
              >
                Lookup
              </button>
            </div>

            {!barcodeCamSupported && (
              <p className="text-[11px] text-[var(--nv-ink-muted)]">
                Tip: Desktop browsers without BarcodeDetector can type the 13-digit EAN barcode above or upload a Nutrition Facts photo below.
              </p>
            )}

            {barcodeStatus && (
              <div className="rounded-xl border border-[#34D399]/35 bg-[#0F281F] px-3 py-2 text-xs text-[#A7F3D0]">
                {barcodeStatus}
              </div>
            )}

            {/* Label OCR Photo Button */}
            <div className="rounded-xl border border-dashed border-[var(--nv-border)] bg-[var(--nv-surface-nested)] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-[var(--nv-ink)]">
                    Snap / Upload Nutrition Panel Photo (OCR)
                  </div>
                  <p className="mt-0.5 text-[11px] text-[var(--nv-ink-muted)]">
                    Extracts calories, protein, sugar, sodium &amp; Best Before date for you to confirm.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={ocrLoading}
                  onClick={() => labelFileRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#B6842D] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#9E7022] disabled:opacity-60 dark:bg-[#E5B869] dark:text-[#0B0B0D]"
                >
                  {ocrLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <UploadCloud className="h-3.5 w-3.5" />
                  )}
                  {ocrLoading ? "Reading Label..." : "Read Packet Label"}
                </button>
              </div>
              <input
                ref={labelFileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/heic"
                onChange={handleLabelOcrUpload}
                className="hidden"
              />
              {ocrNote && (
                <p className="mt-2 rounded-lg bg-[#059669]/15 px-2.5 py-1.5 text-[11px] font-medium text-[#059669] dark:text-[#34D399]">
                  {ocrNote}
                </p>
              )}
              {ocrError && (
                <p className="mt-2 rounded-lg bg-[#DC2626]/15 px-2.5 py-1.5 text-[11px] font-medium text-[#B91C1C] dark:text-[#FCA5A5]">
                  {ocrError}
                </p>
              )}
            </div>

            {/* Strict 4-Category Separation: Verified | User-Entered | Unrecognized | Illustrative Templates */}
            <div className="space-y-2.5">
              {unrecognizedBarcode && (
                <div className="rounded-xl border border-[#F59E0B]/40 bg-[#231B0E] p-3 text-xs text-[#FCD34D]">
                  <div className="font-bold">
                    Unrecognized Barcode ({unrecognizedBarcode})
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#E6E0D4]">
                    We never substitute generic templates for scanned barcodes. Snap the Nutrition Facts photo above or enter printed packet values on the right to save this item cleanly.
                  </p>
                </div>
              )}

              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--nv-ink-muted)]">
                Verified &amp; User-Entered Products ({lookupResults.verifiedMatches.length + lookupResults.savedMatches.length})
              </div>
              <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                {lookupResults.verifiedMatches.length === 0 &&
                  lookupResults.savedMatches.length === 0 && (
                    <div className="rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3 py-2.5 text-[11.5px] text-[var(--nv-ink-muted)]">
                      No user-entered or verified brand labels saved yet. Enter an FSSAI packet label or scan one via OCR to build your trusted list.
                    </div>
                  )}

                {lookupResults.savedMatches.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#34D399]/35 bg-[#059669]/8 p-2.5 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5 font-bold text-[var(--nv-ink)]">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#059669] dark:text-[#34D399]" />
                        <span className="truncate">{item.name}</span>
                        <span className="rounded bg-[#059669]/15 px-1.5 py-0.5 text-[9.5px] font-bold uppercase text-[#059669] dark:text-[#34D399]">
                          User-Entered
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-[var(--nv-ink-muted)]">
                        {item.barcode ? `#${item.barcode} • ` : ""}
                        {item.caloriesPerServing} kcal / {item.servingGrams}g •{" "}
                        {item.proteinPerServing}g P • {item.sodiumMgPerServing}mg Na
                        {item.lastVerifiedDate ? ` • Checked ${item.lastVerifiedDate}` : ""}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleLoadProduct(item)}
                        className="rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2 py-1 text-[11px] font-semibold hover:border-[var(--nv-gold)]"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setCompareA(item)}
                        className="rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2 py-1 text-[11px] font-semibold hover:border-[#059669]"
                      >
                        As A
                      </button>
                      <button
                        type="button"
                        onClick={() => setCompareB(item)}
                        className="rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2 py-1 text-[11px] font-semibold hover:border-[#B6842D]"
                      >
                        As B
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${item.name}`}
                        onClick={() => setSavedProducts(deleteGroceryProduct(item.id))}
                        className="rounded-lg p-1 text-[var(--nv-ink-muted)] hover:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Quarantined Illustrative Demo Templates */}
              <div className="rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] p-2.5">
                <button
                  type="button"
                  onClick={() => setShowIllustrativeTemplates((v) => !v)}
                  className="flex w-full items-center justify-between text-left text-[11px] font-semibold text-[var(--nv-ink-muted)] hover:text-[var(--nv-ink)]"
                >
                  <span>
                    Illustrative Demo Templates (Non-Barcode Examples Only)
                  </span>
                  <span className="text-[var(--nv-gold)]">
                    {showIllustrativeTemplates ? "Hide" : "Show Templates"}
                  </span>
                </button>
                {showIllustrativeTemplates && (
                  <div className="mt-2 space-y-2">
                    {INDIAN_PANTRY_REFERENCE_PRODUCTS.map((tpl) => (
                      <div
                        key={tpl.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface)] p-2 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="font-semibold text-[var(--nv-ink)]">
                            {tpl.name}
                          </div>
                          <div className="mt-0.5 text-[10.5px] text-[#D97706] dark:text-[#FBBF24]">
                            Illustrative template (unverified) • {tpl.caloriesPerServing} kcal / {tpl.servingGrams}g
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setUnrecognizedBarcode(null);
                            handleLoadProduct(tpl);
                          }}
                          className="rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-2.5 py-1 text-[11px] font-semibold text-[var(--nv-ink)] hover:border-[var(--nv-gold)]"
                        >
                          Load Sample
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>

        {/* Right: Confirm Label Values, Price per Serving & Save / Log */}
        <div className="lg:col-span-7">
          <section className="nv-card space-y-4 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--nv-ink)]">
                  2. Confirm Packet Values &amp; Calculate ₹ / Serving
                </h2>
                <p className="mt-0.5 text-[11px] text-[var(--nv-ink-muted)]">
                  {draft.sourceProvenance}
                </p>
              </div>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                  draft.verifiedByUser
                    ? "border-[#059669]/40 bg-[#059669]/12 text-[#059669] dark:text-[#34D399]"
                    : "border-[#F59E0B]/40 bg-[#F59E0B]/12 text-[#B45309] dark:text-[#FBBF24]"
                }`}
              >
                {draft.verifiedByUser ? "Confirmed Label" : "Needs Manual Confirmation"}
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <label className="space-y-1 sm:col-span-2">
                <span className="text-[11px] font-semibold text-[var(--nv-ink-muted)]">
                  Product Name
                </span>
                <input
                  type="text"
                  value={draft.name}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, name: e.target.value, verifiedByUser: false }))
                  }
                  placeholder="e.g. Roasted Chana or Masala Oats"
                  className="h-9 w-full rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3 text-xs font-medium text-[var(--nv-ink)]"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-semibold text-[var(--nv-ink-muted)]">
                  Barcode (Optional)
                </span>
                <input
                  type="text"
                  value={draft.barcode || ""}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, barcode: e.target.value }))
                  }
                  placeholder="890..."
                  className="h-9 w-full rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3 font-mono text-xs text-[var(--nv-ink)]"
                />
              </label>
            </div>

            {/* Serving Weight, Total Pack Weight, MRP Price */}
            <div className="grid gap-3 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] p-3 sm:grid-cols-4">
              <label className="space-y-1">
                <span className="text-[11px] font-semibold text-[var(--nv-ink-muted)]">
                  Serving Size (g)
                </span>
                <input
                  type="number"
                  min={1}
                  value={draft.servingGrams}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      servingGrams: Math.max(1, Number(e.target.value) || 1),
                      verifiedByUser: false,
                    }))
                  }
                  className="h-9 w-full rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2.5 text-xs font-semibold tabular-nums text-[var(--nv-ink)]"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-semibold text-[var(--nv-ink-muted)]">
                  Total Pack Wt (g)
                </span>
                <input
                  type="number"
                  min={1}
                  value={draft.packGrams ?? ""}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      packGrams: e.target.value ? Number(e.target.value) : null,
                    }))
                  }
                  placeholder="e.g. 150"
                  className="h-9 w-full rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2.5 text-xs font-semibold tabular-nums text-[var(--nv-ink)]"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-semibold text-[var(--nv-ink-muted)]">
                  Pack Price (₹)
                </span>
                <input
                  type="number"
                  min={0}
                  step="0.5"
                  value={draft.packPriceInr ?? ""}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      packPriceInr: e.target.value ? Number(e.target.value) : null,
                    }))
                  }
                  placeholder="e.g. 40"
                  className="h-9 w-full rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2.5 text-xs font-semibold tabular-nums text-[var(--nv-ink)]"
                />
              </label>
              <div className="flex flex-col justify-center rounded-lg border border-[#E5B869]/30 bg-[#241E14] px-3 py-1.5 text-[#F6F4EE]">
                <span className="text-[10px] uppercase tracking-wider text-[#B6B3AC]">
                  Cost / Serving
                </span>
                <span className="inline-flex items-center gap-0.5 text-sm font-bold tabular-nums text-[#E5B869]">
                  <IndianRupee className="h-3.5 w-3.5" />
                  {draftPriceStats.pricePerServingInr != null
                    ? `${draftPriceStats.pricePerServingInr.toFixed(2)}`
                    : "—"}
                </span>
                {draftPriceStats.servingsPerPack != null && (
                  <span className="text-[10px] text-[#B6B3AC]">
                    ~{draftPriceStats.servingsPerPack} servings/pack
                  </span>
                )}
              </div>
            </div>

            {/* Per-Serving Nutrient Inputs */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              {(
                [
                  ["Calories (kcal)", "caloriesPerServing"],
                  ["Protein (g)", "proteinPerServing"],
                  ["Fiber (g)", "fiberPerServing"],
                  ["Sugar (g)", "sugarPerServing"],
                  ["Sodium (mg)", "sodiumMgPerServing"],
                ] as const
              ).map(([label, key]) => (
                <label key={key} className="space-y-1">
                  <span className="text-[11px] font-semibold text-[var(--nv-ink-muted)]">
                    {label}
                  </span>
                  <input
                    type="number"
                    min={0}
                    step="0.1"
                    value={draft[key]}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        [key]: Math.max(0, Number(e.target.value) || 0),
                        verifiedByUser: false,
                      }))
                    }
                    className="h-9 w-full rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-2.5 text-xs font-semibold tabular-nums text-[var(--nv-ink)]"
                  />
                </label>
              ))}
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <label className="space-y-1 sm:col-span-2">
                <span className="text-[11px] font-semibold text-[var(--nv-ink-muted)]">
                  Printed Ingredients &amp; Allergens (Optional)
                </span>
                <input
                  type="text"
                  value={draft.ingredients || ""}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, ingredients: e.target.value }))
                  }
                  placeholder="Check oil type, added sugar, salt & allergens"
                  className="h-9 w-full rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3 text-xs text-[var(--nv-ink)]"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-semibold text-[var(--nv-ink-muted)]">
                  Date Label Type
                </span>
                <select
                  value={draft.dateLabelKind || "best_before"}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      dateLabelKind: e.target.value as
                        | "best_before"
                        | "use_by"
                        | "not_visible",
                    }))
                  }
                  className="h-9 w-full rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-2.5 text-xs font-medium text-[var(--nv-ink)]"
                >
                  <option value="best_before">Best Before (Quality)</option>
                  <option value="use_by">Use By (Safety Cutoff)</option>
                  <option value="not_visible">Date Not Printed</option>
                </select>
              </label>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-2 border-t border-[var(--nv-border)] pt-3">
              <button
                type="button"
                onClick={handleSaveConfirmedProduct}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#059669] px-4 py-2 text-xs font-bold text-white hover:bg-[#047857] dark:bg-[#10B981] dark:text-[#04140E]"
              >
                <BookmarkCheck className="h-3.5 w-3.5" />
                Save Product for Future Scans
              </button>
              <button
                type="button"
                onClick={() => setCompareA({ ...draft, verifiedByUser: true })}
                className="rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3 py-2 text-xs font-semibold text-[var(--nv-ink)] hover:border-[#059669]"
              >
                Send to Slot A
              </button>
              <button
                type="button"
                onClick={() => setCompareB({ ...draft, verifiedByUser: true })}
                className="rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3 py-2 text-xs font-semibold text-[var(--nv-ink)] hover:border-[#B6842D]"
              >
                Send to Slot B
              </button>

              <div className="ml-auto flex flex-wrap items-center gap-1.5">
                <select
                  aria-label="Meal type"
                  value={mealType}
                  onChange={(e) => setMealType(e.target.value as MealType)}
                  className="h-9 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-2 text-xs text-[var(--nv-ink)]"
                >
                  {MEAL_TYPES.map((m) => (
                    <option key={m} value={m}>
                      {m.replace("_", " ")}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={0.5}
                  max={6}
                  step={0.5}
                  aria-label="Servings count"
                  value={servingsToLog}
                  onChange={(e) =>
                    setServingsToLog(Math.max(0.5, Number(e.target.value) || 1))
                  }
                  className="h-9 w-16 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-2 text-center text-xs font-semibold tabular-nums text-[var(--nv-ink)]"
                />
                <button
                  type="button"
                  disabled={savingToLog}
                  onClick={handleLogConfirmedServing}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#B6842D] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#9E7022] disabled:opacity-60 dark:bg-[#E5B869] dark:text-[#0B0B0D]"
                >
                  {savingToLog ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <PlusCircle className="h-3.5 w-3.5" />
                  )}
                  Log to Today
                </button>
              </div>
            </div>

            {actionMessage && (
              <div className="rounded-xl border border-[#34D399]/35 bg-[#0F281F] px-3.5 py-2 text-xs font-medium text-[#A7F3D0]">
                {actionMessage}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Side-by-Side Shop Comparison Section */}
      <section className="nv-card space-y-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <GitCompareArrows className="h-4 w-4 text-[var(--nv-gold)]" />
              <h2 className="nv-serif text-2xl font-normal text-[var(--nv-ink)]">
                Compare Two Packaged Products Side-by-Side
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-[var(--nv-ink-muted)]">
              Compare sugar, sodium, protein, fiber, and price per equal quantity so smaller label serving sizes don&apos;t mislead you.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setCompareA(HYPOTHETICAL_SNACK_A);
                setCompareB(HYPOTHETICAL_SNACK_B);
                setComparisonBasis("30g");
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#B6842D]/40 bg-[#F5EBD8] px-3 py-1.5 text-xs font-bold text-[#8F651C] hover:opacity-90 dark:border-[#E5B869]/40 dark:bg-[#241E14] dark:text-[#E5B869]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Load Example: Snack A vs Snack B (30 g)
            </button>

            <div className="inline-flex rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] p-0.5 text-xs">
              {(
                [
                  ["30g", "Equal 30 g"],
                  ["100g", "Equal 100 g"],
                  ["serving", "Per Serving"],
                ] as const
              ).map(([basis, label]) => (
                <button
                  key={basis}
                  type="button"
                  onClick={() => setComparisonBasis(basis)}
                  className={`rounded-lg px-2.5 py-1 font-semibold transition-colors ${
                    comparisonBasis === basis
                      ? "bg-[#059669] text-white dark:bg-[#10B981] dark:text-[#04140E]"
                      : "text-[var(--nv-ink-muted)] hover:text-[var(--nv-ink)]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Comparison Headers */}
        <div className="grid gap-3 md:grid-cols-2">
          <div className="rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#059669] dark:text-[#34D399]">
                Product A ({compareMetrics.gramsA} g shown)
              </span>
              {compareA.isHypotheticalExample && (
                <span className="rounded-full bg-[#241E14] px-2 py-0.5 text-[10px] font-semibold text-[#E5B869]">
                  Hypothetical Example
                </span>
              )}
            </div>
            <div className="mt-1 text-base font-bold text-[var(--nv-ink)]">
              {compareA.name}
            </div>
            <div className="mt-0.5 text-[11px] text-[var(--nv-ink-muted)]">
              {compareA.sourceProvenance}
            </div>
          </div>

          <div className="rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#B6842D] dark:text-[#E5B869]">
                Product B ({compareMetrics.gramsB} g shown)
              </span>
              {compareB.isHypotheticalExample && (
                <span className="rounded-full bg-[#241E14] px-2 py-0.5 text-[10px] font-semibold text-[#E5B869]">
                  Hypothetical Example
                </span>
              )}
            </div>
            <div className="mt-1 text-base font-bold text-[var(--nv-ink)]">
              {compareB.name}
            </div>
            <div className="mt-0.5 text-[11px] text-[var(--nv-ink-muted)]">
              {compareB.sourceProvenance}
            </div>
          </div>
        </div>

        {/* Comparison Table */}
        <div className="overflow-x-auto rounded-xl border border-[var(--nv-border)]">
          <table className="w-full min-w-[460px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--nv-border)] bg-[var(--nv-surface-nested)] text-[11px] uppercase tracking-wider text-[var(--nv-ink-muted)]">
                <th className="px-4 py-2.5">Metric</th>
                <th className="px-4 py-2.5">Product A ({compareMetrics.gramsA} g)</th>
                <th className="px-4 py-2.5">Product B ({compareMetrics.gramsB} g)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--nv-border)] font-medium tabular-nums text-[var(--nv-ink)]">
              <tr>
                <td className="px-4 py-2.5 text-[var(--nv-ink-muted)]">Calories</td>
                <td className="px-4 py-2.5">{compareMetrics.a.calories} kcal</td>
                <td className="px-4 py-2.5">{compareMetrics.b.calories} kcal</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[var(--nv-ink-muted)]">Protein</td>
                <td className="px-4 py-2.5">{compareMetrics.a.proteinG} g</td>
                <td className="px-4 py-2.5 font-bold text-[#059669] dark:text-[#34D399]">
                  {compareMetrics.b.proteinG} g
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[var(--nv-ink-muted)]">Fiber</td>
                <td className="px-4 py-2.5">{compareMetrics.a.fiberG} g</td>
                <td className="px-4 py-2.5 font-bold text-[#059669] dark:text-[#34D399]">
                  {compareMetrics.b.fiberG} g
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[var(--nv-ink-muted)]">Sugar</td>
                <td className="px-4 py-2.5">{compareMetrics.a.sugarG} g</td>
                <td className="px-4 py-2.5">{compareMetrics.b.sugarG} g</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[var(--nv-ink-muted)]">Sodium</td>
                <td className="px-4 py-2.5">{compareMetrics.a.sodiumMg} mg</td>
                <td className="px-4 py-2.5">{compareMetrics.b.sodiumMg} mg</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-[var(--nv-ink-muted)]">Cost (₹)</td>
                <td className="px-4 py-2.5">
                  {compareMetrics.a.costInr != null
                    ? `₹${compareMetrics.a.costInr.toFixed(2)}`
                    : "—"}
                </td>
                <td className="px-4 py-2.5">
                  {compareMetrics.b.costInr != null
                    ? `₹${compareMetrics.b.costInr.toFixed(2)}`
                    : "—"}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Honest Trade-off Callout */}
        <div className="rounded-xl border border-[#059669]/30 bg-[#059669]/8 px-4 py-3 text-xs font-medium text-[var(--nv-ink)]">
          {compareMetrics.summary}
        </div>
      </section>
    </div>
  );
}
