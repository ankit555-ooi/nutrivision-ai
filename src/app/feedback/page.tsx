"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { CheckCircle2, MessageSquareHeart, Send, Star } from "lucide-react";

type FeedbackCategory =
  | "Overall"
  | "AI Scanner"
  | "3D Anatomy"
  | "UI / Design"
  | "Indian Meals";

interface FeedbackItem {
  id: string;
  rating: number;
  category: FeedbackCategory;
  name: string;
  roleOrCity: string;
  message: string;
  createdAt: string;
}

const CATEGORIES: FeedbackCategory[] = [
  "Overall",
  "AI Scanner",
  "3D Anatomy",
  "UI / Design",
  "Indian Meals",
];

const RATING_LABELS: Record<number, string> = {
  1: "Needs Work",
  2: "Fair",
  3: "Good",
  4: "Very Good",
  5: "Excellent",
};

const STORAGE_KEY = "nutrivision_feedback_v1";

const INITIAL_FEEDBACK: FeedbackItem[] = [
  {
    id: "seed-1",
    rating: 5,
    category: "3D Anatomy",
    name: "Dr. Rohan Deshmukh",
    roleOrCity: "Pune • Sports Med",
    message:
      "Nutrient-to-muscle 3D cutaway makes iron, calcium, and B12 impact intuitive for patients.",
    createdAt: "2026-12-17T10:15:00.000Z",
  },
  {
    id: "seed-2",
    rating: 5,
    category: "Indian Meals",
    name: "Ananya Verma",
    roleOrCity: "Delhi • Nutritionist",
    message:
      "Finally a scanner that accurately reads homemade paneer thali, dal tadka, and masala dosa portions.",
    createdAt: "2026-12-17T13:40:00.000Z",
  },
  {
    id: "seed-3",
    rating: 5,
    category: "UI / Design",
    name: "Kabir Malhotra",
    roleOrCity: "Bengaluru • Product",
    message:
      "Obsidian dark interface and biometric vitamin rings feel crisp without clutter or scroll fatigue.",
    createdAt: "2026-12-18T06:20:00.000Z",
  },
];

export default function FeedbackPage() {
  const [mobileTab, setMobileTab] = useState<"write" | "reviews">("write");
  const [rating, setRating] = useState<number>(5);
  const [category, setCategory] = useState<FeedbackCategory>("Overall");
  const [name, setName] = useState("");
  const [roleOrCity, setRoleOrCity] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);
  const [items, setItems] = useState<FeedbackItem[]>(INITIAL_FEEDBACK);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as FeedbackItem[];
      if (Array.isArray(saved) && saved.length > 0) {
        queueMicrotask(() => setItems([...saved, ...INITIAL_FEEDBACK]));
      }
    } catch {
      // ignore invalid storage
    }
  }, []);

  const averageRating = useMemo(() => {
    if (items.length === 0) return "5.0";
    const sum = items.reduce((acc, item) => acc + item.rating, 0);
    return (sum / items.length).toFixed(1);
  }, [items]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmittedNotice(null);

    if (message.trim().length < 3) {
      setError("Please write a short feedback note (at least 3 characters).");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rating,
          category,
          name: name.trim(),
          roleOrCity: roleOrCity.trim(),
          message: message.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Could not submit feedback.");
        return;
      }

      const newEntry = json.entry as FeedbackItem;
      setItems((prev) => [newEntry, ...prev]);

      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        const existing = raw ? (JSON.parse(raw) as FeedbackItem[]) : [];
        window.localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify([newEntry, ...(Array.isArray(existing) ? existing : [])].slice(0, 30))
        );
      } catch {
        // ignore storage failure
      }

      setName("");
      setRoleOrCity("");
      setMessage("");
      setSubmittedNotice("Thank you! Your feedback has been recorded.");
    } catch {
      setError("Network error while submitting feedback.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex h-full max-w-[1400px] flex-col overflow-hidden px-3 pt-1 pb-2 min-[960px]:px-6 min-[960px]:pb-4">
      {/* Mobile Sub-Switcher so Feedback fits inside 1 screen cleanly */}
      <div className="mb-2.5 grid shrink-0 grid-cols-2 gap-1 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface)] p-1 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileTab("write")}
          className={`rounded-lg py-1.5 text-xs font-semibold transition-colors ${
            mobileTab === "write"
              ? "bg-[#B6842D] text-white dark:bg-[#E5B869] dark:text-[#0B0B0D]"
              : "text-[var(--nv-ink-muted)]"
          }`}
        >
          Give Feedback
        </button>
        <button
          type="button"
          onClick={() => setMobileTab("reviews")}
          className={`rounded-lg py-1.5 text-xs font-semibold transition-colors ${
            mobileTab === "reviews"
              ? "bg-[#B6842D] text-white dark:bg-[#E5B869] dark:text-[#0B0B0D]"
              : "text-[var(--nv-ink-muted)]"
          }`}
        >
          Reviews ({items.length})
        </button>
      </div>

      {/* Main 2-Column Zero-Scroll Split */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-[minmax(0,44%)_minmax(0,1fr)]">
        {/* Left: Interactive Feedback Form */}
        <form
          onSubmit={handleSubmit}
          className={`nv-card min-h-0 flex-col justify-between p-4 sm:p-6 ${
            mobileTab === "write" ? "flex" : "hidden lg:flex"
          }`}
        >
          <div className="space-y-3.5 sm:space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h1 className="nv-serif text-2xl font-normal tracking-tight text-[var(--nv-ink)] sm:text-3xl">
                  Share Your Feedback
                </h1>
                <p className="mt-0.5 text-xs text-[var(--nv-ink-muted)]">
                  Help us refine NutriVision&apos;s AI scanner, 3D anatomy &amp; nutrition insights.
                </p>
              </div>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--nv-border)] bg-[var(--nv-gold-soft)] text-[var(--nv-gold)]">
                <MessageSquareHeart className="h-4 w-4" />
              </span>
            </div>

            {/* 1-5 Star Rating */}
            <div className="rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3.5 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--nv-ink)]">
                  Overall Rating
                </span>
                <span className="font-mono text-xs font-semibold text-[var(--nv-gold)]">
                  {rating}/5 • {RATING_LABELS[rating]}
                </span>
              </div>
              <div className="mt-2 flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => {
                  const filled = star <= rating;
                  return (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      aria-label={`Rate ${star} out of 5 stars`}
                      className="rounded-lg p-1 transition-transform hover:scale-110"
                    >
                      <Star
                        className={`h-6 w-6 ${
                          filled
                            ? "fill-[#E5B869] text-[#B6842D] dark:text-[#E5B869]"
                            : "text-[var(--nv-border-hover)]"
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Category Pills */}
            <div className="space-y-1.5">
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--nv-ink-muted)]">
                Topic
              </span>
              <div className="flex flex-wrap gap-1.5">
                {CATEGORIES.map((cat) => {
                  const active = category === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                        active
                          ? "bg-[#B6842D] text-white dark:bg-[#E5B869] dark:text-[#0B0B0D]"
                          : "border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] text-[var(--nv-ink-muted)] hover:text-[var(--nv-ink)]"
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Name & Role/City */}
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name (optional)"
                aria-label="Your name"
                className="w-full rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3 py-2 text-xs text-[var(--nv-ink)] placeholder:text-[var(--nv-ink-muted)] outline-none focus:border-[#B6842D] dark:focus:border-[#E5B869]"
              />
              <input
                type="text"
                value={roleOrCity}
                onChange={(e) => setRoleOrCity(e.target.value)}
                placeholder="City / role (optional)"
                aria-label="City or role"
                className="w-full rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3 py-2 text-xs text-[var(--nv-ink)] placeholder:text-[var(--nv-ink-muted)] outline-none focus:border-[#B6842D] dark:focus:border-[#E5B869]"
              />
            </div>

            {/* Message Box */}
            <textarea
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="What worked well, or what should we improve next?"
              aria-label="Feedback message"
              className="w-full resize-none rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] p-3 text-xs text-[var(--nv-ink)] placeholder:text-[var(--nv-ink-muted)] outline-none focus:border-[#B6842D] dark:focus:border-[#E5B869]"
            />

            {error && (
              <div className="rounded-xl border border-[var(--nv-border)] bg-[var(--nv-danger-bg)] px-3 py-2 text-[11px] font-medium text-[var(--nv-danger-ink)]">
                {error}
              </div>
            )}

            {submittedNotice && (
              <div className="flex items-center gap-2 rounded-xl border border-[#B6842D]/40 bg-[var(--nv-gold-soft)]/55 px-3 py-2 text-xs font-medium text-[var(--nv-ink)]">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--nv-gold)]" />
                <span>{submittedNotice}</span>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-3 flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-[#B6842D] px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#9E7122] disabled:opacity-60 sm:py-3 sm:text-sm dark:bg-[#E5B869] dark:text-[#0B0B0D] dark:hover:bg-[#ECC67F]"
          >
            <Send className="h-3.5 w-3.5" />
            {submitting ? "Submitting…" : "Submit Feedback"}
          </button>
        </form>

        {/* Right: Community & Exhibition Feedback Wall */}
        <section
          className={`nv-card min-h-0 flex-col overflow-hidden p-4 sm:p-6 ${
            mobileTab === "reviews" ? "flex" : "hidden lg:flex"
          }`}
        >
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--nv-border)] pb-3.5">
            <div>
              <h2 className="nv-serif text-2xl font-normal text-[var(--nv-ink)]">
                Visitor &amp; Community Notes
              </h2>
              <p className="text-xs text-[var(--nv-ink-muted)]">
                Verified impressions from exhibition visitors and nutrition testers
              </p>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3 py-1.5">
              <Star className="h-4 w-4 fill-[#E5B869] text-[#E5B869]" />
              <span className="font-mono text-sm font-bold text-[var(--nv-ink)] tabular-nums">
                {averageRating}
              </span>
              <span className="text-[11px] text-[var(--nv-ink-muted)]">
                ({items.length})
              </span>
            </div>
          </div>

          <div className="mt-3.5 flex-1 space-y-2.5 overflow-y-auto pr-1">
            {items.map((item) => (
              <article
                key={item.id}
                className="nv-card-nested space-y-1.5 p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-xs font-semibold text-[var(--nv-ink)]">
                      {item.name}
                    </span>
                    <span className="ml-2 text-[11px] text-[var(--nv-ink-muted)]">
                      {item.roleOrCity}
                    </span>
                  </div>
                  <span className="shrink-0 rounded-full border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--nv-gold)]">
                    {item.category}
                  </span>
                </div>

                <p className="text-xs leading-relaxed text-[var(--nv-ink-muted)]">
                  {item.message}
                </p>

                <div className="flex items-center gap-1 pt-0.5">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`h-3 w-3 ${
                        i < item.rating
                          ? "fill-[#E5B869] text-[#E5B869]"
                          : "text-[var(--nv-border)]"
                      }`}
                    />
                  ))}
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
