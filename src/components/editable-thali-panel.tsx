"use client";

import { useMemo, useState } from "react";
import { BookmarkPlus, Database, Mic, MicOff, Minus, Plus, SlidersHorizontal, Trash2 } from "lucide-react";
import {
  extractEditableItems,
  INDIAN_FOOD_DB,
  INDIAN_FOOD_DB_VERSION,
  OIL_GHEE_OPTIONS,
  recalculateAnalysisFromItems,
  type EditablePlateItem,
  type OilGheeLevel,
} from "@/lib/indian-food-db";
import {
  createRecipeFromItems,
  saveKitchenRecipe,
} from "@/lib/kitchen-memory";
import { parseHinglishCorrection } from "@/lib/hinglish-parser";
import { useVoiceDishInput } from "@/lib/use-voice-input";
import type { FoodAnalysisResult } from "@/types/nutrition";

export function EditableThaliPanel({
  analysis,
  language,
  onRecalculated,
}: {
  analysis: FoodAnalysisResult;
  language: "en" | "hi";
  onRecalculated: (updated: FoodAnalysisResult) => void;
}) {
  const [selectedAddId, setSelectedAddId] = useState<string>(INDIAN_FOOD_DB[0].id);
  const [voiceCommand, setVoiceCommand] = useState("");
  const [voiceFeedback, setVoiceFeedback] = useState<string | null>(null);
  const [savedToKitchenMsg, setSavedToKitchenMsg] = useState<string | null>(null);

  const items = useMemo(() => extractEditableItems(analysis), [analysis]);
  const oilLevel: OilGheeLevel = analysis.oilGheeLevel ?? "medium";

  const commitChanges = (
    nextItems: EditablePlateItem[],
    nextOil: OilGheeLevel
  ) => {
    const safeItems = nextItems.length > 0 ? nextItems : items;
    const updated = recalculateAnalysisFromItems({
      baseAnalysis: analysis,
      items: safeItems,
      oilLevel: nextOil,
    });
    onRecalculated(updated);
  };

  const applyHinglishText = (spokenText: string) => {
    setVoiceCommand(spokenText);
    const parsed = parseHinglishCorrection(spokenText, items, oilLevel);
    if (parsed.appliedActions.length === 0) {
      setVoiceFeedback(
        language === "hi"
          ? 'समझ नहीं आया — उदाहरण: "do roti aur ek katori dal"'
          : 'Try phrases like "do roti aur ek katori dal" or "ek chammach ghee"'
      );
      return;
    }
    commitChanges(parsed.updatedItems, parsed.updatedOilLevel ?? oilLevel);
    setVoiceFeedback(`Applied: ${parsed.appliedActions.join(" • ")}`);
    setTimeout(() => setVoiceFeedback(null), 4000);
  };

  const {
    supported: voiceSupported,
    listening: voiceListening,
    toggleListening,
  } = useVoiceDishInput((transcript) => applyHinglishText(transcript), "hi-IN");

  // Hide oil/ghee prompt automatically for pure single raw fruit scans
  const isPureRawFruit =
    items.length === 1 &&
    (items[0].dbFoodId === "fresh_fruit" ||
      items[0].category.toLowerCase().includes("fruit"));

  const adjustQty = (index: number, delta: number) => {
    const next = items.map((item, idx) => {
      if (idx !== index) return item;
      const newQty = Math.max(0.5, Math.round((item.quantity + delta) * 2) / 2);
      return { ...item, quantity: newQty };
    });
    commitChanges(next, oilLevel);
  };

  const adjustGramsPerUnit = (index: number, grams: number) => {
    if (!Number.isFinite(grams) || grams < 5 || grams > 2000) return;
    const next = items.map((item, idx) =>
      idx === index ? { ...item, gramsPerUnit: Math.round(grams) } : item
    );
    commitChanges(next, oilLevel);
  };

  const removeItem = (index: number) => {
    if (items.length <= 1) return;
    const next = items.filter((_, idx) => idx !== index);
    commitChanges(next, oilLevel);
  };

  const addDbItem = () => {
    const entry = INDIAN_FOOD_DB.find((e) => e.id === selectedAddId);
    if (!entry) return;
    const existingIdx = items.findIndex((i) => i.dbFoodId === entry.id);
    if (existingIdx !== -1) {
      adjustQty(existingIdx, 1);
      return;
    }
    const next: EditablePlateItem[] = [
      ...items,
      {
        id: `${Date.now()}-${entry.id}`,
        name: entry.name,
        category: entry.category,
        quantity: 1,
        householdUnit: entry.householdUnit,
        gramsPerUnit: entry.gramsPerUnit,
        dbFoodId: entry.id,
        confidence: 100,
        confidenceLabel: "high",
        visualCues: `User added ${entry.householdUnit} (${entry.gramsPerUnit} g)`,
      },
    ];
    commitChanges(next, oilLevel);
  };

  return (
    <div className="space-y-3 rounded-2xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <SlidersHorizontal className="h-3.5 w-3.5 text-[#059669] dark:text-[#34D399]" />
          <span className="text-xs font-bold text-[var(--nv-ink)]">
            {language === "hi"
              ? "थाली के आइटम और मात्रा बदलें (तुरंत री-कैलकुलेट)"
              : "Edit Detected Items & Household Portions"}
          </span>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2 py-0.5 font-mono text-[9.5px] font-semibold text-[var(--nv-ink-muted)]">
          <Database className="h-2.5 w-2.5 text-[#059669] dark:text-[#34D399]" />
          {analysis.nutritionDbVersion || INDIAN_FOOD_DB_VERSION}
        </span>
      </div>

      {/* Hindi & Hinglish Voice / Quick Portion Correction Bar */}
      <div className="space-y-1.5 rounded-xl border border-[#059669]/25 bg-[var(--nv-surface)] p-2.5">
        <div className="flex items-center gap-1.5">
          <input
            type="text"
            value={voiceCommand}
            onChange={(e) => setVoiceCommand(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                applyHinglishText(voiceCommand);
              }
            }}
            placeholder={
              voiceListening
                ? "Listening… 'do roti aur ek katori dal'"
                : 'Hindi/Hinglish voice edit: e.g. "do roti aur ek katori dal"'
            }
            aria-label="Hindi or Hinglish portion correction"
            className="h-8 min-w-0 flex-1 rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-2.5 text-[11.5px] text-[var(--nv-ink)] outline-none focus:border-[#059669]"
          />
          {voiceSupported && (
            <button
              type="button"
              onClick={toggleListening}
              aria-label={voiceListening ? "Stop Hindi voice edit" : "Speak Hindi or Hinglish"}
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                voiceListening
                  ? "animate-pulse border-[#EF4444] bg-[#EF4444]/15 text-[#EF4444]"
                  : "border-[var(--nv-border)] bg-[var(--nv-surface-nested)] text-[#059669] dark:text-[#34D399]"
              }`}
            >
              {voiceListening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
            </button>
          )}
          <button
            type="button"
            onClick={() => applyHinglishText(voiceCommand)}
            className="h-8 shrink-0 rounded-lg bg-[#059669] px-2.5 text-[11px] font-bold text-white hover:bg-[#047857] dark:bg-[#10B981] dark:text-[#04140E]"
          >
            Apply
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1 text-[10px]">
          <span className="text-[var(--nv-ink-muted)]">Try Hinglish:</span>
          {[
            "do roti aur ek katori dal",
            "aadha katori rice aur ek katori dahi",
            "ek chammach ghee",
          ].map((phrase) => (
            <button
              key={phrase}
              type="button"
              onClick={() => applyHinglishText(phrase)}
              className="rounded-full border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-2 py-0.5 text-[var(--nv-ink-muted)] hover:border-[#059669] hover:text-[var(--nv-ink)]"
            >
              &ldquo;{phrase}&rdquo;
            </button>
          ))}
        </div>

        {voiceFeedback && (
          <div className="text-[11px] font-semibold text-[#059669] dark:text-[#34D399]">
            {voiceFeedback}
          </div>
        )}
      </div>

      {/* Individual Dish Rows */}
      <div className="space-y-1.5">
        {items.map((item, idx) => {
          const itemGrams = Math.round(item.quantity * item.gramsPerUnit);
          return (
            <div
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2.5 py-2 text-xs"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="truncate font-semibold text-[var(--nv-ink)]">
                    {item.name}
                  </span>
                  {item.dbFoodId && (
                    <span className="shrink-0 rounded bg-[#059669]/12 px-1.5 py-0.2 font-mono text-[9px] font-bold text-[#059669] dark:text-[#34D399]">
                      DB
                    </span>
                  )}
                </div>
                <div className="mt-0.5 flex items-center gap-1.5 text-[10.5px] text-[var(--nv-ink-muted)]">
                  <span>
                    {item.quantity} {item.householdUnit}
                  </span>
                  <span>•</span>
                  <label className="inline-flex items-center gap-1">
                    <input
                      type="number"
                      min={10}
                      max={1500}
                      step={5}
                      value={item.gramsPerUnit}
                      onChange={(e) =>
                        adjustGramsPerUnit(idx, Number(e.target.value))
                      }
                      aria-label={`Grams per ${item.householdUnit} for ${item.name}`}
                      className="w-12 rounded border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-1 py-0.2 text-center font-mono text-[10px] text-[var(--nv-ink)]"
                    />
                    <span>g/{item.householdUnit} ({itemGrams}g total)</span>
                  </label>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => adjustQty(idx, -0.5)}
                  aria-label={`Decrease ${item.name}`}
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] text-[var(--nv-ink)] hover:border-[#059669]"
                >
                  <Minus className="h-3 w-3" />
                </button>
                <span className="min-w-[34px] text-center font-mono text-xs font-bold tabular-nums text-[var(--nv-ink)]">
                  {item.quantity}
                </span>
                <button
                  type="button"
                  onClick={() => adjustQty(idx, 0.5)}
                  aria-label={`Increase ${item.name}`}
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] text-[var(--nv-ink)] hover:border-[#059669]"
                >
                  <Plus className="h-3 w-3" />
                </button>
                {items.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeItem(idx)}
                    aria-label={`Remove ${item.name}`}
                    className="ml-1 flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--nv-border)] text-[var(--nv-ink-muted)] hover:border-[#EF4444] hover:text-[#EF4444]"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Missed Thali Item from Verified Indian DB */}
      <div className="flex flex-wrap items-center gap-1.5">
        <select
          value={selectedAddId}
          onChange={(e) => setSelectedAddId(e.target.value)}
          aria-label="Add Indian food item from verified database"
          className="h-8 min-w-0 flex-1 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2.5 text-[11.5px] text-[var(--nv-ink)] outline-none"
        >
          {INDIAN_FOOD_DB.map((entry) => (
            <option key={entry.id} value={entry.id}>
              {entry.name} (1 {entry.householdUnit} · {entry.gramsPerUnit}g)
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={addDbItem}
          className="inline-flex h-8 shrink-0 items-center gap-1 rounded-xl border border-[#059669]/35 bg-[#059669]/12 px-3 text-[11.5px] font-bold text-[#059669] hover:bg-[#059669]/20 dark:border-[#34D399]/35 dark:text-[#34D399]"
        >
          <Plus className="h-3.5 w-3.5" />
          {language === "hi" ? "जोड़ें" : "Add Item"}
        </button>
      </div>

      {/* Quick Hidden-Ingredient Prompt: Oil / Ghee */}
      {!isPureRawFruit && (
        <div className="space-y-1.5 border-t border-[var(--nv-border)] pt-2.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-[var(--nv-ink)]">
              {language === "hi"
                ? "कितना तेल या घी इस्तेमाल हुआ?"
                : "Quick check: How much oil or ghee?"}
            </span>
            <span className="text-[10px] text-[var(--nv-ink-muted)]">
              {language === "hi" ? "कैलोरी अपडेट होती है" : "Updates fat & kcal"}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {OIL_GHEE_OPTIONS.map((opt) => {
              const active = oilLevel === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => commitChanges(items, opt.id)}
                  className={`rounded-xl border px-2 py-1.5 text-left transition-colors ${
                    active
                      ? "border-[#D97706] bg-[#F59E0B]/15 text-[var(--nv-ink)] dark:border-[#E5B869]"
                      : "border-[var(--nv-border)] bg-[var(--nv-surface)] text-[var(--nv-ink-muted)] hover:text-[var(--nv-ink)]"
                  }`}
                >
                  <div className="text-[11px] font-bold">
                    {language === "hi" ? opt.hiLabel : opt.label}
                  </div>
                  <div className="text-[9.5px] opacity-80">{opt.hint}</div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Save Edited Thali to My Kitchen (Priority 2: Family Recipe Memory) */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--nv-border)] pt-2.5 text-[11px]">
        <span className="text-[var(--nv-ink-muted)]">
          Eat this home meal often? Save once for 1-tap logging.
        </span>
        <button
          type="button"
          onClick={() => {
            const recipe = createRecipeFromItems({
              name: analysis.primaryFood.slice(0, 48),
              tag: "Family Kitchen",
              items,
              oilLevel,
            });
            saveKitchenRecipe(recipe);
            setSavedToKitchenMsg(`Saved "${recipe.name}" to My Kitchen ✓`);
            setTimeout(() => setSavedToKitchenMsg(null), 3500);
          }}
          className="inline-flex items-center gap-1 rounded-lg border border-[#D97706]/40 bg-[#F59E0B]/12 px-2.5 py-1 font-bold text-[#B45309] hover:bg-[#F59E0B]/20 dark:text-[#F3CA7A]"
        >
          <BookmarkPlus className="h-3.5 w-3.5" />
          Save to My Kitchen
        </button>
      </div>
      {savedToKitchenMsg && (
        <div className="text-[11px] font-semibold text-[#059669] dark:text-[#34D399]">
          {savedToKitchenMsg}
        </div>
      )}
    </div>
  );
}
