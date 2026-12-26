"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useAuth } from "@/components/auth-provider";
import { COPY_BY_LANG, type AppCopy, type AppLanguage } from "@/lib/i18n";

const LANG_KEY = "nutrivision-lang-v1";
const ONBOARD_KEY = "nutrivision-onboarded-v1";

export type OnboardingMode = "pending" | "guest" | "user";

interface LanguageContextValue {
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
  toggleLanguage: () => void;
  copy: AppCopy;
  onboardingMode: OnboardingMode;
  hydrated: boolean;
  completeAsGuest: () => void;
  completeAsUser: () => void;
  reopenOnboarding: () => void;
}

const LanguageContext = createContext<LanguageContextValue>({
  language: "en",
  setLanguage: () => {},
  toggleLanguage: () => {},
  copy: COPY_BY_LANG.en,
  onboardingMode: "pending",
  hydrated: false,
  completeAsGuest: () => {},
  completeAsUser: () => {},
  reopenOnboarding: () => {},
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const [language, setLanguageState] = useState<AppLanguage>("en");
  const [onboardingMode, setOnboardingMode] = useState<OnboardingMode>("pending");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let nextLang: AppLanguage | null = null;
    let nextOnboard: OnboardingMode | null = null;
    try {
      const savedLang = localStorage.getItem(LANG_KEY);
      if (savedLang === "hi" || savedLang === "en") {
        nextLang = savedLang;
      }
      const savedOnboard = localStorage.getItem(ONBOARD_KEY);
      if (savedOnboard === "guest" || savedOnboard === "user") {
        nextOnboard = savedOnboard;
      }
    } catch {
      // Ignore storage access errors
    }
    queueMicrotask(() => {
      if (nextLang) setLanguageState(nextLang);
      if (nextOnboard) setOnboardingMode(nextOnboard);
      setHydrated(true);
    });
  }, []);

  useEffect(() => {
    if (!authLoading && user) {
      try {
        localStorage.setItem(ONBOARD_KEY, "user");
      } catch {
        // Ignore
      }
      queueMicrotask(() => setOnboardingMode("user"));
    }
  }, [user, authLoading]);

  const setLanguage = useCallback((lang: AppLanguage) => {
    setLanguageState(lang);
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch {
      // Ignore
    }
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguage(language === "en" ? "hi" : "en");
  }, [language, setLanguage]);

  const completeAsGuest = useCallback(() => {
    try {
      localStorage.setItem(ONBOARD_KEY, "guest");
    } catch {
      // Ignore
    }
    setOnboardingMode("guest");
  }, []);

  const completeAsUser = useCallback(() => {
    try {
      localStorage.setItem(ONBOARD_KEY, "user");
    } catch {
      // Ignore
    }
    setOnboardingMode("user");
  }, []);

  const reopenOnboarding = useCallback(() => {
    try {
      localStorage.removeItem(ONBOARD_KEY);
    } catch {
      // Ignore
    }
    setOnboardingMode("pending");
  }, []);

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage,
        toggleLanguage,
        copy: COPY_BY_LANG[language],
        onboardingMode,
        hydrated,
        completeAsGuest,
        completeAsUser,
        reopenOnboarding,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
