"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  Calculator,
  CheckCircle2,
  Loader2,
  Save,
  Trash2,
} from "lucide-react";
import { clearAllLocalData, DEFAULT_PROFILE } from "@/lib/local-store";
import {
  deleteAllCloudUserData,
  loadUserProfile,
  saveUserProfile,
} from "@/lib/data-store";
import {
  calculateSuggestedTargets,
  computeIndianBmi,
} from "@/lib/nutrition-helpers";
import { CloudStatusBanner } from "@/components/cloud-status-banner";
import { useAuth } from "@/components/auth-provider";
import {
  ACTIVITY_LEVELS,
  ACTIVITY_LEVEL_LABELS,
  FITNESS_GOALS,
  FITNESS_GOAL_LABELS,
  UserProfileSchema,
  type ActivityLevel,
  type FitnessGoal,
  type UserProfile,
} from "@/types/nutrition";

const QUICK_PREFERENCES = [
  "Balanced Whole Foods",
  "High-Protein",
  "Vegetarian",
  "Vegan",
  "Pescatarian",
  "Mediterranean",
  "Low-Carb",
];

const QUICK_ALLERGIES = [
  "Peanuts",
  "Tree Nuts",
  "Dairy / Lactose",
  "Eggs",
  "Shellfish",
  "Fish",
  "Soy",
  "Wheat / Gluten",
  "Sesame",
];

const QUICK_RESTRICTIONS = [
  "Low Added Sugar",
  "Low Sodium",
  "Halal",
  "Kosher",
  "Caffeine-Free",
  "Gluten-Free",
];

export default function ProfilePage() {
  const { user, loading: authLoading } = useAuth();
  const [form, setForm] = useState<UserProfile>(DEFAULT_PROFILE);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [customAllergy, setCustomAllergy] = useState("");
  const [customPref, setCustomPref] = useState("");
  const [customRestr, setCustomRestr] = useState("");

  const loadProfile = useCallback(async () => {
    const res = await loadUserProfile();
    setForm(res.profile);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!authLoading) {
      queueMicrotask(() => {
        void loadProfile();
      });
    }
  }, [authLoading, user?.id, loadProfile]);

  const toggleTag = (
    field: "dietary_preferences" | "food_allergies" | "dietary_restrictions",
    tag: string
  ) => {
    setForm((prev) => {
      const list = prev[field];
      return {
        ...prev,
        [field]: list.includes(tag)
          ? list.filter((item) => item !== tag)
          : [...list, tag],
      };
    });
  };

  const addCustomTag = (
    field: "dietary_preferences" | "food_allergies" | "dietary_restrictions",
    value: string,
    clear: () => void
  ) => {
    const trimmed = value.trim();
    if (!trimmed) return;
    setForm((prev) => {
      if (prev[field].includes(trimmed)) return prev;
      return { ...prev, [field]: [...prev[field], trimmed] };
    });
    clear();
  };

  const handleRecalculateTargets = () => {
    const suggested = calculateSuggestedTargets(form);
    setForm((prev) => ({ ...prev, ...suggested }));
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedBanner(null);

    const parsed = UserProfileSchema.safeParse(form);
    if (!parsed.success) {
      setError(
        parsed.error.issues[0]?.message ?? "Please check your profile inputs."
      );
      return;
    }

    setSaving(true);
    const res = await saveUserProfile(parsed.data);
    setSaving(false);

    if (!res.ok) {
      setError(res.error || "Could not save profile.");
      return;
    }

    setSavedBanner(
      res.source === "cloud"
        ? "Profile saved to Supabase Cloud & local browser! Future scans, comparisons, and AI chats will reflect your updates."
        : res.schemaMissing
          ? "Profile saved locally (run supabase/schema.sql to enable cloud profile storage)."
          : "Profile saved locally! Sign in anytime to sync across devices."
    );
    setTimeout(() => setSavedBanner(null), 5000);
  };

  if (loading) {
    return (
      <div className="mx-auto flex max-w-4xl items-center justify-center px-4 py-24">
        <Loader2 className="h-7 w-7 animate-spin text-[var(--nv-gold)]" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div>
        <h1 className="nv-serif text-3xl font-normal tracking-tight text-[var(--nv-ink)]">
          Nutrition profile &amp; daily targets
        </h1>
        <p className="mt-1 text-sm text-[var(--nv-ink-muted)]">
          Your preferences, allergies, and training profile tailor every meal
          scan, comparison, and nutrition report.
        </p>
      </div>

      <CloudStatusBanner compact onSynced={loadProfile} />

      {error && (
        <div
          role="alert"
          className="rounded-2xl bg-[var(--nv-danger-bg)] px-4 py-3 text-sm font-medium text-[var(--nv-danger-ink)]"
        >
          {error}
        </div>
      )}

      {savedBanner && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl border border-[#B6842D]/35 bg-[var(--nv-gold-soft)] px-4 py-3 text-sm font-semibold text-[var(--nv-gold)] dark:border-[#E5B869]/30"
        >
          <CheckCircle2 className="h-4 w-4" />
          {savedBanner}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Basic Metrics */}
        <section className="nv-card p-6">
          <h2 className="text-lg font-bold text-[var(--nv-ink)]">
            Personal & Physical Baseline
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="sm:col-span-2 lg:col-span-1">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--nv-ink-muted)]">
                Name
              </label>
              <input
                type="text"
                value={form.full_name}
                onChange={(e) =>
                  setForm((p) => ({ ...p, full_name: e.target.value }))
                }
                placeholder="Your name"
                className="mt-1.5 w-full rounded-xl border border-[var(--nv-border)] bg-[var(--nv-bg)] px-3.5 py-2.5 text-sm text-[var(--nv-ink)] outline-none focus:border-[#4C9A52]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--nv-ink-muted)]">
                Age (years)
              </label>
              <input
                type="number"
                min={13}
                max={120}
                value={form.age ?? ""}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    age: e.target.value ? Number(e.target.value) : null,
                  }))
                }
                placeholder="e.g. 28"
                className="mt-1.5 w-full rounded-xl border border-[var(--nv-border)] bg-[var(--nv-bg)] px-3.5 py-2.5 text-sm text-[var(--nv-ink)] outline-none focus:border-[#4C9A52]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--nv-ink-muted)]">
                Gender (optional)
              </label>
              <select
                value={form.gender ?? ""}
                onChange={(e) =>
                  setForm((p) => ({ ...p, gender: e.target.value }))
                }
                className="mt-1.5 w-full rounded-xl border border-[var(--nv-border)] bg-[var(--nv-bg)] px-3.5 py-2.5 text-sm text-[var(--nv-ink)] outline-none focus:border-[#4C9A52]"
              >
                <option value="">Prefer not to say</option>
                <option value="Female">Female</option>
                <option value="Male">Male</option>
                <option value="Non-binary">Non-binary</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--nv-ink-muted)]">
                Height (cm)
              </label>
              <input
                type="number"
                step="0.5"
                min={50}
                max={280}
                value={form.height_cm ?? ""}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    height_cm: e.target.value ? Number(e.target.value) : null,
                  }))
                }
                placeholder="e.g. 175"
                className="mt-1.5 w-full rounded-xl border border-[var(--nv-border)] bg-[var(--nv-bg)] px-3.5 py-2.5 text-sm text-[var(--nv-ink)] outline-none focus:border-[#4C9A52]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--nv-ink-muted)]">
                Weight (kg)
              </label>
              <input
                type="number"
                step="0.5"
                min={20}
                max={400}
                value={form.weight_kg ?? ""}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    weight_kg: e.target.value ? Number(e.target.value) : null,
                  }))
                }
                placeholder="e.g. 70"
                className="mt-1.5 w-full rounded-xl border border-[var(--nv-border)] bg-[var(--nv-bg)] px-3.5 py-2.5 text-sm text-[var(--nv-ink)] outline-none focus:border-[#4C9A52]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--nv-ink-muted)]">
                Sports Category
              </label>
              <input
                type="text"
                value={form.sports_category}
                onChange={(e) =>
                  setForm((p) => ({ ...p, sports_category: e.target.value }))
                }
                placeholder="e.g. Running, Football, Gym"
                className="mt-1.5 w-full rounded-xl border border-[var(--nv-border)] bg-[var(--nv-bg)] px-3.5 py-2.5 text-sm text-[var(--nv-ink)] outline-none focus:border-[#4C9A52]"
              />
            </div>
          </div>
        </section>

        {/* Fitness Goal & Activity */}
        <section className="nv-card p-6">
          <h2 className="text-lg font-bold text-[var(--nv-ink)]">
            Activity & Fitness Objective
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--nv-ink-muted)]">
                Fitness Goal
              </label>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {FITNESS_GOALS.map((goal: FitnessGoal) => {
                  const active = form.fitness_goal === goal;
                  return (
                    <button
                      key={goal}
                      type="button"
                      onClick={() =>
                        setForm((p) => ({ ...p, fitness_goal: goal }))
                      }
                      className={`rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition-all ${
                        active
                          ? "border-[#B6842D] bg-[#B6842D] text-white dark:border-[#E5B869] dark:bg-[#E5B869] dark:text-[#0B0B0D]"
                          : "border-[var(--nv-border)] bg-[var(--nv-surface-nested)] text-[var(--nv-ink)] hover:border-[var(--nv-gold)]"
                      }`}
                    >
                      {FITNESS_GOAL_LABELS[goal]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--nv-ink-muted)]">
                Activity Level
              </label>
              <select
                value={form.activity_level}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    activity_level: e.target.value as ActivityLevel,
                  }))
                }
                className="mt-2 w-full rounded-xl border border-[var(--nv-border)] bg-[var(--nv-bg)] px-3.5 py-2.5 text-sm text-[var(--nv-ink)] outline-none focus:border-[#4C9A52]"
              >
                {ACTIVITY_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {ACTIVITY_LEVEL_LABELS[lvl]}
                  </option>
                ))}
              </select>

              <div className="mt-4 flex items-center justify-between gap-2 rounded-xl bg-[var(--nv-bg)] p-3">
                <span className="text-xs text-[var(--nv-ink-muted)]">
                  Auto-calculate BMI &amp; Indian-diet targets
                </span>
                <button
                  type="button"
                  onClick={handleRecalculateTargets}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#B6842D]/30 bg-[var(--nv-gold-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--nv-gold)] hover:bg-[#F5EBD8]/80 dark:border-[#E5B869]/30"
                >
                  <Calculator className="h-3.5 w-3.5" />
                  Recalculate from BMI
                </button>
              </div>
            </div>
          </div>

          {(() => {
            const bmiInfo = computeIndianBmi(form.height_cm, form.weight_kg);
            return (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#059669]/30 bg-[#059669]/8 px-3.5 py-2.5 text-xs">
                <div>
                  <span className="font-bold text-[#059669] dark:text-[#34D399]">
                    {bmiInfo.bmi !== null
                      ? `Your Indian BMI: ${bmiInfo.bmi} (${bmiInfo.category})`
                      : "Indian BMI Calibration"}
                  </span>
                  <span className="ml-2 text-[var(--nv-ink-muted)]">
                    {bmiInfo.note}
                  </span>
                </div>
                <span className="font-mono text-[11px] font-semibold text-[var(--nv-ink)]">
                  Ref. weight: {bmiInfo.referenceWeightKg} kg
                </span>
              </div>
            );
          })()}

          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
            {[
              { key: "daily_calorie_target", label: "Calories (kcal)" },
              { key: "daily_protein_target", label: "Protein (g)" },
              { key: "daily_carbs_target", label: "Carbs (g)" },
              { key: "daily_fat_target", label: "Fat (g)" },
              { key: "daily_fiber_target", label: "Fiber (g)" },
            ].map((item) => (
              <div key={item.key}>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--nv-ink-muted)]">
                  {item.label}
                </label>
                <input
                  type="number"
                  value={form[item.key as keyof UserProfile] as number}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      [item.key]: Number(e.target.value) || 0,
                    }))
                  }
                  className="mt-1 w-full rounded-xl border border-[var(--nv-border)] bg-[var(--nv-bg)] px-3 py-2 text-sm font-semibold text-[var(--nv-ink)] outline-none focus:border-[#4C9A52]"
                />
              </div>
            ))}
          </div>
        </section>

        {/* Preferences, Allergies, Restrictions */}
        <section className="nv-card space-y-6 p-6">
          <div>
            <h2 className="text-lg font-bold text-[var(--nv-ink)]">
              Dietary Preferences, Allergies & Restrictions
            </h2>
            <p className="mt-1 text-xs text-[var(--nv-ink-muted)]">
              Select tags or add your own so NutriVision AI flags potential
              ingredients and recommends compatible foods.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--nv-ink-muted)]">
              Dietary Preferences
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              {Array.from(
                new Set([...QUICK_PREFERENCES, ...form.dietary_preferences])
              ).map((tag) => {
                const selected = form.dietary_preferences.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag("dietary_preferences", tag)}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                      selected
                        ? "bg-[#B6842D] text-white dark:bg-[#E5B869] dark:text-[#0B0B0D]"
                        : "border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] text-[var(--nv-ink-muted)] hover:border-[var(--nv-gold)]"
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
            <div className="mt-2 flex gap-2">
              <input
                type="text"
                value={customPref}
                onChange={(e) => setCustomPref(e.target.value)}
                placeholder="Add custom preference…"
                className="flex-1 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-bg)] px-3 py-1.5 text-xs text-[var(--nv-ink)] outline-none focus:border-[#4C9A52]"
              />
              <button
                type="button"
                onClick={() =>
                  addCustomTag("dietary_preferences", customPref, () =>
                    setCustomPref("")
                  )
                }
                className="rounded-xl border border-[var(--nv-border)] px-3 py-1.5 text-xs font-semibold text-[var(--nv-ink)] hover:bg-[var(--nv-surface-muted)]"
              >
                Add
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--nv-ink-muted)]">
              Food Allergies
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              {Array.from(
                new Set([...QUICK_ALLERGIES, ...form.food_allergies])
              ).map((tag) => {
                const selected = form.food_allergies.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag("food_allergies", tag)}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                      selected
                        ? "bg-[var(--nv-danger-bg)] text-[var(--nv-danger-ink)] ring-1 ring-current"
                        : "border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] text-[var(--nv-ink-muted)] hover:border-[var(--nv-coral)]"
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
            <div className="mt-2 flex gap-2">
              <input
                type="text"
                value={customAllergy}
                onChange={(e) => setCustomAllergy(e.target.value)}
                placeholder="Add custom allergy…"
                className="flex-1 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-bg)] px-3 py-1.5 text-xs text-[var(--nv-ink)] outline-none focus:border-[#4C9A52]"
              />
              <button
                type="button"
                onClick={() =>
                  addCustomTag("food_allergies", customAllergy, () =>
                    setCustomAllergy("")
                  )
                }
                className="rounded-xl border border-[var(--nv-border)] px-3 py-1.5 text-xs font-semibold text-[var(--nv-ink)] hover:bg-[var(--nv-surface-muted)]"
              >
                Add
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--nv-ink-muted)]">
              Existing Dietary Restrictions
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              {Array.from(
                new Set([...QUICK_RESTRICTIONS, ...form.dietary_restrictions])
              ).map((tag) => {
                const selected = form.dietary_restrictions.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag("dietary_restrictions", tag)}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                      selected
                        ? "bg-[#B6842D] text-white dark:bg-[#E5B869] dark:text-[#0B0B0D]"
                        : "border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] text-[var(--nv-ink-muted)] hover:border-[var(--nv-gold)]"
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
            <div className="mt-2 flex gap-2">
              <input
                type="text"
                value={customRestr}
                onChange={(e) => setCustomRestr(e.target.value)}
                placeholder="Add custom dietary restriction…"
                className="flex-1 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-bg)] px-3 py-1.5 text-xs text-[var(--nv-ink)] outline-none focus:border-[#4C9A52]"
              />
              <button
                type="button"
                onClick={() =>
                  addCustomTag("dietary_restrictions", customRestr, () =>
                    setCustomRestr("")
                  )
                }
                className="rounded-xl border border-[var(--nv-border)] px-3 py-1.5 text-xs font-semibold text-[var(--nv-ink)] hover:bg-[var(--nv-surface-muted)]"
              >
                Add
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="additional-notes"
              className="block text-xs font-semibold uppercase tracking-wider text-[var(--nv-ink-muted)]"
            >
              Additional Context (Free Text)
            </label>
            <textarea
              id="additional-notes"
              rows={3}
              value={form.additional_notes}
              onChange={(e) =>
                setForm((p) => ({ ...p, additional_notes: e.target.value }))
              }
              placeholder="Share training schedule, cooking habits, or nutrition learning goals…"
              className="mt-1.5 w-full rounded-xl border border-[var(--nv-border)] bg-[var(--nv-bg)] p-3.5 text-sm text-[var(--nv-ink)] outline-none focus:border-[#4C9A52]"
            />
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[11.5px] text-[var(--nv-ink-muted)]">
            Age eligibility: NutriVision accounts &amp; cloud sync are intended for users 18+ (or ages 13–17 with parental/guardian consent).
          </p>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-[#B6842D] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#9E7122] disabled:opacity-60 dark:bg-[#E5B869] dark:text-[#0B0B0D] dark:hover:bg-[#ECC67F]"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving Profile…
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                Save Profile
              </>
            )}
          </button>
        </div>
      </form>

      {/* Privacy & Data Deletion Controls */}
      <section className="nv-card space-y-3 p-6">
        <h2 className="text-base font-bold text-[var(--nv-ink)]">
          Privacy, Retention &amp; Data Deletion
        </h2>
        <p className="text-xs leading-relaxed text-[var(--nv-ink-muted)]">
          Guest mode stores scans only on this device. Signed-in accounts sync only to your personal Supabase records under Row-Level Security (RLS). Clear device or cloud history anytime below.
        </p>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => {
              clearAllLocalData();
              setForm(DEFAULT_PROFILE);
              setSavedBanner("Cleared all local device scans, drafts, and cached profile.");
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-4 py-2 text-xs font-semibold text-[var(--nv-ink)] hover:border-[#EF4444] hover:text-[#EF4444]"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Erase Local Device Data
          </button>
          {user && (
            <button
              type="button"
              onClick={async () => {
                const res = await deleteAllCloudUserData();
                if (res.clearedCloud) {
                  setSavedBanner("Permanently erased all scans, saved foods, and chats from your cloud account.");
                } else {
                  setError(res.error || "Could not erase cloud data.");
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 px-4 py-2 text-xs font-semibold text-[#B91C1C] hover:bg-[#EF4444]/20 dark:text-[#FCA5A5]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Erase All Cloud History
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
