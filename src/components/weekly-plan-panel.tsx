"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  CalendarDays,
  CheckSquare,
  Crown,
  Download,
  IndianRupee,
  Minus,
  Plus,
  Printer,
  Repeat,
  ShieldCheck,
  ShoppingBasket,
  SkipForward,
  Sparkles,
  Square,
  Trash2,
  UserPlus,
  Users,
  Utensils,
} from "lucide-react";
import {
  buildAdaptiveWeeklyPlan,
  PLANNER_AVAILABLE_FOODS,
  type MealSlotKey,
  type PlannerCookTime,
  type PlannerDietType,
  type PlannerPlaceMode,
  type PlannerSlot,
} from "@/lib/weekly-planner";
import type { FamilyRecipe } from "@/lib/kitchen-memory";
import type { CloudAwareScan } from "@/lib/data-store";
import {
  FITNESS_GOAL_LABELS,
  FITNESS_GOALS,
  type FitnessGoal,
  type FoodScanRecord,
  type UserProfile,
} from "@/types/nutrition";
import { ProUpgradeModal } from "@/components/pro-upgrade-modal";
import {
  deleteFamilyProfile,
  exportWeeklyPlanCsv,
  fetchProServerStatus,
  getSavedFamilyProfiles,
  isProPreviewEnabled,
  openPrintableWeeklyReport,
  saveFamilyProfile,
  setProPreviewEnabled,
  type FamilyMemberProfile,
} from "@/lib/pro-subscription";

export function WeeklyPlanPanel({
  profile,
  scans,
  kitchenRecipes = [],
  onQuickLogSlot,
}: {
  profile: UserProfile;
  scans: Array<CloudAwareScan | FoodScanRecord>;
  kitchenRecipes?: FamilyRecipe[];
  onQuickLogSlot?: (mealDescription: string) => void;
}) {
  const [dailyBudgetInr, setDailyBudgetInr] = useState<number>(100);
  const [dietType, setDietType] = useState<PlannerDietType>("vegetarian");
  const [placeMode, setPlaceMode] = useState<PlannerPlaceMode>("hostel");
  const [cookingTime, setCookingTime] = useState<PlannerCookTime>("no_cook");
  const [fitnessGoal, setFitnessGoal] = useState<FitnessGoal>(
    (profile.fitness_goal as FitnessGoal) || "general_fitness"
  );
  const [allergies, setAllergies] = useState<string[]>(profile.food_allergies ?? []);
  const [availableFoods, setAvailableFoods] = useState<string[]>([
    ...PLANNER_AVAILABLE_FOODS,
  ]);
  const [slotOverrides, setSlotOverrides] = useState<
    Record<string, { skipped?: boolean; qtyScale?: number; swapIdx?: number }>
  >({});
  const [userPrices, setUserPrices] = useState<Record<string, number>>({});
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});
  const [activeTab, setActiveTab] = useState<"plan" | "shopping" | "report">(
    "plan"
  );
  const [proModalOpen, setProModalOpen] = useState(false);

  // Pro entitlement + Family Profiles
  const [proUnlocked, setProUnlocked] = useState(false);
  const [proSourceLabel, setProSourceLabel] = useState<string | null>(null);
  const [familyProfiles, setFamilyProfiles] = useState<FamilyMemberProfile[]>([]);
  const [activeFamilyId, setActiveFamilyId] = useState<string>("self");
  const [addingFamily, setAddingFamily] = useState(false);
  const [newMemberName, setNewMemberName] = useState("");
  const [newMemberRelation, setNewMemberRelation] = useState("Mother");

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      setFamilyProfiles(getSavedFamilyProfiles());
      if (isProPreviewEnabled()) {
        setProUnlocked(true);
        setProSourceLabel("Pro Preview Active");
      }
    });
    fetchProServerStatus().then((st) => {
      if (!active || !st) return;
      if (st.isProVerified) {
        setProUnlocked(true);
        setProSourceLabel("Razorpay Pro Active");
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const activeFamilyMember = useMemo(
    () => familyProfiles.find((m) => m.id === activeFamilyId) ?? null,
    [familyProfiles, activeFamilyId]
  );

  const effectiveProfile = useMemo<UserProfile>(() => {
    if (!activeFamilyMember) return profile;
    return {
      ...profile,
      full_name: activeFamilyMember.name,
      age: activeFamilyMember.age,
      food_allergies: activeFamilyMember.allergies,
      fitness_goal: activeFamilyMember.fitnessGoal,
      daily_calorie_target: activeFamilyMember.dailyCalorieTarget,
      daily_protein_target: activeFamilyMember.dailyProteinTarget,
    };
  }, [profile, activeFamilyMember]);

  const plan = useMemo(
    () =>
      buildAdaptiveWeeklyPlan({
        profile: effectiveProfile,
        scans,
        config: {
          dailyBudgetInr,
          dietType,
          placeMode,
          cookingTime,
          availableFoods,
          allergiesOverride: allergies,
          fitnessGoalOverride: fitnessGoal,
          slotOverrides,
        },
        kitchenRecipes,
      }),
    [
      effectiveProfile,
      scans,
      dailyBudgetInr,
      dietType,
      placeMode,
      cookingTime,
      availableFoods,
      allergies,
      fitnessGoal,
      slotOverrides,
      kitchenRecipes,
    ]
  );

  const handleSelectFamilyMember = (id: string) => {
    setActiveFamilyId(id);
    if (id === "self") {
      setFitnessGoal((profile.fitness_goal as FitnessGoal) || "general_fitness");
      setAllergies(profile.food_allergies ?? []);
      return;
    }
    const found = familyProfiles.find((m) => m.id === id);
    if (found) {
      setDietType(found.dietType);
      setPlaceMode(found.placeMode);
      setAllergies(found.allergies);
      setFitnessGoal(found.fitnessGoal);
    }
  };

  const handleAddFamilyMember = () => {
    const clean = newMemberName.trim();
    if (!clean) return;
    const member: FamilyMemberProfile = {
      id: `fam-${Date.now()}`,
      name: clean,
      relation: newMemberRelation,
      age: null,
      dietType,
      placeMode,
      allergies,
      fitnessGoal,
      dailyCalorieTarget: effectiveProfile.daily_calorie_target || 2000,
      dailyProteinTarget: effectiveProfile.daily_protein_target || 65,
    };
    const next = saveFamilyProfile(member);
    setFamilyProfiles(next);
    setActiveFamilyId(member.id);
    setNewMemberName("");
    setAddingFamily(false);
  };

  const toggleAllergyChip = (allergy: string) => {
    setAllergies((prev) =>
      prev.includes(allergy)
        ? prev.filter((a) => a !== allergy)
        : [...prev, allergy]
    );
  };

  const updateSlotOverride = (
    day: string,
    slot: MealSlotKey,
    patch: Partial<{ skipped: boolean; qtyScale: number; swapIdx: number }>
  ) => {
    const key = `${day}:${slot}`;
    setSlotOverrides((prev) => ({
      ...prev,
      [key]: { ...prev[key], ...patch },
    }));
  };

  const toggleAvailableFood = (food: string) => {
    setAvailableFoods((prev) =>
      prev.includes(food)
        ? prev.length > 1
          ? prev.filter((f) => f !== food)
          : prev
        : [...prev, food]
    );
  };

  const toggleGrocery = (id: string) => {
    setCheckedItems((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const customWeeklyTotalInr = plan.shoppingItems.reduce((sum, item) => {
    const custom = userPrices[item.id];
    return sum + (typeof custom === "number" && custom >= 0 ? custom : item.localEstimateInr);
  }, 0);

  const renderSlotRow = (day: string, label: string, slotData: PlannerSlot) => (
    <div
      key={slotData.slot}
      className={`space-y-1 rounded-xl border px-2.5 py-2 transition-colors ${
        slotData.skipped
          ? "border-dashed border-[var(--nv-border)] bg-[var(--nv-surface)] opacity-60"
          : slotData.adaptedNote
            ? "border-[#059669]/40 bg-[#059669]/10"
            : "border-[var(--nv-border)] bg-[var(--nv-surface)]"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1 text-[11.5px]">
          <span className="font-bold text-[var(--nv-ink)]">{label}: </span>
          <span className={slotData.skipped ? "line-through text-[var(--nv-ink-muted)]" : "text-[var(--nv-ink)]"}>
            {slotData.title}
          </span>
          <div className="mt-0.5 font-mono text-[10px] text-[var(--nv-ink-muted)]">
            {slotData.skipped
              ? "Skipped — remaining day meals adapted"
              : `${slotData.quantityHint} • ${slotData.calories} kcal • ${slotData.proteinG}g P • ~₹${slotData.localEstInr} est.`}
          </div>
          {slotData.adaptedNote && !slotData.skipped && (
            <div className="mt-0.5 text-[10px] font-semibold text-[#059669] dark:text-[#34D399]">
              {slotData.adaptedNote}
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-1 pt-0.5 text-[10px]">
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label={`Decrease quantity for ${day} ${slotData.slot}`}
            disabled={slotData.skipped}
            onClick={() =>
              updateSlotOverride(day, slotData.slot, {
                qtyScale: Math.max(0.5, Math.round((slotData.qtyScale - 0.5) * 10) / 10),
              })
            }
            className="rounded border border-[var(--nv-border)] px-1.5 py-0.5 text-[var(--nv-ink-muted)] hover:text-[var(--nv-ink)] disabled:opacity-40"
          >
            <Minus className="h-2.5 w-2.5" />
          </button>
          <span className="font-mono font-bold text-[var(--nv-ink)]">
            {slotData.qtyScale}x
          </span>
          <button
            type="button"
            aria-label={`Increase quantity for ${day} ${slotData.slot}`}
            disabled={slotData.skipped}
            onClick={() =>
              updateSlotOverride(day, slotData.slot, {
                qtyScale: Math.min(2, Math.round((slotData.qtyScale + 0.5) * 10) / 10),
              })
            }
            className="rounded border border-[var(--nv-border)] px-1.5 py-0.5 text-[var(--nv-ink-muted)] hover:text-[var(--nv-ink)] disabled:opacity-40"
          >
            <Plus className="h-2.5 w-2.5" />
          </button>
        </div>

        <div className="flex items-center gap-1">
          {!slotData.skipped && slotData.alternatives.length > 0 && (
            <button
              type="button"
              onClick={() => {
                const cur = slotOverrides[`${day}:${slotData.slot}`]?.swapIdx ?? -1;
                updateSlotOverride(day, slotData.slot, { swapIdx: cur + 1 });
              }}
              className="inline-flex items-center gap-0.5 rounded border border-[var(--nv-border)] px-1.5 py-0.5 font-semibold text-[var(--nv-ink)] hover:border-[var(--nv-gold)]"
            >
              <Repeat className="h-2.5 w-2.5 text-[var(--nv-gold)]" />
              Swap
            </button>
          )}
          <button
            type="button"
            onClick={() =>
              updateSlotOverride(day, slotData.slot, {
                skipped: !slotData.skipped,
              })
            }
            className={`inline-flex items-center gap-0.5 rounded border px-1.5 py-0.5 font-semibold ${
              slotData.skipped
                ? "border-[#059669]/40 bg-[#059669]/15 text-[#059669] dark:text-[#34D399]"
                : "border-[var(--nv-border)] text-[var(--nv-ink-muted)] hover:text-[var(--nv-ink)]"
            }`}
          >
            <SkipForward className="h-2.5 w-2.5" />
            {slotData.skipped ? "Restore" : "Skip"}
          </button>
          {onQuickLogSlot && !slotData.skipped && (
            <button
              type="button"
              onClick={() => onQuickLogSlot(slotData.title)}
              className="rounded bg-[#059669]/12 px-1.5 py-0.5 font-bold text-[#059669] hover:bg-[#059669]/20 dark:text-[#34D399]"
            >
              Log
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <section
      id="weekly-plan"
      aria-label="NutriVision Pro Smart Indian Budget Meal Planner"
      className="nv-card space-y-4 border-[#059669]/35 p-5 sm:p-6 dark:border-[#10B981]/30"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#D97706]/35 bg-[#F59E0B]/10 px-2.5 py-0.5 font-mono text-[10.5px] font-bold tracking-wider text-[#B45309] dark:text-[#F3CA7A]">
            <Crown className="h-3 w-3" />
            NUTRIVISION PRO • ₹149 / MONTH FLAGSHIP SYSTEM
          </div>
          <h2 className="nv-serif text-2xl font-normal text-[var(--nv-ink)] sm:text-3xl">
            {plan.planTitle}
          </h2>
          <p className="text-xs text-[var(--nv-ink-muted)]">
            {plan.adaptationSummary}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {proUnlocked ? (
            <span className="inline-flex items-center gap-1 rounded-xl border border-[#10B981]/40 bg-[#10B981]/12 px-3 py-1.5 text-[11px] font-bold text-[#059669] dark:text-[#34D399]">
              <Crown className="h-3.5 w-3.5" />
              {proSourceLabel || "Pro Active"}
            </span>
          ) : (
            <button
              type="button"
              onClick={() => {
                setProPreviewEnabled(true);
                setProUnlocked(true);
                setProSourceLabel("Pro Preview Active");
              }}
              className="rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3 py-2 text-[11px] font-semibold text-[var(--nv-ink)] hover:border-[var(--nv-gold)]"
            >
              Preview Pro Features
            </button>
          )}
          <Link
            href="/pro"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#B6842D] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#9E7122] dark:bg-[#E5B869] dark:text-[#0B0B0D]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {proUnlocked ? "Manage Pro / Razorpay" : "Upgrade ₹149/mo (Razorpay)"}
          </Link>
        </div>
      </div>

      {/* Pro Family Profiles Switcher + Exportable Reports Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3.5 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 font-bold text-[var(--nv-ink-muted)]">
            <Users className="h-3.5 w-3.5 text-[var(--nv-gold)]" />
            Family Profile:
          </span>
          <button
            type="button"
            onClick={() => handleSelectFamilyMember("self")}
            className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
              activeFamilyId === "self"
                ? "border-[#059669] bg-[#059669]/12 text-[#059669] dark:text-[#34D399]"
                : "border-[var(--nv-border)] bg-[var(--nv-surface)] text-[var(--nv-ink-muted)]"
            }`}
          >
            {profile.full_name || "Self"}
          </button>
          {familyProfiles.map((m) => (
            <span
              key={m.id}
              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold ${
                activeFamilyId === m.id
                  ? "border-[#059669] bg-[#059669]/12 text-[#059669] dark:text-[#34D399]"
                  : "border-[var(--nv-border)] bg-[var(--nv-surface)] text-[var(--nv-ink-muted)]"
              }`}
            >
              <button
                type="button"
                onClick={() => handleSelectFamilyMember(m.id)}
              >
                {m.name} ({m.relation})
              </button>
              <button
                type="button"
                aria-label={`Remove ${m.name}`}
                onClick={() => {
                  const next = deleteFamilyProfile(m.id);
                  setFamilyProfiles(next);
                  if (activeFamilyId === m.id) handleSelectFamilyMember("self");
                }}
                className="opacity-60 hover:text-red-400 hover:opacity-100"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </span>
          ))}
          <button
            type="button"
            onClick={() => setAddingFamily((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-dashed border-[var(--nv-border)] px-2 py-1 text-[11px] font-semibold text-[var(--nv-ink)] hover:border-[var(--nv-gold)]"
          >
            <UserPlus className="h-3 w-3" />
            Add Member
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              if (!proUnlocked) {
                setProModalOpen(true);
                return;
              }
              exportWeeklyPlanCsv({
                plan,
                profileName: activeFamilyMember?.name || profile.full_name || "Self",
                userPrices,
              });
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--nv-ink)] hover:border-[var(--nv-gold)]"
          >
            <Download className="h-3 w-3 text-[#059669]" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => {
              if (!proUnlocked) {
                setProModalOpen(true);
                return;
              }
              openPrintableWeeklyReport({
                plan,
                profileName: activeFamilyMember?.name || profile.full_name || "Self",
                userPrices,
              });
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--nv-ink)] hover:border-[var(--nv-gold)]"
          >
            <Printer className="h-3 w-3 text-[var(--nv-gold)]" />
            Print / PDF Report
          </button>
        </div>
      </div>

      {addingFamily && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] p-3 text-xs">
          <input
            type="text"
            value={newMemberName}
            onChange={(e) => setNewMemberName(e.target.value)}
            placeholder="Family member name (e.g. Priya)"
            className="h-8 flex-1 rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2.5 text-xs text-[var(--nv-ink)]"
          />
          <select
            value={newMemberRelation}
            onChange={(e) => setNewMemberRelation(e.target.value)}
            aria-label="Family relation"
            className="h-8 rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2 text-xs text-[var(--nv-ink)]"
          >
            <option value="Mother">Mother</option>
            <option value="Father">Father</option>
            <option value="Spouse">Spouse</option>
            <option value="Sibling">Sibling</option>
            <option value="Other">Other</option>
          </select>
          <button
            type="button"
            onClick={handleAddFamilyMember}
            className="h-8 rounded-lg bg-[#059669] px-3 font-bold text-white dark:bg-[#10B981] dark:text-[#04140E]"
          >
            Save Profile
          </button>
        </div>
      )}

      {/* Indian Budget Mode Controls */}
      <div className="nv-card-nested space-y-3 p-3.5 text-xs">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {/* Daily Budget Input */}
          <div>
            <label className="mb-1 flex items-center gap-1 font-semibold text-[var(--nv-ink-muted)]">
              <IndianRupee className="h-3 w-3 text-[#059669]" />
              Daily Food Budget (₹/day)
            </label>
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                aria-label="Daily food budget in rupees"
                min={50}
                max={600}
                step={10}
                value={dailyBudgetInr}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  if (Number.isFinite(val) && val >= 40) setDailyBudgetInr(val);
                }}
                className="h-8 w-20 rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2 font-mono font-bold text-[var(--nv-ink)] outline-none focus:border-[#059669]"
              />
              {[80, 100, 150, 200].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setDailyBudgetInr(amt)}
                  className={`rounded-lg border px-2 py-1 font-mono text-[10.5px] font-bold ${
                    dailyBudgetInr === amt
                      ? "border-[#059669] bg-[#059669]/15 text-[#059669] dark:text-[#34D399]"
                      : "border-[var(--nv-border)] bg-[var(--nv-surface)] text-[var(--nv-ink-muted)]"
                  }`}
                >
                  ₹{amt}
                </button>
              ))}
            </div>
          </div>

          {/* Diet Preference */}
          <div>
            <label className="mb-1 block font-semibold text-[var(--nv-ink-muted)]">
              Diet Mode
            </label>
            <select
              aria-label="Weekly planner diet mode"
              value={dietType}
              onChange={(e) => setDietType(e.target.value as PlannerDietType)}
              className="h-8 w-full rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2 text-xs font-semibold text-[var(--nv-ink)]"
            >
              <option value="vegetarian">Vegetarian</option>
              <option value="vegan">Vegan</option>
              <option value="egg">Eggitarian (Veg + Egg)</option>
              <option value="non_veg">Non-Vegetarian</option>
            </select>
          </div>

          {/* Place Mode: Home, Hostel, or Mess */}
          <div>
            <label className="mb-1 block font-semibold text-[var(--nv-ink-muted)]">
              Home, Hostel or Mess
            </label>
            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  { id: "home", label: "Home" },
                  { id: "hostel", label: "Hostel" },
                  { id: "mess", label: "Mess" },
                ] as const
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPlaceMode(p.id)}
                  className={`h-8 rounded-lg border px-1.5 text-[11px] font-semibold ${
                    placeMode === p.id
                      ? "border-[#059669] bg-[#059669] text-white dark:bg-[#10B981] dark:text-[#04140E]"
                      : "border-[var(--nv-border)] bg-[var(--nv-surface)] text-[var(--nv-ink-muted)]"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Cooking Time */}
          <div>
            <label className="mb-1 block font-semibold text-[var(--nv-ink-muted)]">
              Cooking Time
            </label>
            <select
              aria-label="Weekly planner cooking time"
              value={cookingTime}
              onChange={(e) => setCookingTime(e.target.value as PlannerCookTime)}
              className="h-8 w-full rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2 text-xs font-semibold text-[var(--nv-ink)]"
            >
              <option value="no_cook">No-Cook (0–5 min)</option>
              <option value="quick_15">Quick Cook (10–15 min)</option>
              <option value="full_cook">Full Home Cook (25m+)</option>
            </select>
          </div>
        </div>

        {/* Nutrition Goal + Preferences & Allergies */}
        <div className="grid gap-3 border-t border-[var(--nv-border)] pt-2.5 sm:grid-cols-2">
          <div>
            <label className="mb-1 block font-semibold text-[var(--nv-ink-muted)]">
              General Nutrition Goal
            </label>
            <select
              aria-label="Weekly planner nutrition goal"
              value={fitnessGoal}
              onChange={(e) => setFitnessGoal(e.target.value as FitnessGoal)}
              className="h-8 w-full rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2 text-xs font-semibold text-[var(--nv-ink)]"
            >
              {FITNESS_GOALS.map((g) => (
                <option key={g} value={g}>
                  {FITNESS_GOAL_LABELS[g]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <span className="mb-1 block font-semibold text-[var(--nv-ink-muted)]">
              Allergy Exclusions &amp; Sensitivities
            </span>
            <div className="flex flex-wrap gap-1.5">
              {["Dairy", "Peanuts", "Soy", "Eggs"].map((allergy) => {
                const active = allergies.some(
                  (a) => a.toLowerCase() === allergy.toLowerCase()
                );
                return (
                  <button
                    key={allergy}
                    type="button"
                    onClick={() => toggleAllergyChip(allergy)}
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${
                      active
                        ? "border-[#E07A5F] bg-[#E07A5F]/15 text-[#B45309] dark:text-[#FCA5A5]"
                        : "border-[var(--nv-border)] bg-[var(--nv-surface)] text-[var(--nv-ink-muted)]"
                    }`}
                  >
                    {active ? "✕ Exclude " : ""}{allergy}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Available Foods Toggle Chips */}
        <div className="space-y-1">
          <span className="font-semibold text-[var(--nv-ink-muted)]">
            Available Pantry Staples:
          </span>
          <div className="flex flex-wrap gap-1.5">
            {PLANNER_AVAILABLE_FOODS.map((food) => {
              const active = availableFoods.includes(food);
              return (
                <button
                  key={food}
                  type="button"
                  onClick={() => toggleAvailableFood(food)}
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${
                    active
                      ? "border-[#059669] bg-[#059669]/12 text-[#059669] dark:text-[#34D399]"
                      : "border-[var(--nv-border)] bg-[var(--nv-surface)] text-[var(--nv-ink-muted)]"
                  }`}
                >
                  {active ? "✓ " : ""}{food}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Safety & Honest Local Cost Estimate Banner */}
      <div className="flex items-start gap-2 rounded-xl border border-[#059669]/25 bg-[#059669]/8 px-3.5 py-2.5 text-[11.5px] text-[var(--nv-ink)]">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#059669] dark:text-[#34D399]" />
        <div className="space-y-0.5">
          <div>{plan.safetyGuardrailNote}</div>
          <div className="text-[11px] text-[var(--nv-ink-muted)]">
            {plan.logInsights[0]}
          </div>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--nv-border)] pb-3">
        <div className="inline-flex flex-wrap rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab("plan")}
            className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 font-semibold ${
              activeTab === "plan"
                ? "bg-[var(--nv-surface)] text-[var(--nv-ink)] shadow-sm"
                : "text-[var(--nv-ink-muted)]"
            }`}
          >
            <CalendarDays className="h-3.5 w-3.5" />
            7-Day Adaptive Plan
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("shopping")}
            className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 font-semibold ${
              activeTab === "shopping"
                ? "bg-[var(--nv-surface)] text-[var(--nv-ink)] shadow-sm"
                : "text-[var(--nv-ink-muted)]"
            }`}
          >
            <ShoppingBasket className="h-3.5 w-3.5" />
            Budget Grocery List (~₹{customWeeklyTotalInr} est.)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("report")}
            className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 font-semibold ${
              activeTab === "report"
                ? "bg-[var(--nv-surface)] text-[var(--nv-ink)] shadow-sm"
                : "text-[var(--nv-ink-muted)]"
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5" />
            Weekly Report &amp; Swaps
          </button>
        </div>

        <span className="text-[11px] font-medium text-[var(--nv-ink-muted)]">
          Tip: Click <strong>Skip</strong> on Lunch to see Dinner adapt live!
        </span>
      </div>

      {/* Tab 1: 7-Day Interactive Budget & Skip-Adaptive Plan */}
      {activeTab === "plan" && (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {plan.days.map((d) => (
            <div
              key={d.day}
              className={`nv-card-nested flex flex-col justify-between gap-2.5 p-3.5 text-xs ${
                d.hasAdaptation ? "border-[#059669]/45" : ""
              }`}
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span className="text-sm font-bold text-[var(--nv-ink)]">
                    {d.day}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                      d.dayEstInr <= dailyBudgetInr
                        ? "bg-[#059669]/15 text-[#059669] dark:text-[#34D399]"
                        : "bg-[#F59E0B]/15 text-[#B45309] dark:text-[#F3CA7A]"
                    }`}
                  >
                    ~₹{d.dayEstInr} est. • {d.dayTotalCalories} kcal • {d.dayTotalProteinG}g P
                  </span>
                </div>

                <div className="space-y-1.5">
                  {renderSlotRow(d.day, "B", d.breakfast)}
                  {renderSlotRow(d.day, "L", d.lunch)}
                  {renderSlotRow(d.day, "S", d.snack)}
                  {renderSlotRow(d.day, "D", d.dinner)}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab 2: Budget Grocery List with User-Entered Market Prices */}
      {activeTab === "shopping" && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3.5 py-2.5 text-xs">
            <span className="text-[var(--nv-ink-muted)]">
              Prices start as <strong className="text-[var(--nv-ink)]">local bazaar estimates (not verified vendor quotes)</strong>—enter your own local price below to calculate exact weekly spend.
            </span>
            <span className="font-mono font-bold text-[#059669] dark:text-[#34D399]">
              Week Total: ₹{customWeeklyTotalInr} (~₹{Math.round(customWeeklyTotalInr / 7)}/day)
            </span>
          </div>

          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {plan.shoppingItems.map((item) => {
              const done = Boolean(checkedItems[item.id]);
              const curPrice = userPrices[item.id] ?? item.localEstimateInr;
              return (
                <div
                  key={item.id}
                  className="nv-card-nested flex flex-col justify-between gap-2 p-3 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => toggleGrocery(item.id)}
                    className={`flex w-full items-start gap-2 text-left ${
                      done
                        ? "text-[var(--nv-ink-muted)] line-through opacity-60"
                        : "text-[var(--nv-ink)]"
                    }`}
                  >
                    {done ? (
                      <CheckSquare className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#059669]" />
                    ) : (
                      <Square className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--nv-ink-muted)]" />
                    )}
                    <div>
                      <div className="font-semibold">{item.name}</div>
                      <div className="text-[10.5px] text-[var(--nv-ink-muted)]">
                        {item.category} • {item.qtyLabel}
                      </div>
                    </div>
                  </button>

                  <div className="flex items-center justify-between gap-2 border-t border-[var(--nv-border)] pt-2">
                    <span className="text-[10px] text-[var(--nv-ink-muted)]">
                      {userPrices[item.id] !== undefined
                        ? "Your entered price"
                        : `Local est. (~₹${item.localEstimateInr})`}
                    </span>
                    <div className="flex items-center gap-1">
                      <span className="text-[11px] font-bold text-[var(--nv-ink-muted)]">₹</span>
                      <input
                        type="number"
                        aria-label={`Your price for ${item.name}`}
                        min={0}
                        step={5}
                        value={curPrice}
                        onChange={(e) => {
                          const v = parseFloat(e.target.value);
                          if (Number.isFinite(v) && v >= 0) {
                            setUserPrices((prev) => ({ ...prev, [item.id]: v }));
                          }
                        }}
                        className="h-7 w-16 rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2 text-right font-mono text-xs font-bold text-[var(--nv-ink)]"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 3: Weekly Nutrition Trends Report & Practical Swaps */}
      {activeTab === "report" && (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="nv-card-nested p-3.5 text-xs">
              <div className="text-[var(--nv-ink-muted)]">Logged Scans Analyzed</div>
              <div className="mt-1 font-mono text-xl font-bold text-[var(--nv-ink)]">
                {plan.weeklyReport.mealsLoggedCount}
              </div>
              <div className="mt-0.5 text-[10.5px] text-[var(--nv-ink-muted)]">
                Real logged meals (no invented data)
              </div>
            </div>
            <div className="nv-card-nested p-3.5 text-xs">
              <div className="text-[var(--nv-ink-muted)]">Avg Calories / Meal</div>
              <div className="mt-1 font-mono text-xl font-bold text-[var(--nv-ink)]">
                {plan.weeklyReport.avgLoggedCalories !== null
                  ? `${plan.weeklyReport.avgLoggedCalories} kcal`
                  : "—"}
              </div>
            </div>
            <div className="nv-card-nested p-3.5 text-xs">
              <div className="text-[var(--nv-ink-muted)]">Avg Protein / Meal</div>
              <div className="mt-1 font-mono text-xl font-bold text-[#059669] dark:text-[#34D399]">
                {plan.weeklyReport.avgLoggedProtein !== null
                  ? `${plan.weeklyReport.avgLoggedProtein} g`
                  : "—"}
              </div>
              <div className="mt-0.5 text-[10.5px] text-[var(--nv-ink-muted)]">
                Daily goal: {plan.weeklyReport.proteinTargetG} g
              </div>
            </div>
            <div className="nv-card-nested p-3.5 text-xs">
              <div className="text-[var(--nv-ink-muted)]">Top Repeated Meal</div>
              <div className="mt-1 truncate text-sm font-bold text-[var(--nv-ink)]">
                {plan.weeklyReport.topRepeatedFood || "None logged yet"}
              </div>
              <div className="mt-0.5 text-[10.5px] text-[var(--nv-ink-muted)]">
                {plan.weeklyReport.highSodiumCount} high-sodium watch(es)
              </div>
            </div>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-3">
            {plan.subs.map((sub) => (
              <div
                key={sub.insteadOf}
                className="nv-card-nested space-y-1.5 p-3.5 text-xs"
              >
                <div className="flex items-center gap-1.5 text-[11px] text-[var(--nv-ink-muted)] line-through">
                  <Utensils className="h-3 w-3 shrink-0" />
                  <span>Instead of: {sub.insteadOf}</span>
                </div>
                <div className="font-bold text-[#059669] dark:text-[#34D399]">
                  Use: {sub.useThis}
                </div>
                <p className="text-[11px] text-[var(--nv-ink-muted)]">
                  {sub.whyItHelps}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      <ProUpgradeModal
        open={proModalOpen}
        onClose={() => setProModalOpen(false)}
        onProActivated={() => {
          setProUnlocked(true);
          setProSourceLabel("Pro Active");
        }}
      />
    </section>
  );
}
