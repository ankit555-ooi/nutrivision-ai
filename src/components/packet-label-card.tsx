"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, Clock, Edit3, PackageCheck } from "lucide-react";
import type { FoodAnalysisResult, PacketLabelData } from "@/types/nutrition";

type CookedWindow = "under_1h" | "2_to_4h" | "today_earlier" | "yesterday";
type StorageWay = "room" | "fridge" | "freezer";

export function PacketLabelAndSafetyCard({
  analysis,
  onUpdateAnalysis,
}: {
  analysis: FoodAnalysisResult;
  onUpdateAnalysis: (next: FoodAnalysisResult) => void;
}) {
  const pkg = analysis.packetLabelData;
  const isPackaged =
    Boolean(pkg?.isPackagedProduct) ||
    analysis.expiryAndLabelInfo?.labelType === "labelled_packaged";

  // Packaged food editable confirmation state
  const [editing, setEditing] = useState(Boolean(pkg?.needsUserConfirmation));
  const [servingText, setServingText] = useState(
    pkg?.servingSizeText || analysis.estimatedServingSize.description || "30 g"
  );
  const [servingGrams, setServingGrams] = useState<string>(
    String(pkg?.servingSizeValue ?? analysis.estimatedServingSize.gramsEstimate ?? 30)
  );
  const [sugarServing, setSugarServing] = useState<string>(
    pkg?.perServing?.sugarG !== undefined && pkg?.perServing?.sugarG !== null
      ? String(pkg.perServing.sugarG)
      : analysis.macros.sugarGrams
        ? String(analysis.macros.sugarGrams.value)
        : ""
  );
  const [sodiumServing, setSodiumServing] = useState<string>(
    pkg?.perServing?.sodiumMg !== undefined && pkg?.perServing?.sodiumMg !== null
      ? String(pkg.perServing.sodiumMg)
      : analysis.macros.sodiumMg
        ? String(analysis.macros.sodiumMg.value)
        : ""
  );
  const [ingredients, setIngredients] = useState(pkg?.ingredientsText || "");
  const [dateKind, setDateKind] = useState<"best_before" | "use_by" | "not_visible">(
    pkg?.dateLabelType ||
      (analysis.expiryAndLabelInfo?.dateLabelKind === "best_before"
        ? "best_before"
        : analysis.expiryAndLabelInfo?.dateLabelKind === "use_by"
          ? "use_by"
          : "not_visible")
  );
  const [dateText, setDateText] = useState(
    pkg?.extractedDateText || analysis.expiryAndLabelInfo?.expiryDate || ""
  );
  const [confirmedSaved, setConfirmedSaved] = useState(false);

  // Fresh food cooked-when & stored-how questions
  const [cookedWhen, setCookedWhen] = useState<CookedWindow>("under_1h");
  const [storedHow, setStoredHow] = useState<StorageWay>("room");

  const handleConfirmPacket = () => {
    const numServing = Number(servingGrams) || analysis.estimatedServingSize.gramsEstimate || 30;
    const sugarVal = sugarServing.trim() === "" ? null : Math.max(0, Number(sugarServing) || 0);
    const sodiumVal = sodiumServing.trim() === "" ? null : Math.max(0, Number(sodiumServing) || 0);

    const updatedPkg: PacketLabelData = {
      isPackagedProduct: true,
      brandOrProductName: pkg?.brandOrProductName || analysis.primaryFood,
      servingSizeText: servingText.trim() || `${numServing} g`,
      servingSizeValue: numServing,
      servingSizeUnit: pkg?.servingSizeUnit || "g",
      per100g: pkg?.per100g,
      perServing: {
        calories: pkg?.perServing?.calories ?? analysis.macros.calories.value,
        proteinG: pkg?.perServing?.proteinG ?? analysis.macros.proteinGrams.value,
        carbsG: pkg?.perServing?.carbsG ?? analysis.macros.carbohydratesGrams.value,
        sugarG: sugarVal,
        satFatG: pkg?.perServing?.satFatG ?? analysis.macros.saturatedFatGrams?.value ?? null,
        sodiumMg: sodiumVal,
      },
      ingredientsText: ingredients.trim(),
      dateLabelType: dateKind,
      extractedDateText: dateText.trim() || null,
      needsUserConfirmation: false,
    };

    const next: FoodAnalysisResult = {
      ...analysis,
      packetLabelData: updatedPkg,
      macros: {
        ...analysis.macros,
        ...(sugarVal !== null
          ? {
              sugarGrams: {
                value: sugarVal,
                min: sugarVal,
                max: sugarVal,
                unit: "g",
                basis: "verified_reference",
              },
            }
          : {}),
        ...(sodiumVal !== null
          ? {
              sodiumMg: {
                value: sodiumVal,
                min: sodiumVal,
                max: sodiumVal,
                unit: "mg",
                basis: "verified_reference",
              },
            }
          : {}),
      },
      expiryAndLabelInfo: {
        labelType: "labelled_packaged",
        dateLabelKind: dateKind === "not_visible" ? "unclear" : dateKind,
        manufacturingDate: analysis.expiryAndLabelInfo?.manufacturingDate ?? null,
        expiryDate: dateText.trim() || null,
        expiryStatus: dateText.trim() ? "fresh_safe" : "date_not_visible",
        shelfLifeWindow:
          analysis.expiryAndLabelInfo?.shelfLifeWindow ||
          "Follow printed pack storage instructions.",
        guidanceNote:
          dateKind === "use_by"
            ? "FSSAI Use By is a strict safety cutoff — do not consume past this date."
            : dateKind === "best_before"
              ? "FSSAI Best Before indicates peak quality; inspect seal, smell & texture before consuming."
              : "Date not confirmed from photo — inspect printed stamp directly on pack.",
      },
    };

    onUpdateAnalysis(next);
    setEditing(false);
    setConfirmedSaved(true);
    setTimeout(() => setConfirmedSaved(false), 3000);
  };

  if (!isPackaged) {
    const riskyRoomHold =
      storedHow === "room" &&
      (cookedWhen === "2_to_4h" || cookedWhen === "today_earlier" || cookedWhen === "yesterday");

    return (
      <div className="nv-card-nested space-y-2.5 p-3.5 text-xs">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-bold text-[var(--nv-ink)]">
            <Clock className="h-3.5 w-3.5 text-[var(--nv-gold)]" />
            Fresh Food Hygiene Check (ICMR-NIN / FSSAI)
          </span>
          <span className="text-[10px] text-[var(--nv-ink-muted)]">
            Photo cannot certify safety
          </span>
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[10.5px] font-semibold text-[var(--nv-ink-muted)]">
              When was it cooked / cut?
            </label>
            <select
              value={cookedWhen}
              onChange={(e) => setCookedWhen(e.target.value as CookedWindow)}
              aria-label="When was food cooked"
              className="h-8 w-full rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2 text-[11.5px] text-[var(--nv-ink)]"
            >
              <option value="under_1h">Freshly made (&lt; 1 hour ago)</option>
              <option value="2_to_4h">2–4 hours ago</option>
              <option value="today_earlier">Earlier today (&gt; 4 hrs)</option>
              <option value="yesterday">Yesterday / Leftover</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[10.5px] font-semibold text-[var(--nv-ink-muted)]">
              How was it stored?
            </label>
            <select
              value={storedHow}
              onChange={(e) => setStoredHow(e.target.value as StorageWay)}
              aria-label="How was food stored"
              className="h-8 w-full rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2 text-[11.5px] text-[var(--nv-ink)]"
            >
              <option value="room">Room temperature</option>
              <option value="fridge">Refrigerated (≤ 4°C)</option>
              <option value="freezer">Frozen (-18°C)</option>
            </select>
          </div>
        </div>

        <div
          className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-[11.5px] ${
            riskyRoomHold
              ? "border-[#EF4444]/40 bg-[#EF4444]/10 text-[#B91C1C] dark:text-[#FCA5A5]"
              : "border-[#059669]/30 bg-[#059669]/8 text-[var(--nv-ink-muted)]"
          }`}
        >
          {riskyRoomHold ? (
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#059669] dark:text-[#34D399]" />
          )}
          <span>
            {riskyRoomHold
              ? "Cooked rice, dal, dairy, or paneer left at room temperature for >2 hours enters the rapid bacterial zone. Discard perishable items if held unrefrigerated overnight, or verify smell/heat thoroughly if just past 2h."
              : storedHow === "fridge"
                ? "Chilled storage slows spoilage (typically 2–3 days for cooked dal/sabzi). Check smell, slime, or sourness before reheating to 74°C."
                : "Consuming freshly prepared food promptly is safest. A photo alone cannot rule out microbial contamination."}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="nv-card-nested space-y-3 p-3.5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <PackageCheck className="h-4 w-4 text-[#059669] dark:text-[#34D399]" />
          <span className="font-bold text-[var(--nv-ink)]">
            Packet Label Breakdown (Per Serving vs 100g)
          </span>
        </div>
        <button
          type="button"
          onClick={() => setEditing((v) => !v)}
          className="inline-flex items-center gap-1 rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--nv-ink)] hover:border-[var(--nv-gold)]"
        >
          <Edit3 className="h-3 w-3" />
          {editing ? "Close Edit" : "Confirm / Edit Text"}
        </button>
      </div>

      {/* Per Serving vs Per 100g Comparison Strip */}
      <div className="grid grid-cols-2 gap-2 tabular-nums">
        <div className="rounded-xl border border-[#059669]/30 bg-[var(--nv-surface)] p-2.5">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#059669] dark:text-[#34D399]">
            Per Actual Serving ({servingText})
          </div>
          <div className="mt-1 space-y-0.5 text-[11.5px]">
            <div>
              Sugar:{" "}
              <strong className="text-[var(--nv-ink)]">
                {sugarServing ? `${sugarServing} g` : "Not read"}
              </strong>
            </div>
            <div>
              Sodium:{" "}
              <strong className="text-[var(--nv-ink)]">
                {sodiumServing ? `${sodiumServing} mg` : "Not read"}
              </strong>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface)] p-2.5">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--nv-ink-muted)]">
            Per 100 g / 100 ml
          </div>
          <div className="mt-1 space-y-0.5 text-[11.5px]">
            <div>
              Sugar:{" "}
              <strong className="text-[var(--nv-ink)]">
                {pkg?.per100g?.sugarG !== null && pkg?.per100g?.sugarG !== undefined
                  ? `${pkg.per100g.sugarG} g`
                  : "Check panel"}
              </strong>
            </div>
            <div>
              Sodium:{" "}
              <strong className="text-[var(--nv-ink)]">
                {pkg?.per100g?.sodiumMg !== null && pkg?.per100g?.sodiumMg !== undefined
                  ? `${pkg.per100g.sodiumMg} mg`
                  : "Check panel"}
              </strong>
            </div>
          </div>
        </div>
      </div>

      {/* Date Stamp Distinguishing FSSAI Best Before vs Use By */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface)] px-3 py-2">
        <div>
          <span className="font-semibold text-[var(--nv-ink)]">
            {dateKind === "use_by"
              ? "FSSAI Use By (Safety Cutoff):"
              : dateKind === "best_before"
                ? "FSSAI Best Before (Peak Quality):"
                : "Date Stamp Unclear:"}
          </span>{" "}
          <span className="font-mono text-[var(--nv-gold)]">
            {dateText.trim() || "Not visible — confirm below"}
          </span>
        </div>
        {confirmedSaved && (
          <span className="text-[11px] font-bold text-[#059669] dark:text-[#34D399]">
            Confirmed ✓
          </span>
        )}
      </div>

      {editing && (
        <div className="space-y-2.5 border-t border-[var(--nv-border)] pt-2.5">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-[10px] font-semibold text-[var(--nv-ink-muted)]">
                Serving Label
              </label>
              <input
                type="text"
                value={servingText}
                onChange={(e) => setServingText(e.target.value)}
                className="h-8 w-full rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2 text-xs text-[var(--nv-ink)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-semibold text-[var(--nv-ink-muted)]">
                Serving (g/ml)
              </label>
              <input
                type="number"
                value={servingGrams}
                onChange={(e) => setServingGrams(e.target.value)}
                className="h-8 w-full rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2 text-xs text-[var(--nv-ink)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-semibold text-[var(--nv-ink-muted)]">
                Sugar / Serving (g)
              </label>
              <input
                type="number"
                step="0.1"
                value={sugarServing}
                onChange={(e) => setSugarServing(e.target.value)}
                placeholder="e.g. 8"
                className="h-8 w-full rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2 text-xs text-[var(--nv-ink)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-semibold text-[var(--nv-ink-muted)]">
                Sodium / Serving (mg)
              </label>
              <input
                type="number"
                value={sodiumServing}
                onChange={(e) => setSodiumServing(e.target.value)}
                placeholder="e.g. 240"
                className="h-8 w-full rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2 text-xs text-[var(--nv-ink)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-semibold text-[var(--nv-ink-muted)]">
                Date Label Type
              </label>
              <select
                value={dateKind}
                onChange={(e) =>
                  setDateKind(e.target.value as "best_before" | "use_by" | "not_visible")
                }
                className="h-8 w-full rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2 text-xs text-[var(--nv-ink)]"
              >
                <option value="best_before">Best Before</option>
                <option value="use_by">Use By (Strict)</option>
                <option value="not_visible">Unclear / Not Visible</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-semibold text-[var(--nv-ink-muted)]">
                Printed Date Read
              </label>
              <input
                type="text"
                value={dateText}
                onChange={(e) => setDateText(e.target.value)}
                placeholder="e.g. 15/03/2027"
                className="h-8 w-full rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2 text-xs text-[var(--nv-ink)]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[10px] font-semibold text-[var(--nv-ink-muted)]">
              Extracted Ingredients List (Confirm / Correct)
            </label>
            <textarea
              rows={2}
              value={ingredients}
              onChange={(e) => setIngredients(e.target.value)}
              placeholder="e.g. Whole wheat flour (55%), palmolein oil, sugar, salt..."
              className="w-full rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2.5 py-1.5 text-[11.5px] text-[var(--nv-ink)]"
            />
          </div>

          <button
            type="button"
            onClick={handleConfirmPacket}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#059669] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#047857] dark:bg-[#10B981] dark:text-[#04140E]"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Confirm Packet Values
          </button>
        </div>
      )}
    </div>
  );
}
