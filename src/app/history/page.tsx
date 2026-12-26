"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  Camera,
  Cloud,
  ExternalLink,
  HardDrive,
  Loader2,
  Repeat,
  Search,
  Trash2,
} from "lucide-react";
import {
  addStoredScan,
  clearAllLocalData,
  getStoredSavedFoods,
  getStoredScans,
} from "@/lib/local-store";
import {
  loadFoodScans,
  loadSavedFoods,
  removeFoodScan,
  removeSavedFood,
  saveFoodScan,
  type CloudAwareSavedFood,
  type CloudAwareScan,
} from "@/lib/data-store";
import { MEAL_TYPES } from "@/types/nutrition";
import { EmptyState } from "@/components/ui/primitives";
import { CloudStatusBanner } from "@/components/cloud-status-banner";
import { useAuth } from "@/components/auth-provider";

export default function HistoryPage() {
  const { user, loading: authLoading } = useAuth();
  const [tab, setTab] = useState<"scans" | "saved">("scans");
  const [scans, setScans] = useState<CloudAwareScan[]>([]);
  const [savedFoods, setSavedFoods] = useState<CloudAwareSavedFood[]>([]);
  const [search, setSearch] = useState("");
  const [mealFilter, setMealFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [confirmClearLocal, setConfirmClearLocal] = useState(false);
  const [repeatToast, setRepeatToast] = useState<string | null>(null);

  const loadHistory = useCallback(async () => {
    setScans(
      getStoredScans().map((s) => ({ ...s, source: "local" as const }))
    );
    setSavedFoods(
      getStoredSavedFoods().map((f) => ({ ...f, source: "local" as const }))
    );
    setLoading(false);

    const [scansRes, savedRes] = await Promise.all([
      loadFoodScans(),
      loadSavedFoods(),
    ]);
    setScans(scansRes.scans);
    setSavedFoods(savedRes.items);
  }, []);

  useEffect(() => {
    if (!authLoading) {
      queueMicrotask(() => {
        void loadHistory();
      });
    }
  }, [authLoading, user?.id, loadHistory]);

  const filteredScans = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scans.filter((s) => {
      const matchesSearch =
        !q ||
        s.primary_food.toLowerCase().includes(q) ||
        s.serving_description.toLowerCase().includes(q);
      const matchesMeal = mealFilter === "all" || s.meal_type === mealFilter;
      return matchesSearch && matchesMeal;
    });
  }, [scans, search, mealFilter]);

  const filteredSaved = useMemo(() => {
    const q = search.trim().toLowerCase();
    return savedFoods.filter(
      (f) => !q || f.food_name.toLowerCase().includes(q)
    );
  }, [savedFoods, search]);

  const handleDeleteScan = async (scan: CloudAwareScan) => {
    setScans((prev) => prev.filter((s) => s.id !== scan.id));
    await removeFoodScan(scan.id, scan.image_path);
  };

  const handleDeleteSaved = async (id: string) => {
    setSavedFoods((prev) => prev.filter((s) => s.id !== id));
    await removeSavedFood(id);
  };

  const handleRepeatScan = async (scan: CloudAwareScan) => {
    const newId = crypto.randomUUID();
    const nowIso = new Date().toISOString();
    const cloned = {
      ...scan,
      id: newId,
      created_at: nowIso,
      confirmed: true,
      source: (user ? "cloud" : "local") as "cloud" | "local",
    };
    addStoredScan(cloned);
    setScans((prev) => [cloned, ...prev]);
    void saveFoodScan({
      id: newId,
      analysis: scan.analysis,
      mealType: scan.meal_type,
      thumbnailDataUrl: scan.image_data_url ?? null,
      uploadFile: null,
    }).catch(() => {});
    setRepeatToast(`Logged "${scan.primary_food}" again for today!`);
    setTimeout(() => setRepeatToast(null), 3000);
  };

  const handleClearGuestData = () => {
    clearAllLocalData();
    setScans((prev) => prev.filter((s) => s.source === "cloud"));
    setSavedFoods((prev) => prev.filter((f) => f.source === "cloud"));
    setConfirmClearLocal(false);
    setRepeatToast("Cleared all local guest scans & cached profile.");
    setTimeout(() => setRepeatToast(null), 3000);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="nv-serif text-3xl font-normal tracking-tight text-[var(--nv-ink)]">
            Analyzed meals &amp; saved foods
          </h1>
          <p className="mt-1 text-sm text-[var(--nv-ink-muted)]">
            Search past scans or open any report to adjust serving weights.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!confirmClearLocal ? (
            <button
              type="button"
              onClick={() => setConfirmClearLocal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3 py-2 text-xs font-semibold text-[var(--nv-ink-muted)] hover:border-[#EF4444] hover:text-[#EF4444]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear Local Data
            </button>
          ) : (
            <div className="flex items-center gap-1.5 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 px-2.5 py-1.5 text-xs">
              <span className="font-semibold text-[#EF4444]">Erase local data?</span>
              <button
                type="button"
                onClick={handleClearGuestData}
                className="rounded-lg bg-[#EF4444] px-2 py-0.5 font-bold text-white"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmClearLocal(false)}
                className="px-1 text-[var(--nv-ink-muted)]"
              >
                Cancel
              </button>
            </div>
          )}

          <Link
            href="/scanner"
            className="inline-flex items-center gap-2 rounded-xl bg-[#B6842D] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#9E7122] dark:bg-[#E5B869] dark:text-[#0B0B0D] dark:hover:bg-[#ECC67F]"
          >
            <Camera className="h-4 w-4" />
            New Food Scan
          </Link>
        </div>
      </div>

      {repeatToast && (
        <div className="rounded-xl border border-[#059669]/35 bg-[#059669]/12 px-4 py-2.5 text-xs font-semibold text-[#059669] dark:text-[#34D399]">
          {repeatToast}
        </div>
      )}

      <CloudStatusBanner onSynced={loadHistory} />

      {/* Filter Bar */}
      <div className="nv-card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="inline-flex rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] p-1">
          <button
            type="button"
            onClick={() => setTab("scans")}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
              tab === "scans"
                ? "bg-[#B6842D] text-white dark:bg-[#E5B869] dark:text-[#0B0B0D]"
                : "text-[var(--nv-ink-muted)]"
            }`}
          >
            All Scans ({scans.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("saved")}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
              tab === "saved"
                ? "bg-[#B6842D] text-white dark:bg-[#E5B869] dark:text-[#0B0B0D]"
                : "text-[var(--nv-ink-muted)]"
            }`}
          >
            Saved Foods ({savedFoods.length})
          </button>
        </div>

        <div className="flex flex-1 flex-wrap items-center justify-end gap-2.5">
          <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--nv-ink-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search food name…"
              className="w-full rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] py-2 pr-3 pl-9 text-xs text-[var(--nv-ink)] outline-none focus:border-[var(--nv-gold)]"
            />
          </div>

          {tab === "scans" && (
            <select
              value={mealFilter}
              onChange={(e) => setMealFilter(e.target.value)}
              aria-label="Filter by meal type"
              className="rounded-xl border border-[var(--nv-border)] bg-[var(--nv-bg)] px-3 py-2 text-xs text-[var(--nv-ink)]"
            >
              <option value="all">All Meal Types</option>
              {MEAL_TYPES.map((mt) => (
                <option key={mt} value={mt}>
                  {mt.replace("_", " ").replace(/\b\w/g, (c) => c.toUpperCase())}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="h-7 w-7 animate-spin text-[var(--nv-gold)]" />
        </div>
      ) : tab === "scans" ? (
        filteredScans.length === 0 ? (
          <EmptyState
            icon={<Camera className="h-6 w-6 text-[var(--nv-gold)]" />}
            title="No food scans found"
            description="Scan a meal photo in the AI Food Scanner to see your history, macro breakdowns, and interactive body insights here."
            action={
              <Link
                href="/scanner"
                className="rounded-xl bg-[#B6842D] px-4 py-2 text-xs font-semibold text-white dark:bg-[#E5B869] dark:text-[#0B0B0D]"
              >
                Scan Your First Meal
              </Link>
            }
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {filteredScans.map((scan) => {
              const m = scan.analysis.macros;
              return (
                <div
                  key={scan.id}
                  className="nv-card flex flex-col justify-between p-5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      {scan.image_data_url && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={scan.image_data_url}
                          alt={scan.primary_food}
                          className="h-16 w-16 shrink-0 rounded-xl border border-[var(--nv-border)] object-cover"
                        />
                      )}
                      <div className="flex-1">
                        <span className="rounded-full bg-[var(--nv-gold-soft)] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[var(--nv-gold)]">
                          {scan.meal_type.replace("_", " ")}
                        </span>
                        <h3 className="mt-1.5 text-base font-bold text-[var(--nv-ink)]">
                          {scan.primary_food}
                        </h3>
                        <p className="text-xs text-[var(--nv-ink-muted)]">
                          {scan.serving_description}
                        </p>
                      </div>
                      <span className="flex items-center gap-1 font-mono text-[11px] text-[var(--nv-ink-muted)]">
                        {scan.source === "cloud" ? (
                          <Cloud className="h-3 w-3 text-[var(--nv-gold)]" />
                        ) : (
                          <HardDrive className="h-3 w-3" />
                        )}
                        {new Date(scan.created_at).toLocaleDateString()}
                      </span>
                    </div>

                    <div className="mt-4 grid grid-cols-4 gap-2 rounded-xl bg-[var(--nv-bg)] p-3 text-center text-xs">
                      <div>
                        <div className="text-[10px] text-[var(--nv-ink-muted)]">
                          Kcal
                        </div>
                        <div className="font-bold">
                          {Math.round(m.calories.value)}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-[var(--nv-ink-muted)]">
                          Protein
                        </div>
                        <div className="font-bold">
                          {Math.round(m.proteinGrams.value)}g
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-[var(--nv-ink-muted)]">
                          Carbs
                        </div>
                        <div className="font-bold">
                          {Math.round(m.carbohydratesGrams.value)}g
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-[var(--nv-ink-muted)]">
                          Fat
                        </div>
                        <div className="font-bold">
                          {Math.round(m.fatGrams.value)}g
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--nv-border)] pt-3">
                    <div className="flex items-center gap-3">
                      <Link
                        href={`/overview?scanId=${scan.id}`}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--nv-gold)] hover:underline"
                      >
                        Open Report
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => void handleRepeatScan(scan)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#059669]/30 bg-[#059669]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#059669] hover:bg-[#059669]/20 dark:text-[#34D399]"
                      >
                        <Repeat className="h-3 w-3" />
                        Repeat Today
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteScan(scan)}
                      aria-label={`Delete ${scan.primary_food}`}
                      className="rounded-lg p-1.5 text-[var(--nv-ink-muted)] hover:bg-[var(--nv-danger-bg)] hover:text-[var(--nv-danger-ink)]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : filteredSaved.length === 0 ? (
        <EmptyState
          icon={<Bookmark className="h-6 w-6" />}
          title="No saved foods yet"
          description="Click 'Save Food' on any food analysis dashboard to build your personal quick-reference library."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredSaved.map((item) => (
            <div key={item.id} className="nv-card p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-extrabold text-[var(--nv-ink)]">
                    {item.food_name}
                  </h3>
                  <p className="text-xs text-[var(--nv-ink-muted)]">
                    Saved {new Date(item.created_at).toLocaleDateString()}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteSaved(item.id)}
                  aria-label={`Remove ${item.food_name}`}
                  className="rounded-lg p-1.5 text-[var(--nv-ink-muted)] hover:bg-[var(--nv-danger-bg)] hover:text-[var(--nv-danger-ink)]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-3 flex flex-wrap gap-3 font-mono text-xs text-[var(--nv-ink)]">
                <span>{Math.round(item.calories)} kcal</span>
                <span>• P: {Math.round(item.protein_g)}g</span>
                <span>• C: {Math.round(item.carbs_g)}g</span>
                <span>• F: {Math.round(item.fat_g)}g</span>
              </div>
              {item.scan_id && (
                <div className="mt-3 border-t border-[var(--nv-border)] pt-3">
                  <Link
                    href={`/analysis/${item.scan_id}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--nv-gold)] hover:underline"
                  >
                    View Original Analysis
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
