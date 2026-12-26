"use client";

import {
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Bot,
  Loader2,
  MessageSquarePlus,
  Send,
  User,
} from "lucide-react";
import {
  loadChatSessions,
  loadFoodScans,
  loadUserProfile,
  persistChatTurn,
  type CloudAwareScan,
  type StoredChatSession,
} from "@/lib/data-store";
import { useAuth } from "@/components/auth-provider";
import { DEMO_FOOD_ANALYSIS } from "@/lib/demo-data";
import type { FoodAnalysisResult } from "@/types/nutrition";

interface ChatMsg {
  id: string;
  role: "user" | "assistant";
  content: string;
}

const SUGGESTED_PROMPTS = [
  "Explain the nutritional balance of this meal in simple terms.",
  "Is this portion size aligned with my current fitness goal?",
  "What healthier alternatives or side pairings would improve this meal?",
  "How long is it safe to store leftovers, and what should I watch for?",
];

function ChatWorkspace() {
  const { user, loading: authLoading } = useAuth();
  const searchParams = useSearchParams();
  const initialScanId = searchParams.get("scanId");
  const isDemoQuery = searchParams.get("demo") === "1";

  const [scans, setScans] = useState<CloudAwareScan[]>([]);
  const [sessions, setSessions] = useState<StoredChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [selectedScanId, setSelectedScanId] = useState<string>(
    initialScanId ?? (isDemoQuery ? "demo" : "")
  );
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [loadingInit, setLoadingInit] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const msgCounterRef = useRef(0);

  useEffect(() => {
    if (authLoading) return;
    const load = async () => {
      const [scansRes, sessList] = await Promise.all([
        loadFoodScans(),
        loadChatSessions(),
      ]);
      setScans(scansRes.scans);
      setSessions(sessList);
      setLoadingInit(false);
    };
    load();
  }, [authLoading, user?.id]);

  const selectedAnalysis: FoodAnalysisResult | null = useMemo(() => {
    if (!selectedScanId) return null;
    if (selectedScanId === "demo") return DEMO_FOOD_ANALYSIS;
    return scans.find((s) => s.id === selectedScanId)?.analysis ?? null;
  }, [selectedScanId, scans]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || sending) return;

    setError(null);
    msgCounterRef.current += 1;
    const optimisticUserMsg: ChatMsg = {
      id: `u-${msgCounterRef.current}`,
      role: "user",
      content: trimmed,
    };

    const nextHistory = messages.map((m) => ({
      role: m.role,
      content: m.content,
    }));

    setMessages((prev) => [...prev, optimisticUserMsg]);
    setInput("");
    setSending(true);

    try {
      const profRes = await loadUserProfile();
      const res = await fetch("/api/food-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          history: nextHistory,
          profile: profRes.profile,
          analysisContext: selectedAnalysis,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Unable to get response.");
        return;
      }

      msgCounterRef.current += 1;
      const assistantMsg: ChatMsg = {
        id: `a-${msgCounterRef.current}`,
        role: "assistant",
        content: json.reply,
      };
      setMessages((prev) => [...prev, assistantMsg]);

      const now = new Date().toISOString();
      const newSessionId = await persistChatTurn({
        sessionId: activeSessionId,
        scanId: selectedScanId && selectedScanId !== "demo" ? selectedScanId : null,
        title: selectedAnalysis?.primaryFood
          ? `${selectedAnalysis.primaryFood} — Q&A`
          : trimmed.slice(0, 60),
        userMessage: { ...optimisticUserMsg, created_at: now },
        assistantMessage: { ...assistantMsg, created_at: now },
      });
      setActiveSessionId(newSessionId);
      const refreshed = await loadChatSessions();
      setSessions(refreshed);
    } catch {
      setError("Network error contacting AI Food Expert.");
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const startNewChat = () => {
    setActiveSessionId(null);
    setMessages([]);
    setError(null);
  };

  const openSavedSession = (sess: StoredChatSession) => {
    setActiveSessionId(sess.id);
    if (sess.scan_id) setSelectedScanId(sess.scan_id);
    setMessages(
      sess.messages.map((m) => ({
        id: m.id,
        role: m.role,
        content: m.content,
      }))
    );
    setError(null);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="nv-serif text-3xl font-normal tracking-tight text-[var(--nv-ink)]">
            Ask about your meals &amp; nutrition
          </h1>
          <p className="mt-1 text-sm text-[var(--nv-ink-muted)]">
            Discuss portion sizing, ingredient pairings, healthier swaps, or food
            storage based on your selected meal.
          </p>
        </div>

        <button
          type="button"
          onClick={startNewChat}
          className="inline-flex items-center gap-2 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface)] px-4 py-2 text-xs font-semibold text-[var(--nv-ink)] hover:bg-[var(--nv-surface-muted)]"
        >
          <MessageSquarePlus className="h-4 w-4" />
          New Conversation
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Sidebar Context Selector */}
        <aside className="nv-card space-y-4 p-5 lg:col-span-4">
          <div>
            <label
              htmlFor="chat-scan-context"
              className="block text-xs font-bold uppercase tracking-wider text-[var(--nv-ink-muted)]"
            >
              Active Meal Context
            </label>
            {loadingInit ? (
              <div className="mt-2 flex items-center gap-2 text-xs text-[var(--nv-ink-muted)]">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Loading scans…
              </div>
            ) : (
              <select
                id="chat-scan-context"
                value={selectedScanId}
                onChange={(e) => {
                  setSelectedScanId(e.target.value);
                }}
                className="mt-2 w-full rounded-xl border border-[var(--nv-border)] bg-[var(--nv-bg)] px-3 py-2.5 text-xs font-medium text-[var(--nv-ink)] outline-none focus:border-[#4C9A52]"
              >
                <option value="">General Nutrition (No specific meal)</option>
                <option value="demo">
                  [Demo Sample] {DEMO_FOOD_ANALYSIS.primaryFood}
                </option>
                {scans.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.primary_food} (
                    {new Date(s.created_at).toLocaleDateString()})
                  </option>
                ))}
              </select>
            )}
          </div>

          {selectedAnalysis ? (
            <div className="rounded-2xl border border-[var(--nv-border)] bg-[var(--nv-bg)] p-4 text-xs">
              <div className="font-bold text-[var(--nv-ink)]">
                {selectedAnalysis.primaryFood}
              </div>
              <div className="mt-1 text-[var(--nv-ink-muted)]">
                {selectedAnalysis.estimatedServingSize.description}
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 font-mono text-[11px]">
                <div className="rounded-lg bg-[var(--nv-surface)] p-2">
                  Calories: ~{selectedAnalysis.macros.calories.value} kcal
                </div>
                <div className="rounded-lg bg-[var(--nv-surface)] p-2">
                  Protein: ~{selectedAnalysis.macros.proteinGrams.value} g
                </div>
                <div className="rounded-lg bg-[var(--nv-surface)] p-2">
                  Carbs: ~{selectedAnalysis.macros.carbohydratesGrams.value} g
                </div>
                <div className="rounded-lg bg-[var(--nv-surface)] p-2">
                  Fat: ~{selectedAnalysis.macros.fatGrams.value} g
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-[var(--nv-border)] p-4 text-xs text-[var(--nv-ink-muted)]">
              {scans.length === 0 ? (
                <>
                  No scanned meals yet.{" "}
                  <Link
                    href="/scanner"
                    className="font-bold text-[#4C9A52] hover:underline"
                  >
                    Scan a meal
                  </Link>{" "}
                  or pick the Demo Sample above to ask meal-specific questions.
                </>
              ) : (
                "Select a scanned food above to discuss its specific nutrients, portion sizes, or pairings."
              )}
            </div>
          )}

          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[var(--nv-ink-muted)]">
              Quick Prompts
            </div>
            <div className="mt-2 space-y-2">
              {SUGGESTED_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendMessage(q)}
                  disabled={sending}
                  className="w-full rounded-xl border border-[var(--nv-border)] bg-[var(--nv-bg)] px-3 py-2 text-left text-xs text-[var(--nv-ink)] transition-colors hover:border-[#8BCB88] hover:bg-[var(--nv-mint)]/40 disabled:opacity-50"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {sessions.length > 0 && (
            <div className="border-t border-[var(--nv-border)] pt-4">
              <div className="text-xs font-bold uppercase tracking-wider text-[var(--nv-ink-muted)]">
                Recent Threads
              </div>
              <div className="mt-2 max-h-40 space-y-1.5 overflow-y-auto">
                {sessions.slice(0, 6).map((sess) => (
                  <button
                    key={sess.id}
                    type="button"
                    onClick={() => openSavedSession(sess)}
                    className={`w-full truncate rounded-lg border px-2.5 py-1.5 text-left text-xs transition-colors ${
                      activeSessionId === sess.id
                        ? "border-[#4C9A52] bg-[var(--nv-mint)]/60 font-bold text-[var(--nv-ink)]"
                        : "border-[var(--nv-border)] bg-[var(--nv-bg)] text-[var(--nv-ink-muted)] hover:text-[var(--nv-ink)]"
                    }`}
                  >
                    {sess.title}
                  </button>
                ))}
              </div>
            </div>
          )}
        </aside>

        {/* Chat Thread */}
        <section className="nv-card flex h-[600px] flex-col overflow-hidden lg:col-span-8">
          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--nv-gold-soft)] text-[var(--nv-gold)]">
                  <Bot className="h-6 w-6" />
                </div>
                <h2 className="mt-4 text-base font-bold text-[var(--nv-ink)]">
                  Ready to help with nutrition & food safety
                </h2>
                <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[var(--nv-ink-muted)]">
                  Ask about portion sizing, protein pairing, post-workout recovery,
                  healthier swaps, or safe storage.
                </p>
              </div>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex gap-3 ${
                    m.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  {m.role === "assistant" && (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#B6842D] text-white dark:bg-[#E5B869] dark:text-[#0B0B0D]">
                      <Bot className="h-4 w-4" />
                    </div>
                  )}
                  <div
                    className={`max-w-[82%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      m.role === "user"
                        ? "bg-[#B6842D] text-white dark:bg-[#E5B869] dark:text-[#0B0B0D]"
                        : "border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] text-[var(--nv-ink)]"
                    }`}
                  >
                    {m.content}
                  </div>
                  {m.role === "user" && (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--nv-gold-soft)] text-[var(--nv-gold)]">
                      <User className="h-4 w-4" />
                    </div>
                  )}
                </div>
              ))
            )}

            {sending && (
              <div className="flex items-center gap-2 text-xs text-[var(--nv-ink-muted)]">
                <Loader2 className="h-4 w-4 animate-spin text-[#4C9A52]" />
                Thinking through nutrition evidence…
              </div>
            )}
          </div>

          {error && (
            <div className="border-t border-[var(--nv-border)] bg-[var(--nv-danger-bg)] px-4 py-2 text-xs text-[var(--nv-danger-ink)]">
              {error}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-[var(--nv-border)] bg-[var(--nv-surface)] p-4"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about portions, food pairings, alternatives, or storage…"
              className="flex-1 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-bg)] px-4 py-2.5 text-sm text-[var(--nv-ink)] outline-none focus:border-[#4C9A52]"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="Send message"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#B6842D] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#9E7122] disabled:opacity-50 dark:bg-[#E5B869] dark:text-[#0B0B0D] dark:hover:bg-[#ECC67F]"
            >
              <Send className="h-4 w-4" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}

export default function ChatPage() {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center py-24">
          <Loader2 className="h-7 w-7 animate-spin text-[#4C9A52]" />
        </div>
      }
    >
      <ChatWorkspace />
    </Suspense>
  );
}
