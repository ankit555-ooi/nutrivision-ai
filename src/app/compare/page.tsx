"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import {
  ArrowLeftRight,
  Camera,
  CheckCircle2,
  GitCompareArrows,
  Loader2,
  Scale,
  X,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { prepareFoodImageForUpload } from "@/lib/image-utils";
import { loadFoodScans, loadUserProfile } from "@/lib/data-store";
import type { FoodComparisonResult } from "@/types/nutrition";

export default function ComparePage() {
  const [foodA, setFoodA] = useState(
    "2 Whole-Wheat Rotis, Dal Tadka & Paneer Tikka (1 thali)"
  );
  const [foodB, setFoodB] = useState(
    "Paneer Butter Masala with 2 Butter Naans (1 serving)"
  );
  const [packetFileA, setPacketFileA] = useState<File | null>(null);
  const [packetPreviewA, setPacketPreviewA] = useState<string | null>(null);
  const [packetFileB, setPacketFileB] = useState<File | null>(null);
  const [packetPreviewB, setPacketPreviewB] = useState<string | null>(null);
  const fileRefA = useRef<HTMLInputElement | null>(null);
  const fileRefB = useRef<HTMLInputElement | null>(null);
  const [recentFoods, setRecentFoods] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<FoodComparisonResult | null>(null);

  const handlePacketPick = (
    side: "A" | "B",
    e: ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const url = URL.createObjectURL(file);
    if (side === "A") {
      if (packetPreviewA) URL.revokeObjectURL(packetPreviewA);
      setPacketFileA(file);
      setPacketPreviewA(url);
    } else {
      if (packetPreviewB) URL.revokeObjectURL(packetPreviewB);
      setPacketFileB(file);
      setPacketPreviewB(url);
    }
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      const aParam = new URLSearchParams(window.location.search).get("a");
      if (aParam && aParam.trim()) {
        queueMicrotask(() => setFoodA(aParam.trim()));
      }
    }
    const loadRecent = async () => {
      const { scans } = await loadFoodScans();
      setRecentFoods(
        Array.from(new Set(scans.map((d) => d.primary_food).filter(Boolean)))
      );
    };
    loadRecent();
  }, []);

  const handleCompare = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!packetFileA && !foodA.trim()) {
      setError("Upload Packet A or enter Product A name.");
      return;
    }
    if (!packetFileB && !foodB.trim()) {
      setError("Upload Packet B or enter Product B name.");
      return;
    }

    setLoading(true);
    try {
      const profRes = await loadUserProfile();
      let res: Response;
      if (packetFileA || packetFileB) {
        const fd = new FormData();
        fd.append("foodA", foodA.trim() || "Product Packet A");
        fd.append("foodB", foodB.trim() || "Product Packet B");
        if (packetFileA) {
          const prepA = await prepareFoodImageForUpload(packetFileA);
          fd.append("imageA", prepA.uploadFile);
        }
        if (packetFileB) {
          const prepB = await prepareFoodImageForUpload(packetFileB);
          fd.append("imageB", prepB.uploadFile);
        }
        fd.append("profileJson", JSON.stringify(profRes.profile));
        res = await fetch("/api/compare-foods", {
          method: "POST",
          body: fd,
        });
      } else {
        res = await fetch("/api/compare-foods", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            foodA: foodA.trim(),
            foodB: foodB.trim(),
            profile: profRes.profile,
          }),
        });
      }
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Comparison failed.");
        return;
      }
      setResult(json.comparison as FoodComparisonResult);
    } catch {
      setError("Network error during comparison.");
    } finally {
      setLoading(false);
    }
  };

  const chartData = result
    ? [
        {
          metric: "Protein (g)",
          [result.foodA.name]: result.foodA.proteinGrams,
          [result.foodB.name]: result.foodB.proteinGrams,
        },
        {
          metric: "Carbs (g)",
          [result.foodA.name]: result.foodA.carbohydratesGrams,
          [result.foodB.name]: result.foodB.carbohydratesGrams,
        },
        {
          metric: "Fat (g)",
          [result.foodA.name]: result.foodA.fatGrams,
          [result.foodB.name]: result.foodB.fatGrams,
        },
        {
          metric: "Fiber (g)",
          [result.foodA.name]: result.foodA.fiberGrams,
          [result.foodB.name]: result.foodB.fiberGrams,
        },
      ]
    : [];

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--nv-ink)]">
          Compare two shop packets or meals
        </h1>
        <p className="mt-1 text-sm text-[var(--nv-ink-muted)]">
          Upload nutrition panels of two real packets or type dishes — compare{" "}
          <strong>per equal 100 g</strong> and <strong>per actual serving</strong> with clear trade-offs.
        </p>
      </div>

      <form onSubmit={handleCompare} className="nv-card space-y-4 p-6">
        <div className="grid items-start gap-4 md:grid-cols-11">
          <div className="space-y-2 md:col-span-5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="food-a-input"
                className="block text-xs font-semibold uppercase tracking-wider text-[var(--nv-ink-muted)]"
              >
                Product / Option A
              </label>
              <button
                type="button"
                onClick={() => fileRefA.current?.click()}
                className="inline-flex items-center gap-1 rounded-full border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-2.5 py-1 text-[11px] font-semibold text-[var(--nv-ink)] hover:border-[#059669]"
              >
                <Camera className="h-3 w-3 text-[#059669] dark:text-[#34D399]" />
                {packetFileA ? "Change Packet A" : "Scan Packet A"}
              </button>
              <input
                ref={fileRefA}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/heic"
                capture="environment"
                onChange={(e) => handlePacketPick("A", e)}
                className="hidden"
              />
            </div>
            {packetPreviewA && (
              <div className="relative flex items-center gap-2 rounded-xl border border-[#059669]/35 bg-[var(--nv-surface-nested)] p-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={packetPreviewA}
                  alt="Packet A preview"
                  className="h-12 w-12 rounded-lg object-cover"
                />
                <span className="truncate text-xs font-medium text-[var(--nv-ink)]">
                  Packet A photo ready
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (packetPreviewA) URL.revokeObjectURL(packetPreviewA);
                    setPacketFileA(null);
                    setPacketPreviewA(null);
                  }}
                  aria-label="Remove Packet A photo"
                  className="ml-auto rounded p-1 text-[var(--nv-ink-muted)] hover:text-[#EF4444]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
            <input
              id="food-a-input"
              type="text"
              value={foodA}
              onChange={(e) => setFoodA(e.target.value)}
              placeholder="e.g. Unsalted Roasted Makhana or Packet A"
              className="w-full rounded-xl border border-[var(--nv-border)] bg-[var(--nv-bg)] px-3.5 py-2.5 text-sm text-[var(--nv-ink)] outline-none focus:border-[#4C9A52]"
            />
            {recentFoods.length > 0 && (
              <select
                aria-label="Pick Food A from recent scans"
                onChange={(e) => {
                  if (e.target.value) setFoodA(e.target.value);
                }}
                value=""
                className="mt-2 w-full rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2.5 py-1.5 text-xs text-[var(--nv-ink-muted)]"
              >
                <option value="">Or choose from your recent scans…</option>
                {recentFoods.map((f) => (
                  <option key={`a-${f}`} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex justify-center md:col-span-1">
            <button
              type="button"
              onClick={() => {
                const tmp = foodA;
                setFoodA(foodB);
                setFoodB(tmp);
              }}
              aria-label="Swap foods"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--nv-border)] bg-[var(--nv-bg)] text-[var(--nv-ink)] hover:bg-[var(--nv-mint)]/50"
            >
              <ArrowLeftRight className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-2 md:col-span-5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="food-b-input"
                className="block text-xs font-semibold uppercase tracking-wider text-[var(--nv-ink-muted)]"
              >
                Product / Option B
              </label>
              <button
                type="button"
                onClick={() => fileRefB.current?.click()}
                className="inline-flex items-center gap-1 rounded-full border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-2.5 py-1 text-[11px] font-semibold text-[var(--nv-ink)] hover:border-[#059669]"
              >
                <Camera className="h-3 w-3 text-[#059669] dark:text-[#34D399]" />
                {packetFileB ? "Change Packet B" : "Scan Packet B"}
              </button>
              <input
                ref={fileRefB}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/heic"
                capture="environment"
                onChange={(e) => handlePacketPick("B", e)}
                className="hidden"
              />
            </div>
            {packetPreviewB && (
              <div className="relative flex items-center gap-2 rounded-xl border border-[#059669]/35 bg-[var(--nv-surface-nested)] p-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={packetPreviewB}
                  alt="Packet B preview"
                  className="h-12 w-12 rounded-lg object-cover"
                />
                <span className="truncate text-xs font-medium text-[var(--nv-ink)]">
                  Packet B photo ready
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (packetPreviewB) URL.revokeObjectURL(packetPreviewB);
                    setPacketFileB(null);
                    setPacketPreviewB(null);
                  }}
                  aria-label="Remove Packet B photo"
                  className="ml-auto rounded p-1 text-[var(--nv-ink-muted)] hover:text-[#EF4444]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
            <input
              id="food-b-input"
              type="text"
              value={foodB}
              onChange={(e) => setFoodB(e.target.value)}
              placeholder="e.g. Baked Whole-Wheat Crackers or Packet B"
              className="w-full rounded-xl border border-[var(--nv-border)] bg-[var(--nv-bg)] px-3.5 py-2.5 text-sm text-[var(--nv-ink)] outline-none focus:border-[#4C9A52]"
            />
            {recentFoods.length > 0 && (
              <select
                aria-label="Pick Food B from recent scans"
                onChange={(e) => {
                  if (e.target.value) setFoodB(e.target.value);
                }}
                value=""
                className="mt-2 w-full rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2.5 py-1.5 text-xs text-[var(--nv-ink-muted)]"
              >
                <option value="">Or choose from your recent scans…</option>
                {recentFoods.map((f) => (
                  <option key={`b-${f}`} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {error && (
          <div className="rounded-xl bg-[var(--nv-danger-bg)] px-4 py-2.5 text-xs font-medium text-[var(--nv-danger-ink)]">
            {error}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl bg-[#B6842D] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#9E7122] disabled:opacity-55 dark:bg-[#E5B869] dark:text-[#0B0B0D] dark:hover:bg-[#ECC67F]"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Comparing Foods…
              </>
            ) : (
              <>
                <GitCompareArrows className="h-4 w-4" />
                Compare Foods
              </>
            )}
          </button>
        </div>
      </form>

      {result && (
        <div className="space-y-6">
          {/* Honest Trade-Off Banner (explains trade-offs rather than declaring one universally healthier) */}
          <div className="nv-card border-[#B6842D]/40 bg-[var(--nv-gold-soft)] p-6 dark:border-[#E5B869]/35">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <Scale className="h-5 w-5 text-[var(--nv-gold)]" />
                <h2 className="nv-serif text-2xl font-normal text-[var(--nv-ink)]">
                  Product Trade-Off Summary ({result.goalMatch.goalLabel})
                </h2>
              </div>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-[var(--nv-ink)]">
              {result.goalMatch.rationale}
            </p>
            {result.tradeOffSummary && result.tradeOffSummary.length > 0 && (
              <ul className="mt-3 space-y-1 text-xs text-[var(--nv-ink)]">
                {result.tradeOffSummary.map((t) => (
                  <li key={t}>• {t}</li>
                ))}
              </ul>
            )}
            <p className="mt-2.5 text-xs font-medium text-[var(--nv-ink-muted)]">
              <strong>Practical Pairing Tip:</strong>{" "}
              {result.goalMatch.combinationTip}
            </p>
          </div>

          {/* Equal Quantity (Per 100 g) vs Actual Serving Comparison Table */}
          <div className="nv-card overflow-x-auto p-5">
            <h3 className="text-base font-bold text-[var(--nv-ink)]">
              Equal Quantity (Per 100 g) vs Actual Serving
            </h3>
            <table className="mt-3 w-full min-w-[540px] text-left text-xs tabular-nums">
              <thead>
                <tr className="border-b border-[var(--nv-border)] text-[var(--nv-ink-muted)]">
                  <th className="py-2 pr-3 font-semibold">Metric</th>
                  <th className="py-2 px-3 font-semibold">
                    {result.foodA.name} (Serving: {result.foodA.servingDescription})
                  </th>
                  <th className="py-2 px-3 font-semibold">{result.foodA.name} (Per 100g)</th>
                  <th className="py-2 px-3 font-semibold">
                    {result.foodB.name} (Serving: {result.foodB.servingDescription})
                  </th>
                  <th className="py-2 pl-3 font-semibold">{result.foodB.name} (Per 100g)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--nv-border)] text-[var(--nv-ink)]">
                <tr>
                  <td className="py-2 pr-3 font-semibold">Calories</td>
                  <td className="py-2 px-3">{result.foodA.calories} kcal</td>
                  <td className="py-2 px-3 text-[var(--nv-ink-muted)]">
                    {result.foodA.per100g?.calories ?? "—"} kcal
                  </td>
                  <td className="py-2 px-3">{result.foodB.calories} kcal</td>
                  <td className="py-2 pl-3 text-[var(--nv-ink-muted)]">
                    {result.foodB.per100g?.calories ?? "—"} kcal
                  </td>
                </tr>
                <tr>
                  <td className="py-2 pr-3 font-semibold">Sugar</td>
                  <td className="py-2 px-3 font-semibold">
                    {result.foodA.sugarGrams ?? "—"} g
                  </td>
                  <td className="py-2 px-3 text-[var(--nv-ink-muted)]">
                    {result.foodA.per100g?.sugarGrams ?? "—"} g
                  </td>
                  <td className="py-2 px-3 font-semibold">
                    {result.foodB.sugarGrams ?? "—"} g
                  </td>
                  <td className="py-2 pl-3 text-[var(--nv-ink-muted)]">
                    {result.foodB.per100g?.sugarGrams ?? "—"} g
                  </td>
                </tr>
                <tr>
                  <td className="py-2 pr-3 font-semibold">Sodium</td>
                  <td className="py-2 px-3 font-semibold">
                    {result.foodA.sodiumMg ?? "—"} mg
                  </td>
                  <td className="py-2 px-3 text-[var(--nv-ink-muted)]">
                    {result.foodA.per100g?.sodiumMg ?? "—"} mg
                  </td>
                  <td className="py-2 px-3 font-semibold">
                    {result.foodB.sodiumMg ?? "—"} mg
                  </td>
                  <td className="py-2 pl-3 text-[var(--nv-ink-muted)]">
                    {result.foodB.per100g?.sodiumMg ?? "—"} mg
                  </td>
                </tr>
                <tr>
                  <td className="py-2 pr-3 font-semibold">Protein</td>
                  <td className="py-2 px-3">{result.foodA.proteinGrams} g</td>
                  <td className="py-2 px-3 text-[var(--nv-ink-muted)]">
                    {result.foodA.per100g?.proteinGrams ?? "—"} g
                  </td>
                  <td className="py-2 px-3">{result.foodB.proteinGrams} g</td>
                  <td className="py-2 pl-3 text-[var(--nv-ink-muted)]">
                    {result.foodB.per100g?.proteinGrams ?? "—"} g
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Chart */}
          <div className="nv-card p-6">
            <h3 className="text-base font-bold text-[var(--nv-ink)]">
              Macronutrient Comparison (grams)
            </h3>
            <div className="mt-4 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  margin={{ top: 10, right: 16, left: -10, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--nv-border)" />
                  <XAxis
                    dataKey="metric"
                    tick={{ fontSize: 12, fill: "var(--nv-ink-muted)" }}
                  />
                  <YAxis tick={{ fontSize: 12, fill: "var(--nv-ink-muted)" }} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "12px",
                      border: "1px solid var(--nv-border)",
                      backgroundColor: "var(--nv-surface)",
                      color: "var(--nv-ink)",
                      fontSize: "12px",
                    }}
                  />
                  <Legend
                    wrapperStyle={{ fontSize: "12px" }}
                    formatter={(value) => (
                      <span style={{ color: "var(--nv-ink)" }}>{value}</span>
                    )}
                  />
                  <Bar
                    dataKey={result.foodA.name}
                    fill="#E07A5F"
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey={result.foodB.name}
                    fill="#E5B869"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Side-by-Side Cards */}
          <div className="grid gap-6 md:grid-cols-2">
            {[
              { key: "foodA" as const, data: result.foodA },
              { key: "foodB" as const, data: result.foodB },
            ].map(({ key, data }) => {
              const isWinner = result.goalMatch.winner === key;
              return (
                <div
                  key={key}
                  className={`nv-card space-y-4 p-6 ${
                    isWinner ? "ring-2 ring-[#B6842D] dark:ring-[#E5B869]" : ""
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="nv-serif text-2xl font-normal text-[var(--nv-ink)]">
                        {data.name}
                      </h3>
                      <p className="text-xs text-[var(--nv-ink-muted)]">
                        {data.servingDescription}
                      </p>
                    </div>
                    {isWinner && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--nv-gold-soft)] px-3 py-1 text-xs font-semibold text-[var(--nv-gold)]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Goal Match
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-5 gap-2 rounded-2xl bg-[var(--nv-bg)] p-3 text-center">
                    <div>
                      <div className="text-[10px] uppercase text-[var(--nv-ink-muted)]">
                        Kcal
                      </div>
                      <div className="text-sm font-extrabold">{data.calories}</div>
                    </div>
                    <div>
                      <div className="text-[10px] uppercase text-[var(--nv-ink-muted)]">
                        Prot
                      </div>
                      <div className="text-sm font-extrabold">
                        {data.proteinGrams}g
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] uppercase text-[var(--nv-ink-muted)]">
                        Carb
                      </div>
                      <div className="text-sm font-extrabold">
                        {data.carbohydratesGrams}g
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] uppercase text-[var(--nv-ink-muted)]">
                        Fat
                      </div>
                      <div className="text-sm font-extrabold">{data.fatGrams}g</div>
                    </div>
                    <div>
                      <div className="text-[10px] uppercase text-[var(--nv-ink-muted)]">
                        Fiber
                      </div>
                      <div className="text-sm font-extrabold">
                        {data.fiberGrams}g
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-bold uppercase text-[var(--nv-ink-muted)]">
                      Important Nutrients
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {data.keyNutrients.map((n) => (
                        <span
                          key={n}
                          className="rounded-full bg-[var(--nv-mint)] px-2.5 py-0.5 text-xs font-medium text-[#102F25] dark:text-[#DDF5E5]"
                        >
                          {n}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-bold uppercase text-[var(--nv-ink-muted)]">
                      Potential Benefits
                    </div>
                    <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-[var(--nv-ink)]">
                      {data.potentialBenefits.map((b) => (
                        <li key={b}>{b}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <div className="text-xs font-bold uppercase text-[var(--nv-ink-muted)]">
                      Dietary Limitations
                    </div>
                    <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-[var(--nv-ink-muted)]">
                      {data.dietaryLimitations.map((l) => (
                        <li key={l}>{l}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              );
            })}
          </div>

          <p className="text-xs text-[var(--nv-ink-muted)]">
            <strong>Estimation Note:</strong> {result.uncertaintyNote}
          </p>
        </div>
      )}
    </div>
  );
}
