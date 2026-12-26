"use client";

import { useState, type FormEvent } from "react";
import { usePathname } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Cloud,
  Eye,
  EyeOff,
  Languages,
  Loader2,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { useLanguage } from "@/components/language-provider";
import { GoogleSignInButton } from "@/components/google-signin-button";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { syncLocalWorkspaceToCloud } from "@/lib/data-store";

type InlineAuthTab = "signin" | "signup" | "magic";

const EXEMPT_PATHS = new Set(["/privacy", "/qr", "/auth/callback"]);

export function WelcomeOnboarding() {
  const pathname = usePathname();
  const { user, loading: authLoading, supabaseConfigured } = useAuth();
  const {
    language,
    setLanguage,
    copy,
    onboardingMode,
    hydrated,
    completeAsGuest,
    completeAsUser,
  } = useLanguage();

  const [showAuthForm, setShowAuthForm] = useState(false);
  const [authTab, setAuthTab] = useState<InlineAuthTab>("signin");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (
    !hydrated ||
    authLoading ||
    user ||
    onboardingMode !== "pending" ||
    EXEMPT_PATHS.has(pathname) ||
    pathname.startsWith("/auth")
  ) {
    return null;
  }

  const w = copy.welcome;

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const supabase = getSupabaseBrowserClient();
    if (!supabase || !supabaseConfigured) {
      setError(
        language === "hi"
          ? "क्लाउड लॉगिन अभी उपलब्ध नहीं है — कृपया अतिथि के रूप में जारी रखें।"
          : "Cloud login is not configured — please continue as Guest."
      );
      return;
    }

    if (!email.trim()) {
      setError(
        language === "hi"
          ? "कृपया अपना ईमेल लिखें।"
          : "Please enter your email address."
      );
      return;
    }

    setSubmitting(true);
    try {
      if (authTab === "magic") {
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
        setNotice(
          language === "hi"
            ? "लॉगिन लिंक आपके ईमेल पर भेज दिया गया है! ईमेल में लिंक पर क्लिक करें।"
            : "Magic sign-in link sent! Check your inbox to enter."
        );
        return;
      }

      if (password.length < 6) {
        setError(
          language === "hi"
            ? "पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।"
            : "Password must be at least 6 characters."
        );
        return;
      }

      if (authTab === "signup") {
        const { data, error: signUpErr } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { full_name: fullName.trim() },
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        });
        if (signUpErr) {
          setError(signUpErr.message);
          return;
        }
        if (data.session) {
          await syncLocalWorkspaceToCloud().catch(() => null);
          completeAsUser();
        } else {
          setNotice(
            language === "hi"
              ? "खाता बन गया! लॉगिन करने से पहले ईमेल कन्फ़र्म करें या अभी अतिथि के रूप में चलें।"
              : "Account created! Confirm your email or continue as Guest for now."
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
      completeAsUser();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-heading"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#050807]/92 p-3.5 backdrop-blur-xl sm:p-6"
    >
      <div className="nv-card relative w-full max-w-lg overflow-hidden border-[#1E2E27] bg-[#0D1311] p-5 shadow-2xl sm:p-7">
        {/* Soft Ambient Glow */}
        <div className="pointer-events-none absolute -top-24 left-1/2 h-48 w-72 -translate-x-1/2 rounded-full bg-[#10B981]/15 blur-3xl" />

        <div className="relative space-y-5">
          {/* Logo & Title */}
          <div className="flex flex-col items-center text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand-logo.png"
              alt="NutriVision App Icon"
              width={64}
              height={64}
              className="h-16 w-16 rounded-2xl shadow-lg shadow-[#10B981]/20"
            />
            <span className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#10B981]/30 bg-[#10B981]/10 px-3 py-0.5 font-mono text-[10px] font-bold tracking-wider uppercase text-[#34D399]">
              <Sparkles className="h-3 w-3" />
              {w.eyebrow}
            </span>
            <h1
              id="welcome-heading"
              className="mt-2.5 text-2xl font-bold tracking-tight text-white sm:text-[28px]"
            >
              {w.title}
            </h1>
            <p className="mt-1 max-w-md text-xs leading-relaxed text-[#94A39D] sm:text-sm">
              {w.subtitle}
            </p>
          </div>

          {/* Step 1: Instant Bilingual Language Switcher */}
          <div className="space-y-2">
            <div className="flex items-center justify-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#94A39D]">
              <Languages className="h-3.5 w-3.5 text-[#34D399]" />
              <span>{w.chooseLangLabel}</span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setLanguage("en")}
                className={`flex flex-col items-start rounded-2xl border p-3 text-left transition-all ${
                  language === "en"
                    ? "border-[#10B981] bg-[#10B981]/14 text-white shadow-sm"
                    : "border-[#1F2C27] bg-[#121917] text-[#94A39D] hover:border-[#2F423B] hover:text-white"
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <span className="text-sm font-bold">{w.englishLabel}</span>
                  {language === "en" && (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#34D399]" />
                  )}
                </div>
                <span className="mt-1 text-[10.5px] leading-snug opacity-80">
                  {w.englishHint}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setLanguage("hi")}
                className={`flex flex-col items-start rounded-2xl border p-3 text-left transition-all ${
                  language === "hi"
                    ? "border-[#10B981] bg-[#10B981]/14 text-white shadow-sm"
                    : "border-[#1F2C27] bg-[#121917] text-[#94A39D] hover:border-[#2F423B] hover:text-white"
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <span className="text-sm font-bold">{w.hindiLabel}</span>
                  {language === "hi" && (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#34D399]" />
                  )}
                </div>
                <span className="mt-1 text-[10.5px] leading-snug opacity-80">
                  {w.hindiHint}
                </span>
              </button>
            </div>
          </div>

          {/* Step 2: Guest OR Google Login OR Email Auth */}
          {!showAuthForm ? (
            <div className="space-y-2.5 border-t border-[#1F2C27] pt-4">
              {error && (
                <div className="rounded-xl bg-[#2A1316] px-3 py-2 text-xs text-[#FCA5A5]">
                  {error}
                </div>
              )}

              <button
                type="button"
                onClick={completeAsGuest}
                className="flex w-full items-center justify-between rounded-2xl bg-[#10B981] px-4 py-3.5 text-left text-[#04140E] shadow-lg transition-all hover:bg-[#34D399]"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#04140E]/12">
                    <UserCheck className="h-5 w-5" />
                  </span>
                  <div>
                    <div className="text-sm font-extrabold">{w.continueGuest}</div>
                    <div className="text-[11px] font-medium opacity-80">
                      {w.continueGuestHint}
                    </div>
                  </div>
                </div>
                <ArrowRight className="h-5 w-5 shrink-0" />
              </button>

              <GoogleSignInButton nextPath="/" onError={(msg) => setError(msg)} />

              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setShowAuthForm(true);
                }}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[#24342D] bg-[#121917] px-4 py-2.5 text-xs font-bold text-[#E5EFEA] transition-colors hover:border-[#F3CA7A] hover:text-[#F3CA7A]"
              >
                <Cloud className="h-4 w-4 text-[#F3CA7A]" />
                <span>{w.signInOrJoin}</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3 border-t border-[#1F2C27] pt-4">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowAuthForm(false);
                    setError(null);
                    setNotice(null);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#94A39D] hover:text-white"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  {w.backToChoice}
                </button>

                <div className="grid grid-cols-3 gap-1 rounded-xl border border-[#1F2C27] bg-[#121917] p-0.5 text-[11px]">
                  {(
                    [
                      { id: "signin", label: w.signInTab },
                      { id: "signup", label: w.createTab },
                      { id: "magic", label: w.magicTab },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setAuthTab(t.id);
                        setError(null);
                        setNotice(null);
                      }}
                      className={`rounded-lg px-2 py-1 font-semibold transition-colors ${
                        authTab === t.id
                          ? "bg-[#10B981] text-[#04140E]"
                          : "text-[#94A39D] hover:text-white"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {error && (
                <div className="rounded-xl bg-[#2A1316] px-3 py-2 text-xs text-[#FCA5A5]">
                  {error}
                </div>
              )}
              {notice && (
                <div className="rounded-xl bg-[#0F281F] px-3 py-2 text-xs text-[#6EE7B7]">
                  {notice}
                </div>
              )}

              <form onSubmit={handleAuthSubmit} className="space-y-2.5">
                {authTab === "signup" && (
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={w.namePlaceholder}
                    className="h-10 w-full rounded-xl border border-[#22302A] bg-[#121917] px-3 text-xs text-white placeholder:text-[#6E8079] outline-none focus:border-[#10B981]"
                  />
                )}
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={w.emailPlaceholder}
                  className="h-10 w-full rounded-xl border border-[#22302A] bg-[#121917] px-3 text-xs text-white placeholder:text-[#6E8079] outline-none focus:border-[#10B981]"
                />
                {authTab !== "magic" && (
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={w.passwordPlaceholder}
                      className="h-10 w-full rounded-xl border border-[#22302A] bg-[#121917] pr-9 pl-3 text-xs text-white placeholder:text-[#6E8079] outline-none focus:border-[#10B981]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label="Toggle password visibility"
                      className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[#6E8079] hover:text-white"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                )}

                <div className="flex gap-2 pt-1">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#10B981] py-2.5 text-xs font-bold text-[#04140E] hover:bg-[#34D399] disabled:opacity-60"
                  >
                    {submitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                    {authTab === "signin"
                      ? w.submitSignIn
                      : authTab === "signup"
                        ? w.submitCreate
                        : w.submitMagic}
                  </button>
                  <button
                    type="button"
                    onClick={completeAsGuest}
                    className="rounded-xl border border-[#24342D] bg-[#121917] px-3 py-2.5 text-xs font-semibold text-[#94A39D] hover:text-white"
                  >
                    {copy.nav.guest}
                  </button>
                </div>
              </form>
            </div>
          )}

          <p className="text-center text-[11px] text-[#6E8079]">{w.trustLine}</p>
        </div>
      </div>
    </div>
  );
}
