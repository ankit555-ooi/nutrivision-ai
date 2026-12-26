"use client";

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Cloud,
  Copy,
  Database,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  LogOut,
  Mail,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { useAuth } from "@/components/auth-provider";
import { GoogleSignInButton } from "@/components/google-signin-button";
import { syncLocalWorkspaceToCloud } from "@/lib/data-store";
import { getStoredSavedFoods, getStoredScans } from "@/lib/local-store";

type AuthMode = "signin" | "signup" | "magic";

function AuthWorkspace() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackErr = searchParams.get("error");
  const { user, loading, supabaseConfigured, status, refreshStatus, signOut } =
    useAuth();

  const [mode, setMode] = useState<AuthMode>("signin");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(
    callbackErr ? "Authentication link expired or could not be verified." : null
  );
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [syncReport, setSyncReport] = useState<string | null>(null);
  const [copiedSql, setCopiedSql] = useState(false);

  const localScansCount =
    typeof window !== "undefined" ? getStoredScans().length : 0;
  const localSavedCount =
    typeof window !== "undefined" ? getStoredSavedFoods().length : 0;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError("Supabase credentials are not configured.");
      return;
    }

    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }

    setSubmitting(true);
    try {
      if (mode === "magic") {
        const { error: otpErr } = await supabase.auth.signInWithOtp({
          email: email.trim(),
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        });
        if (otpErr) {
          setError(otpErr.message);
          return;
        }
        setSuccessMsg(
          "Magic sign-in link sent! Check your inbox and click the link to open your synced workspace."
        );
        return;
      }

      if (password.length < 6) {
        setError("Password must be at least 6 characters.");
        return;
      }

      if (mode === "signup") {
        const { data, error: signUpErr } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: fullName.trim(),
            },
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        });
        if (signUpErr) {
          setError(signUpErr.message);
          return;
        }
        if (data.session) {
          await syncLocalWorkspaceToCloud().catch(() => null);
          router.push("/dashboard");
        } else {
          setSuccessMsg(
            "Account created! Check your email to confirm your address before signing in."
          );
        }
        return;
      }

      const { error: signInErr } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signInErr) {
        setError(signInErr.message);
        return;
      }

      await syncLocalWorkspaceToCloud().catch(() => null);
      router.push("/dashboard");
    } finally {
      setSubmitting(false);
    }
  };

  const handleManualSync = async () => {
    setSyncing(true);
    setSyncReport(null);
    const res = await syncLocalWorkspaceToCloud();
    setSyncing(false);
    await refreshStatus();
    if (res.schemaMissing) {
      setSyncReport(
        "Database tables are not created yet. Copy and run supabase/schema.sql in your Supabase SQL Editor first."
      );
      return;
    }
    if (res.error) {
      setSyncReport(res.error);
      return;
    }
    setSyncReport(
      `Synced ${res.syncedScans} scan(s), ${res.syncedSavedFoods} saved item(s)${res.syncedProfile ? ", and profile" : ""} to Supabase.`
    );
  };

  const handleCopySchema = async () => {
    try {
      const res = await fetch("/api/schema-sql");
      const sql = await res.text();
      await navigator.clipboard.writeText(sql);
      setCopiedSql(true);
      setTimeout(() => setCopiedSql(false), 3000);
    } catch {
      // Ignore clipboard failures
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-24">
        <Loader2 className="h-8 w-8 animate-spin text-[#4C9A52]" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div>
        <h1 className="nv-serif text-3xl font-normal tracking-tight text-[var(--nv-ink)]">
          {user ? "Your Cloud Account" : "Sign in to sync your meals"}
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-[var(--nv-ink-muted)]">
          Keep your profile, food scans, meal photos, and chat threads synced
          across devices with Supabase.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Main Auth or Account Card */}
        <section className="nv-card p-6 sm:p-8 lg:col-span-7">
          {!supabaseConfigured ? (
            <div className="space-y-3 text-sm text-[var(--nv-ink-muted)]">
              <div className="font-bold text-[var(--nv-ink)]">
                Supabase is not configured
              </div>
              <p>
                Add <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
                <code className="font-mono">NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code>{" "}
                to <code className="font-mono">.env.local</code> to enable cloud
                authentication.
              </p>
            </div>
          ) : user ? (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--nv-border)] pb-5">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--nv-mint)] px-3 py-1 text-[11px] font-bold text-[#102F25] dark:text-[#DDF5E5]">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#4C9A52]" />
                    Authenticated Session
                  </span>
                  <h2 className="mt-2 text-xl font-extrabold text-[var(--nv-ink)]">
                    {user.email}
                  </h2>
                  <p className="font-mono text-xs text-[var(--nv-ink-muted)]">
                    User ID: {user.id}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => signOut()}
                  className="inline-flex items-center gap-2 rounded-xl border border-[var(--nv-border)] px-4 py-2 text-xs font-bold text-[var(--nv-danger-ink)] hover:bg-[var(--nv-danger-bg)]"
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </button>
              </div>

              <div className="rounded-2xl border border-[var(--nv-border)] bg-[var(--nv-bg)] p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-[var(--nv-ink)]">
                      Local-to-Cloud Sync
                    </div>
                    <p className="mt-0.5 text-xs text-[var(--nv-ink-muted)]">
                      Found {localScansCount} local scan(s) and {localSavedCount}{" "}
                      saved food(s) on this browser.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleManualSync}
                    disabled={syncing}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#B6842D] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#9E7122] disabled:opacity-60 dark:bg-[#E5B869] dark:text-[#0B0B0D] dark:hover:bg-[#ECC67F]"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`}
                    />
                    {syncing ? "Syncing…" : "Sync Now"}
                  </button>
                </div>
                {syncReport && (
                  <p className="mt-3 text-xs font-semibold text-[#4C9A52] dark:text-[#8BCB88]">
                    {syncReport}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap gap-3">
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#102F25] px-4 py-2.5 text-xs font-bold text-white dark:bg-[#8BCB88] dark:text-[#102F25]"
                >
                  Open Dashboard
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/scanner"
                  className="inline-flex items-center gap-2 rounded-xl border border-[var(--nv-border)] px-4 py-2.5 text-xs font-semibold text-[var(--nv-ink)] hover:bg-[var(--nv-surface-muted)]"
                >
                  Scan New Meal
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Mode Switcher */}
              <div className="grid grid-cols-3 gap-1 rounded-2xl border border-[var(--nv-border)] bg-[var(--nv-bg)] p-1">
                {[
                  { id: "signin" as const, label: "Sign In", icon: KeyRound },
                  { id: "signup" as const, label: "Create Account", icon: UserPlus },
                  { id: "magic" as const, label: "Magic Link", icon: Mail },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const active = mode === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setMode(tab.id);
                        setError(null);
                        setSuccessMsg(null);
                      }}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-colors ${
                        active
                          ? "bg-[#102F25] text-white dark:bg-[#8BCB88] dark:text-[#102F25]"
                          : "text-[var(--nv-ink-muted)] hover:text-[var(--nv-ink)]"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl bg-[var(--nv-danger-bg)] px-4 py-3 text-xs font-medium text-[var(--nv-danger-ink)]"
                >
                  {error}
                </div>
              )}

              {successMsg && (
                <div
                  role="status"
                  className="rounded-xl bg-[var(--nv-mint)] px-4 py-3 text-xs font-semibold text-[#102F25] dark:text-[#DDF5E5]"
                >
                  {successMsg}
                </div>
              )}

              <div className="space-y-3">
                <GoogleSignInButton
                  nextPath="/dashboard"
                  onError={(msg) => setError(msg)}
                />
                <div className="flex items-center gap-3 text-[11px] font-medium uppercase tracking-wider text-[var(--nv-ink-muted)]">
                  <span className="h-px flex-1 bg-[var(--nv-border)]" />
                  <span>or email</span>
                  <span className="h-px flex-1 bg-[var(--nv-border)]" />
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {mode === "signup" && (
                  <div>
                    <label
                      htmlFor="auth-name"
                      className="block text-xs font-semibold uppercase tracking-wider text-[var(--nv-ink-muted)]"
                    >
                      Full Name
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Alex Morgan"
                      className="mt-1.5 w-full rounded-xl border border-[var(--nv-border)] bg-[var(--nv-bg)] px-3.5 py-2.5 text-sm text-[var(--nv-ink)] outline-none focus:border-[#4C9A52]"
                    />
                  </div>
                )}

                <div>
                  <label
                    htmlFor="auth-email"
                    className="block text-xs font-semibold uppercase tracking-wider text-[var(--nv-ink-muted)]"
                  >
                    Email Address
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1.5 w-full rounded-xl border border-[var(--nv-border)] bg-[var(--nv-bg)] px-3.5 py-2.5 text-sm text-[var(--nv-ink)] outline-none focus:border-[#4C9A52]"
                  />
                </div>

                {mode !== "magic" && (
                  <div>
                    <label
                      htmlFor="auth-password"
                      className="block text-xs font-semibold uppercase tracking-wider text-[var(--nv-ink-muted)]"
                    >
                      Password
                    </label>
                    <div className="relative mt-1.5">
                      <input
                        id="auth-password"
                        type={showPassword ? "text" : "password"}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Minimum 6 characters"
                        className="w-full rounded-xl border border-[var(--nv-border)] bg-[var(--nv-bg)] py-2.5 pr-10 pl-3.5 text-sm text-[var(--nv-ink)] outline-none focus:border-[#4C9A52]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        className="absolute top-1/2 right-3 -translate-y-1/2 text-[var(--nv-ink-muted)] hover:text-[var(--nv-ink)]"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#B6842D] px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#9E7122] disabled:opacity-60 dark:bg-[#E5B869] dark:text-[#0B0B0D] dark:hover:bg-[#ECC67F]"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Processing…
                    </>
                  ) : mode === "signin" ? (
                    "Sign In & Sync Workspace"
                  ) : mode === "signup" ? (
                    "Create NutriVision Account"
                  ) : (
                    "Send Magic Sign-In Link"
                  )}
                </button>
              </form>
            </div>
          )}
        </section>

        {/* Right: Live Integration Diagnostics */}
        <aside className="nv-card space-y-5 p-6 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-[var(--nv-ink)]">
              Backend &amp; Cloud Status
            </h2>
            <button
              type="button"
              onClick={() => refreshStatus()}
              aria-label="Refresh backend status"
              className="rounded-lg border border-[var(--nv-border)] p-1.5 text-[var(--nv-ink-muted)] hover:bg-[var(--nv-surface-muted)]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between rounded-xl bg-[var(--nv-bg)] p-3">
              <span className="flex items-center gap-2 font-semibold text-[var(--nv-ink)]">
                <Cloud className="h-4 w-4 text-[#4C9A52]" />
                Supabase Endpoint
              </span>
              <span className="font-mono text-[11px] text-[var(--nv-ink-muted)]">
                {status?.supabaseHost ?? "Checking…"}
              </span>
            </div>

            <div className="flex items-center justify-between rounded-xl bg-[var(--nv-bg)] p-3">
              <span className="flex items-center gap-2 font-semibold text-[var(--nv-ink)]">
                <ShieldCheck className="h-4 w-4 text-[#4C9A52]" />
                Supabase Auth API
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  status?.supabaseReachable
                    ? "bg-[var(--nv-mint)] text-[#102F25] dark:text-[#DDF5E5]"
                    : "bg-[var(--nv-warning-bg)] text-[var(--nv-warning-ink)]"
                }`}
              >
                {status?.supabaseReachable ? "Connected" : "Checking"}
              </span>
            </div>

            <div className="flex items-center justify-between rounded-xl bg-[var(--nv-bg)] p-3">
              <span className="flex items-center gap-2 font-semibold text-[var(--nv-ink)]">
                <Database className="h-4 w-4 text-[#4C9A52]" />
                Postgres Tables &amp; RLS
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  status?.supabaseSchemaReady
                    ? "bg-[var(--nv-mint)] text-[#102F25] dark:text-[#DDF5E5]"
                    : "bg-[var(--nv-warning-bg)] text-[var(--nv-warning-ink)]"
                }`}
              >
                {status?.supabaseSchemaReady ? "Ready" : "Run schema.sql"}
              </span>
            </div>

            <div className="flex items-center justify-between rounded-xl bg-[var(--nv-bg)] p-3">
              <span className="flex items-center gap-2 font-semibold text-[var(--nv-ink)]">
                <Sparkles className="h-4 w-4 text-[#4C9A52]" />
                Gemini Vision AI Key
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  status?.geminiConfigured
                    ? "bg-[var(--nv-mint)] text-[#102F25] dark:text-[#DDF5E5]"
                    : "bg-[var(--nv-warning-bg)] text-[var(--nv-warning-ink)]"
                }`}
              >
                {status?.geminiConfigured ? "Configured" : "Add GOOGLE_API_KEY"}
              </span>
            </div>
          </div>

          {status && !status.supabaseSchemaReady && (
            <div className="rounded-2xl border border-[var(--nv-border)] bg-[var(--nv-warning-bg)]/60 p-4 text-xs">
              <div className="font-bold text-[var(--nv-warning-ink)]">
                One-time Supabase SQL Setup
              </div>
              <p className="mt-1 leading-relaxed text-[var(--nv-ink-muted)]">
                Open your Supabase project SQL Editor, paste{" "}
                <code className="font-mono">supabase/schema.sql</code>, and click{" "}
                <strong>Run</strong> to create <code className="font-mono">profiles</code>,{" "}
                <code className="font-mono">food_scans</code>,{" "}
                <code className="font-mono">nutrition_analyses</code>,{" "}
                <code className="font-mono">chat_sessions</code>,{" "}
                <code className="font-mono">saved_foods</code>, and the private{" "}
                <code className="font-mono">food-images</code> bucket.
              </p>
              <button
                type="button"
                onClick={handleCopySchema}
                className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-[#102F25] px-3 py-2 text-xs font-bold text-white hover:bg-[#184235] dark:bg-[#8BCB88] dark:text-[#102F25]"
              >
                {copiedSql ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Copied schema.sql!
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy schema.sql to Clipboard
                  </>
                )}
              </button>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center py-24">
          <Loader2 className="h-8 w-8 animate-spin text-[#4C9A52]" />
        </div>
      }
    >
      <AuthWorkspace />
    </Suspense>
  );
}
