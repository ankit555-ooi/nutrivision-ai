"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { useLanguage } from "@/components/language-provider";

export function GoogleSignInButton({
  nextPath = "/dashboard",
  onError,
}: {
  nextPath?: string;
  onError?: (msg: string) => void;
}) {
  const { language, copy } = useLanguage();
  const [loading, setLoading] = useState(false);

  const handleGoogleSignIn = async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      onError?.(
        language === "hi"
          ? "क्लाउड लॉगिन कॉन्फ़िगर नहीं है — कृपया अतिथि मोड चुनें।"
          : "Cloud login is not configured — please continue as Guest."
      );
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
          queryParams: {
            prompt: "select_account",
          },
        },
      });
      if (error) {
        const lower = error.message.toLowerCase();
        if (lower.includes("not enabled") || lower.includes("unsupported provider")) {
          onError?.(
            language === "hi"
              ? "Supabase में Google लॉगिन अभी चालू नहीं है — कृपया ईमेल लॉगिन या अतिथि मोड उपयोग करें।"
              : "Google login is not enabled in Supabase Authentication → Providers → Google yet. Use Email or Guest mode for now."
          );
        } else {
          onError?.(error.message);
        }
        setLoading(false);
      }
    } catch {
      onError?.(
        language === "hi"
          ? "Google लॉगिन शुरू नहीं हो सका। कृपया पुनः प्रयास करें।"
          : "Could not start Google login. Please try again."
      );
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={() => void handleGoogleSignIn()}
      disabled={loading}
      className="flex w-full items-center justify-center gap-2.5 rounded-2xl border border-[#DDE4DF] bg-white px-4 py-3 text-xs font-bold text-[#171614] shadow-sm transition-colors hover:bg-[#F5F7F6] disabled:opacity-60 sm:text-[13px]"
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin text-[#059669]" />
      ) : (
        <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
          />
          <path
            fill="#FBBC05"
            d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
          />
          <path
            fill="#EA4335"
            d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
          />
        </svg>
      )}
      <span>{copy.welcome.googleBtn}</span>
    </button>
  );
}
