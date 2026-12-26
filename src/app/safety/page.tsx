"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock,
  Package,
  ThermometerSnowflake,
} from "lucide-react";

type FoodCategoryKey =
  | "cooked_meat_fish"
  | "cooked_grains_pasta"
  | "fresh_produce"
  | "dairy_eggs"
  | "cut_fruit_salads"
  | "baked_breads";

interface SafetyRule {
  label: string;
  roomTempLimit: string;
  fridgeRange: string;
  fridgeDaysMax: number;
  freezerRange: string;
  refrigerationTips: string;
  spoilageSigns: string[];
}

const SAFETY_GUIDE: Record<FoodCategoryKey, SafetyRule> = {
  cooked_meat_fish: {
    label: "Cooked Meat, Poultry, or Fish",
    roomTempLimit: "Max 2 hours (1 hour if ambient temp > 32°C / 90°F)",
    fridgeRange: "3–4 days (meat/poultry) • 2–3 days (cooked fish)",
    fridgeDaysMax: 3,
    freezerRange: "2–4 months at -18°C (0°F) in airtight freezer wrap",
    refrigerationTips:
      "Cool shallowly and refrigerate at ≤4°C (40°F) promptly. Reheat leftovers to an internal 74°C (165°F) before eating.",
    spoilageSigns: [
      "Sour, sulfur, or ammonia odor",
      "Sticky or slimy surface film",
      "Greyish-green discoloration or fuzzy spots",
    ],
  },
  cooked_grains_pasta: {
    label: "Cooked Dal, Rice, Quinoa & Pasta",
    roomTempLimit: "Max 2 hours — high risk of Bacillus cereus spore growth if left warm",
    fridgeRange: "3–4 days in sealed shallow container",
    fridgeDaysMax: 3,
    freezerRange: "1–3 months portioned flat",
    refrigerationTips:
      "Never leave cooked rice or dal cooling overnight on a stove. Spread thinly to chill quickly below 4°C (40°F).",
    spoilageSigns: [
      "Fermented or sour smell",
      "Mushy, overly wet, or stringy texture",
      "Visible dark/pink/white mold spots",
    ],
  },
  fresh_produce: {
    label: "Fresh Whole Vegetables & Leafy Greens",
    roomTempLimit: "Depends on produce (root veggies days; leafy greens 2–4 hrs)",
    fridgeRange: "3–7 days (leafy greens) • 1–3 weeks (carrots, broccoli, peppers)",
    fridgeDaysMax: 5,
    freezerRange: "8–12 months (blanch vegetables before freezing)",
    refrigerationTips:
      "Store leafy greens dry with a breathable paper towel in the crisper drawer (1–4°C). Wash right before eating.",
    spoilageSigns: [
      "Wilted, blackened, or liquefied leaves",
      "Musty cellar odor",
      "Soft sunken wet spots on peppers or cucumbers",
    ],
  },
  dairy_eggs: {
    label: "Paneer, Dairy, Yogurt, Cheese & Eggs",
    roomTempLimit: "Max 2 hours for paneer, milk, curd, or cooked egg dishes",
    fridgeRange: "3–5 days fresh paneer/curd • 3–5 weeks shell eggs (on interior shelf)",
    fridgeDaysMax: 4,
    freezerRange: "Paneer cubes freeze 1–2 months; fluid dairy separates upon thawing",
    refrigerationTips:
      "Keep dairy on middle/lower shelves rather than the warmer refrigerator door.",
    spoilageSigns: [
      "Curdling or clumping in milk",
      "Sharp rancid or yeast-like odor",
      "Surface mold on soft cheeses (discard entire soft dairy item)",
    ],
  },
  cut_fruit_salads: {
    label: "Cut Fruit & Pre-Dressed Salads",
    roomTempLimit: "Max 2 hours (1 hour in warm weather)",
    fridgeRange: "2–4 days (cut melon/berries) • 1–2 days (dressed salads)",
    fridgeDaysMax: 2,
    freezerRange: "Cut fruit freezes 6–9 months; dressed greens do not freeze well",
    refrigerationTips:
      "Keep dressings separate until serving and store cut melon tightly covered at ≤4°C.",
    spoilageSigns: [
      "Fizzy carbonation or alcoholic fermentation aroma",
      "Translucent waterlogged breakdown",
      "Visible white/green mold fuzz",
    ],
  },
  baked_breads: {
    label: "Rotis, Artisan Bread & Baked Goods",
    roomTempLimit: "1–3 days in a cool, dry breadbox (avoid humid sun)",
    fridgeRange: "3–5 days sealed (or freeze extra portions to avoid staling)",
    fridgeDaysMax: 4,
    freezerRange: "2–3 months sliced in a tightly sealed bag",
    refrigerationTips:
      "For daily bread or rotis, wrap tightly once cooled and refrigerate/freeze extra portions cleanly.",
    spoilageSigns: [
      "Blue, green, white, or black mold patches (discard whole loaf)",
      "Stale/musty damp odor",
    ],
  },
};

export default function SafetyPage() {
  const [labelMode, setLabelMode] = useState<"labelled" | "unlabelled">("labelled");
  const [nowMs, setNowMs] = useState<number | null>(null);
  const [mfgDate, setMfgDate] = useState("2026-12-01");
  const [expDate, setExpDate] = useState("2027-02-01");
  const [prepDate, setPrepDate] = useState("2026-12-19");

  useEffect(() => {
    const t = Date.now();
    const mfg = new Date(t - 15 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const exp = new Date(t + 45 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const today = new Date(t).toISOString().slice(0, 10);
    queueMicrotask(() => {
      setNowMs(t);
      setMfgDate(mfg);
      setExpDate(exp);
      setPrepDate(today);
    });
  }, []);

  const [category, setCategory] = useState<FoodCategoryKey>("cooked_grains_pasta");
  const [hoursSincePrep, setHoursSincePrep] = useState<string>("2");
  const [storageState, setStorageState] = useState<"room" | "fridge" | "freezer">("fridge");
  const [packaging, setPackaging] = useState<"airtight" | "open" | "takeout">("airtight");

  const guide = SAFETY_GUIDE[category];

  const labelledVerdict = useMemo(() => {
    const mfg = new Date(`${mfgDate}T00:00:00`).getTime();
    const exp = new Date(`${expDate}T23:59:59`).getTime();
    if (nowMs === null) {
      return {
        status: "Calculating shelf life…",
        level: "good" as const,
        remainingPct: 100,
        detail: "Comparing Manufacturing & Expiry dates against current date.",
      };
    }
    const now = nowMs;
    if (!Number.isFinite(mfg) || !Number.isFinite(exp) || exp <= mfg) {
      return {
        status: "Invalid Dates",
        level: "caution" as const,
        remainingPct: 0,
        detail: "Ensure Expiry / Best Before date is later than Manufacturing date.",
      };
    }
    const msLeft = exp - now;
    const daysLeft = Math.ceil(msLeft / (1000 * 60 * 60 * 24));
    const totalSpan = Math.max(1, exp - mfg);
    const remainingPct = Math.max(0, Math.min(100, Math.round((msLeft / totalSpan) * 100)));

    if (daysLeft < 0) {
      return {
        status: `Expired (${Math.abs(daysLeft)}d ago)`,
        level: "caution" as const,
        remainingPct: 0,
        detail: "Past printed expiry date. Avoid eating perishable chilled/dairy/meat products past Use-By.",
      };
    }
    if (daysLeft <= 5) {
      return {
        status: `Use Soon (${daysLeft}d left)`,
        level: "info" as const,
        remainingPct,
        detail: `${remainingPct}% of labelled shelf-life remaining. Inspect seal and consume soon.`,
      };
    }
    return {
      status: `Fresh & Within Date (${daysLeft}d left)`,
      level: "good" as const,
      remainingPct,
      detail: `${remainingPct}% of sealed shelf-life remaining until ${expDate}. Store per pack label.`,
    };
  }, [mfgDate, expDate, nowMs]);

  const unlabelledDates = useMemo(() => {
    const base = new Date(`${prepDate}T12:00:00`);
    if (Number.isNaN(base.getTime())) {
      return { roomCutoff: "Within 2 hours of cooking", fridgeExp: "See range below" };
    }
    const fridgeEnd = new Date(base);
    fridgeEnd.setDate(fridgeEnd.getDate() + guide.fridgeDaysMax);
    return {
      roomCutoff: `Same day (${prepDate}) — max 2 hrs unrefrigerated`,
      fridgeExp: fridgeEnd.toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
    };
  }, [prepDate, guide.fridgeDaysMax]);

  const contextualAssessment = useMemo(() => {
    const hrs = Number(hoursSincePrep) || 0;
    if (storageState === "room" && hrs > 2) {
      return {
        level: "caution" as const,
        title: "Extended Room-Temperature Hold Detected",
        message:
          "Perishable cooked or cut foods held above 4°C (40°F) for more than 2 hours enter the bacterial danger zone (4°C–60°C). Standard food safety guidelines recommend discarding perishable leftovers left out >2 hours (or >1 hour in hot environments).",
      };
    }
    if (packaging === "open" && storageState === "fridge") {
      return {
        level: "info" as const,
        title: "Transfer to Airtight Packaging",
        message:
          "Open bowls or unsealed wrappers accelerate moisture loss, odor absorption, and cross-contamination in the fridge. Transfer to a clean, lidded food-grade container.",
      };
    }
    if (packaging === "takeout" && storageState === "room") {
      return {
        level: "info" as const,
        title: "Check Takeout Holding Time",
        message:
          "Verify how long the item stayed warm during transit and refrigerate within 2 hours of cooking (1 hour in warm weather).",
      };
    }
    return {
      level: "good" as const,
      title: "Safe Storage Practice",
      message:
        storageState === "freezer"
          ? "Freezing at -18°C (0°F) pauses microbial growth (though quality gradually declines over months). Thaw in the refrigerator, never on the counter."
          : storageState === "fridge"
            ? `Keep refrigerator at ≤4°C (40°F) and follow the typical range (${guide.fridgeRange}).${packaging === "takeout" ? " Transferring restaurant containers into airtight glass/BPA-free containers helps track freshness." : ""}`
            : "Consume promptly within 2 hours of preparation or chill immediately.",
    };
  }, [hoursSincePrep, storageState, packaging, guide.fridgeRange]);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div>
        <h1 className="nv-serif text-3xl font-normal tracking-tight text-[var(--nv-ink)]">
          Food Freshness &amp; Expiry Checker
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-[var(--nv-ink-muted)]">
          Check how many days are left on <strong>packaged foods</strong>, or find out how long{" "}
          <strong>homemade and fresh meals</strong> stay safe to eat.
        </p>

        <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-[#D97706]/35 bg-[#F59E0B]/8 p-3.5 text-xs text-[var(--nv-ink)]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706] dark:text-[#F3CA7A]" />
          <div>
            <strong>Food Safety &amp; Photo Guardrail:</strong> A camera image cannot detect bacteria, internal rot inside whole fruit, or predict individual diseases. Always inspect all sides (using 360° scan mode), check odor/texture, and cut produce open if unsure.
          </div>
        </div>
      </div>

      {/* Labelled vs Unlabelled Expiry & Manufacturing Checker */}
      <section className="nv-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CalendarClock className="h-5 w-5 text-[var(--nv-gold)]" />
            <h2 className="nv-serif text-2xl font-normal text-[var(--nv-ink)]">
              Check Expiry &amp; Freshness Dates
            </h2>
          </div>
          <div className="inline-flex rounded-full border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] p-1 text-xs">
            <button
              type="button"
              onClick={() => setLabelMode("labelled")}
              className={`rounded-full px-3.5 py-1.5 font-semibold transition-colors ${
                labelMode === "labelled"
                  ? "bg-[#B6842D] text-white dark:bg-[#E5B869] dark:text-[#0B0B0D]"
                  : "text-[var(--nv-ink-muted)] hover:text-[var(--nv-ink)]"
              }`}
            >
              Packaged Food (With Dates)
            </button>
            <button
              type="button"
              onClick={() => setLabelMode("unlabelled")}
              className={`rounded-full px-3.5 py-1.5 font-semibold transition-colors ${
                labelMode === "unlabelled"
                  ? "bg-[#B6842D] text-white dark:bg-[#E5B869] dark:text-[#0B0B0D]"
                  : "text-[var(--nv-ink-muted)] hover:text-[var(--nv-ink)]"
              }`}
            >
              Fresh / Homemade (No Label)
            </button>
          </div>
        </div>

        {labelMode === "labelled" ? (
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--nv-ink-muted)]">
                Made / Packed Date
              </label>
              <input
                type="date"
                value={mfgDate}
                onChange={(e) => setMfgDate(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3 py-2 text-sm text-[var(--nv-ink)] outline-none focus:border-[var(--nv-gold)]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--nv-ink-muted)]">
                Expiry / Best Before Date
              </label>
              <input
                type="date"
                value={expDate}
                onChange={(e) => setExpDate(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3 py-2 text-sm text-[var(--nv-ink)] outline-none focus:border-[var(--nv-gold)]"
              />
            </div>
            <div className="nv-card-nested flex flex-col justify-between p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[var(--nv-ink)]">
                  {labelledVerdict.status}
                </span>
                <span className="font-mono text-xs font-bold text-[var(--nv-gold)] tabular-nums">
                  {labelledVerdict.remainingPct}% left
                </span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-[var(--nv-ink-muted)]">
                {labelledVerdict.detail}
              </p>
            </div>
          </div>
        ) : (
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--nv-ink-muted)]">
                Date Cooked or Bought
              </label>
              <input
                type="date"
                value={prepDate}
                onChange={(e) => setPrepDate(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3 py-2 text-sm text-[var(--nv-ink)] outline-none focus:border-[var(--nv-gold)]"
              />
            </div>
            <div className="nv-card-nested p-4">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--nv-ink-muted)]">
                Safe Outside Fridge
              </div>
              <div className="mt-1 text-xs font-semibold text-[var(--nv-ink)]">
                {unlabelledDates.roomCutoff}
              </div>
            </div>
            <div className="nv-card-nested p-4">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--nv-ink-muted)]">
                Safe in Fridge Until
              </div>
              <div className="mt-1 font-mono text-sm font-bold text-[var(--nv-gold)]">
                By {unlabelledDates.fridgeExp}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Interactive Storage Condition Checker */}
      <section className="nv-card p-6">
        <h2 className="nv-serif text-2xl font-normal text-[var(--nv-ink)]">
          Interactive Storage &amp; Preparation Check
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--nv-ink-muted)]">
              Food Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as FoodCategoryKey)}
              className="mt-1.5 w-full rounded-xl border border-[var(--nv-border)] bg-[var(--nv-bg)] px-3 py-2.5 text-sm text-[var(--nv-ink)] outline-none focus:border-[var(--nv-gold)]"
            >
              {(Object.keys(SAFETY_GUIDE) as FoodCategoryKey[]).map((key) => (
                <option key={key} value={key}>
                  {SAFETY_GUIDE[key].label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--nv-ink-muted)]">
              Hours Since Prepared / Opened
            </label>
            <input
              type="number"
              min={0}
              max={720}
              value={hoursSincePrep}
              onChange={(e) => setHoursSincePrep(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[var(--nv-border)] bg-[var(--nv-bg)] px-3 py-2.5 text-sm text-[var(--nv-ink)] outline-none focus:border-[var(--nv-gold)]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--nv-ink-muted)]">
              Storage Condition
            </label>
            <select
              value={storageState}
              onChange={(e) =>
                setStorageState(e.target.value as "room" | "fridge" | "freezer")
              }
              className="mt-1.5 w-full rounded-xl border border-[var(--nv-border)] bg-[var(--nv-bg)] px-3 py-2.5 text-sm text-[var(--nv-ink)] outline-none focus:border-[var(--nv-gold)]"
            >
              <option value="room">Room Temperature (&gt;4°C)</option>
              <option value="fridge">Refrigerated (≤4°C / 40°F)</option>
              <option value="freezer">Frozen (≤-18°C / 0°F)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--nv-ink-muted)]">
              Packaging Details
            </label>
            <select
              value={packaging}
              onChange={(e) =>
                setPackaging(e.target.value as "airtight" | "open" | "takeout")
              }
              className="mt-1.5 w-full rounded-xl border border-[var(--nv-border)] bg-[var(--nv-bg)] px-3 py-2.5 text-sm text-[var(--nv-ink)] outline-none focus:border-[var(--nv-gold)]"
            >
              <option value="airtight">Sealed Airtight Container</option>
              <option value="open">Open Plate / Loose Wrap</option>
              <option value="takeout">Restaurant Takeout Container</option>
            </select>
          </div>
        </div>

        <div
          className={`mt-5 flex items-start gap-3 rounded-2xl border p-4 ${
            contextualAssessment.level === "caution"
              ? "border-[#C45B3E]/30 bg-[var(--nv-danger-bg)] text-[var(--nv-danger-ink)]"
              : contextualAssessment.level === "info"
                ? "border-[#B6842D]/30 bg-[var(--nv-warning-bg)] text-[var(--nv-warning-ink)]"
                : "border-[#B6842D]/30 bg-[var(--nv-gold-soft)] text-[var(--nv-gold)]"
          }`}
        >
          {contextualAssessment.level === "caution" ? (
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
          )}
          <div>
            <div className="text-sm font-bold">{contextualAssessment.title}</div>
            <p className="mt-1 text-xs leading-relaxed">
              {contextualAssessment.message}
            </p>
          </div>
        </div>
      </section>

      {/* Detailed Category Reference */}
      <section className="grid gap-6 md:grid-cols-3">
        <div className="nv-card p-6">
          <div className="flex items-center gap-2 text-sm font-bold text-[var(--nv-ink)]">
            <Clock className="h-4 w-4 text-[var(--nv-gold)]" />
            Typical Shelf-Life Ranges
          </div>
          <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-[var(--nv-ink-muted)]">
            <li>
              <strong className="text-[var(--nv-ink)]">Room Temperature:</strong>{" "}
              {guide.roomTempLimit}
            </li>
            <li>
              <strong className="text-[var(--nv-ink)]">Refrigerator (≤4°C):</strong>{" "}
              {guide.fridgeRange}
            </li>
            <li>
              <strong className="text-[var(--nv-ink)]">Freezer (-18°C):</strong>{" "}
              {guide.freezerRange}
            </li>
          </ul>
        </div>

        <div className="nv-card p-6">
          <div className="flex items-center gap-2 text-sm font-bold text-[var(--nv-ink)]">
            <ThermometerSnowflake className="h-4 w-4 text-[var(--nv-gold)]" />
            Refrigeration &amp; Packaging
          </div>
          <p className="mt-4 text-xs leading-relaxed text-[var(--nv-ink-muted)]">
            {guide.refrigerationTips}
          </p>
          <div className="mt-4 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] p-3 text-xs text-[var(--nv-ink-muted)]">
            <div className="flex items-center gap-1.5 font-bold text-[var(--nv-ink)]">
              <Package className="h-3.5 w-3.5 text-[var(--nv-gold)]" />
              Label Guide
            </div>
            <p className="mt-1">
              <strong>“Best if Used By”</strong> reflects flavor/quality, whereas{" "}
              <strong>“Use By”</strong> (especially on chilled ready-to-eat foods)
              should be followed closely for safety.
            </p>
          </div>
        </div>

        <div className="nv-card p-6">
          <div className="flex items-center gap-2 text-sm font-extrabold text-[var(--nv-ink)]">
            <AlertTriangle className="h-4 w-4 text-[#c77d1a]" />
            Common Spoilage Signs
          </div>
          <ul className="mt-4 list-disc space-y-2 pl-4 text-xs leading-relaxed text-[var(--nv-ink-muted)]">
            {guide.spoilageSigns.map((sign) => (
              <li key={sign}>{sign}</li>
            ))}
          </ul>
          <p className="mt-4 text-[11px] font-semibold text-[var(--nv-ink)]">
            Rule of thumb: “When in doubt, throw it out.” Pathogens often have
            no visible mold or odor.
          </p>
        </div>
      </section>
    </div>
  );
}
