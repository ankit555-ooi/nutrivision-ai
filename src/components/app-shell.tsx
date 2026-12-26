"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  Camera,
  ChevronDown,
  Cloud,
  CloudOff,
  Crown,
  GitCompareArrows,
  History,
  Home,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  MessageSquareHeart,
  MessageSquareText,
  Mic,
  MicOff,
  Moon,
  QrCode,
  Search,
  ShieldCheck,
  Sparkles,
  Sun,
  User,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/primitives";
import { useTheme } from "@/components/theme-provider";
import { useAuth } from "@/components/auth-provider";
import { useLanguage } from "@/components/language-provider";
import { WelcomeOnboarding } from "@/components/welcome-onboarding";
import { ProUpgradeModal } from "@/components/pro-upgrade-modal";
import { Footer } from "@/components/footer";
import {
  useWorkspace,
  WorkspaceProvider,
} from "@/components/workspace-context";
import { validateFoodImageFile } from "@/lib/image-utils";
import { useVoiceDishInput } from "@/lib/use-voice-input";

const SECONDARY_LINKS = [
  { href: "/chat", label: "Nutrition Q&A", icon: MessageSquareText },
  { href: "/qr", label: "App QR & Android APK", icon: QrCode },
  { href: "/demo", label: "Indian Demo", icon: BookOpen },
  { href: "/dashboard", label: "Daily Dashboard", icon: LayoutDashboard },
  { href: "/history", label: "Meal History", icon: History },
  { href: "/safety", label: "Freshness & Expiry", icon: ShieldCheck },
  { href: "/profile", label: "Profile & Goals", icon: User },
  { href: "/auth", label: "Cloud Sync", icon: Cloud },
];

const MOBILE_DOCK = [
  { href: "/", label: "Scan", icon: Camera },
  { href: "/overview", label: "Results", icon: Home },
  { href: "/overview?tab=anatomy", label: "3D Body", icon: Sparkles },
  { href: "/safety", label: "Expiry", icon: ShieldCheck },
  { href: "/qr", label: "Get App", icon: QrCode },
];

function ThemeSwitchPill() {
  const { theme, toggleTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    queueMicrotask(() => setMounted(true));
  }, []);

  const isDark = !mounted || theme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? "Switch to Light mode" : "Switch to Dark mode"}
      title={isDark ? "Switch to Light mode" : "Switch to Dark mode"}
      className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-2 transition-colors hover:border-[var(--nv-border-hover)]"
    >
      <span
        className={`relative inline-flex h-4 w-7 items-center rounded-full border border-[var(--nv-border)] transition-colors ${
          isDark ? "bg-[#241E14]" : "bg-[#E6E2D8]"
        }`}
      >
        <span
          className={`inline-block h-2.5 w-2.5 rounded-full transition-transform ${
            isDark
              ? "translate-x-0.5 bg-[#8E8C86]"
              : "translate-x-3.5 bg-[#B6842D]"
          }`}
        />
      </span>
      {isDark ? (
        <Sun className="h-3.5 w-3.5 text-[#E5B869]" />
      ) : (
        <Moon className="h-3.5 w-3.5 text-[#635F58]" />
      )}
    </button>
  );
}

function isActiveRoute(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function ShellFrame({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, status, signOut } = useAuth();
  const { language, toggleLanguage, copy, onboardingMode, reopenOnboarding } = useLanguage();
  const {
    homeTab,
    setHomeTab,
    searchQuery,
    setSearchQuery,
    isAnalyzing,
    triggerSearch,
    triggerFileUpload,
  } = useWorkspace();

  const [menuOpen, setMenuOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [proOpen, setProOpen] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isHome = pathname === "/";
  const isOverview = pathname === "/overview";
  const supportsInlineHandlers = isHome || isOverview;
  const isOverviewLanding = isOverview && homeTab === "overview";
  const isZeroScrollScreen =
    pathname === "/" ||
    isOverviewLanding ||
    pathname === "/feedback" ||
    pathname === "/compare" ||
    pathname === "/chat";
  const isViewportLockedScreen =
    pathname === "/" || isOverviewLanding || pathname === "/feedback";
  const isGuestSession = !user && onboardingMode === "guest";
  const displayName = user?.email
    ? user.email.split("@")[0]
    : isGuestSession
      ? copy.nav.guest
      : "Aarav S.";
  const initials = user?.email ? displayName.slice(0, 2).toUpperCase() : isGuestSession ? "G" : "AA";

  const {
    supported: voiceSupported,
    listening: voiceListening,
    toggleListening: toggleVoice,
  } = useVoiceDishInput((spoken, isFinal) => {
    setSearchQuery(spoken);
    if (isFinal && spoken.length >= 2) {
      if (supportsInlineHandlers) {
        triggerSearch(spoken);
      } else {
        router.push(`/scanner?q=${encodeURIComponent(spoken)}`);
      }
    }
  }, language === "hi" ? "hi-IN" : "en-IN");

  type PrimaryNavKey = "scan" | "overview" | "anatomy" | "compare" | "feedback" | "other";

  const activeNavKey: PrimaryNavKey = isHome
    ? "scan"
    : isOverview
      ? homeTab === "anatomy"
        ? "anatomy"
        : homeTab === "compare"
          ? "compare"
          : "overview"
      : pathname.startsWith("/compare")
        ? "compare"
        : pathname.startsWith("/feedback")
          ? "feedback"
          : "other";

  const handleCenterNav = (target: Exclude<PrimaryNavKey, "other">) => {
    setMenuOpen(false);
    if (target === "scan") {
      router.push("/");
      return;
    }
    if (target === "feedback") {
      router.push("/feedback");
      return;
    }
    if (target === "compare") {
      if (isOverview) {
        setHomeTab("compare");
      } else {
        router.push("/compare");
      }
      return;
    }
    if (target === "overview") {
      setHomeTab("overview");
      if (!isOverview) router.push("/overview");
      return;
    }
    if (target === "anatomy") {
      setHomeTab("anatomy");
      if (!isOverview) router.push("/overview?tab=anatomy");
    }
  };

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSearchError(null);
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      if (supportsInlineHandlers) {
        setSearchError("Type a dish or click the camera icon to scan a photo.");
      } else {
        router.push("/");
      }
      return;
    }
    const handledInline = supportsInlineHandlers && triggerSearch(trimmed);
    if (!handledInline) {
      router.push(`/scanner?q=${encodeURIComponent(trimmed)}`);
    }
  };

  const handleCameraChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const err = validateFoodImageFile(file);
    if (err) {
      setSearchError(err);
      return;
    }
    setSearchError(null);
    const handledInline = supportsInlineHandlers && triggerFileUpload(file);
    if (!handledInline) {
      router.push("/scanner");
    }
  };

  return (
    <div
      className={
        isViewportLockedScreen
          ? "flex min-h-[100dvh] flex-col bg-[var(--nv-bg)] text-[var(--nv-ink)] pb-24 lg:h-[100dvh] lg:overflow-hidden min-[960px]:pb-0"
          : "min-h-screen bg-[var(--nv-bg)] text-[var(--nv-ink)] pb-24 min-[960px]:pb-0"
      }
    >
      {/* Sleek Edge-to-Edge Mobile Header & Floating Pill Desktop Header */}
      <div className="no-print sticky top-0 z-30 shrink-0 border-b border-[var(--nv-border)] bg-[var(--nv-bg)]/88 backdrop-blur-xl min-[960px]:border-b-0 min-[960px]:bg-transparent min-[960px]:backdrop-blur-none min-[960px]:px-6 min-[960px]:pt-3 min-[960px]:pb-2">
        <header className="mx-auto flex max-w-[1400px] items-center justify-between gap-2 px-2.5 py-2 min-[960px]:gap-3 min-[960px]:rounded-2xl min-[960px]:border min-[960px]:border-[var(--nv-border)] min-[960px]:bg-[var(--nv-surface)]/95 min-[960px]:px-5 min-[960px]:py-2.5 min-[960px]:shadow-sm">
          {/* Left: Brand Mark + Mobile Menu Trigger */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open workspace navigation"
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] text-[var(--nv-ink)] min-[960px]:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <Link href="/" className="shrink-0">
              <BrandLogo />
            </Link>
          </div>

          {/* Center: Floating Segmented Pill Nav (Desktop) */}
          <nav
            aria-label="Primary workspace navigation"
            className="hidden items-center gap-1 rounded-full border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] p-1 min-[960px]:inline-flex"
          >
            {(
              [
                { id: "scan", label: copy.nav.scan },
                { id: "overview", label: copy.nav.results },
                { id: "anatomy", label: copy.nav.anatomy3d },
                { id: "compare", label: copy.nav.compare },
                { id: "feedback", label: copy.nav.feedback },
              ] as const
            ).map((pill) => {
              const active = activeNavKey === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => handleCenterNav(pill.id)}
                  className={`rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-all ${
                    active
                      ? "bg-[#059669] text-white shadow-sm dark:bg-[#10B981] dark:text-[#04140E]"
                      : "text-[var(--nv-ink-muted)] hover:text-[var(--nv-ink)]"
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}

            {/* Compact More Popover for Secondary Tools */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                aria-expanded={menuOpen}
                aria-label="More NutriVision pages"
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[13.5px] font-medium transition-colors ${
                  activeNavKey === "other"
                    ? "bg-[var(--nv-badge-bg)] font-semibold text-[var(--nv-ink)]"
                    : "text-[var(--nv-ink-muted)] hover:text-[var(--nv-ink)]"
                }`}
              >
                <span>{copy.nav.more}</span>
                <ChevronDown className="h-3 w-3" />
              </button>

              {menuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setMenuOpen(false)}
                  />
                  <div className="nv-card absolute right-0 z-40 mt-2 w-56 p-2">
                    {SECONDARY_LINKS.map((item) => {
                      const Icon = item.icon;
                      const current = isActiveRoute(pathname, item.href);
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setMenuOpen(false)}
                          className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs transition-colors ${
                            current
                              ? "bg-[var(--nv-gold-soft)] font-semibold text-[var(--nv-gold)]"
                              : "font-medium text-[var(--nv-ink-muted)] hover:bg-[var(--nv-surface-nested)] hover:text-[var(--nv-ink)]"
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5 shrink-0" />
                          <span>{item.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </nav>

          {/* Right: Inline Meal Search + Camera + Language + Theme + Profile Avatar */}
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
            <form
              onSubmit={handleSearchSubmit}
              className="relative hidden items-center sm:flex"
            >
              <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-[var(--nv-ink-muted)]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={voiceListening ? copy.nav.listening : copy.nav.searchPlaceholder}
                aria-label="Search meals or ingredients"
                className={`h-9 w-48 rounded-full border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] pl-9 text-[13px] text-[var(--nv-ink)] placeholder:text-[var(--nv-ink-muted)] outline-none focus:border-[#B6842D] lg:w-64 dark:focus:border-[#E5B869] ${
                  voiceSupported ? "pr-16" : "pr-9"
                }`}
              />
              {voiceSupported && (
                <button
                  type="button"
                  onClick={toggleVoice}
                  title={voiceListening ? "Stop voice input" : "Speak dish name"}
                  aria-label={voiceListening ? "Stop voice input" : "Speak dish name"}
                  className={`absolute right-8 rounded-full p-1 transition-colors ${
                    voiceListening
                      ? "text-[#E07A5F] animate-pulse"
                      : "text-[var(--nv-ink-muted)] hover:text-[#B6842D] dark:hover:text-[#E5B869]"
                  }`}
                >
                  {voiceListening ? (
                    <MicOff className="h-3.5 w-3.5" />
                  ) : (
                    <Mic className="h-3.5 w-3.5" />
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isAnalyzing}
                title="Analyze meal photo"
                aria-label="Analyze meal photo"
                className="absolute right-2 rounded-full p-1 text-[var(--nv-ink-muted)] hover:text-[#B6842D] dark:hover:text-[#E5B869]"
              >
                {isAnalyzing ? (
                  <Loader2 className="h-4 w-4 animate-spin text-[#B6842D] dark:text-[#E5B869]" />
                ) : (
                  <Camera className="h-4 w-4" />
                )}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/heic"
                capture="environment"
                onChange={handleCameraChange}
                className="hidden"
              />
            </form>

            <button
              type="button"
              onClick={toggleLanguage}
              title={language === "en" ? "Switch to हिंदी (Hindi)" : "Switch to English"}
              aria-label="Toggle English or Hindi language"
              className="inline-flex h-8 shrink-0 items-center gap-0.5 rounded-full border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-2 text-[10.5px] font-bold text-[var(--nv-ink)] transition-colors hover:border-[#059669] sm:gap-1 sm:px-2.5 sm:text-[11px] dark:hover:border-[#34D399]"
            >
              <span className={language === "en" ? "text-[#059669] dark:text-[#34D399]" : "text-[var(--nv-ink-muted)]"}>
                EN
              </span>
              <span className="text-[var(--nv-border-hover)]">/</span>
              <span className={language === "hi" ? "text-[#059669] dark:text-[#34D399]" : "text-[var(--nv-ink-muted)]"}>
                हिं
              </span>
            </button>

            <button
              type="button"
              onClick={() => setProOpen(true)}
              title="NutriVision Pro Plans"
              className="hidden h-8 shrink-0 items-center gap-1 rounded-full border border-[#D97706]/35 bg-[#F59E0B]/10 px-2.5 text-[11px] font-bold text-[#B45309] transition-colors hover:border-[#F59E0B] sm:inline-flex dark:text-[#F3CA7A]"
            >
              <Crown className="h-3 w-3" />
              <span>{copy.nav.proLabel}</span>
            </button>

            <Link
              href="/qr"
              title="App QR Code & Download"
              aria-label="App QR Code and Download"
              className={`hidden h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors sm:flex ${
                pathname === "/qr"
                  ? "border-[#B6842D] bg-[var(--nv-gold-soft)] text-[var(--nv-gold)] dark:border-[#E5B869]"
                  : "border-[var(--nv-border)] bg-[var(--nv-surface-nested)] text-[var(--nv-ink-muted)] hover:border-[var(--nv-border-hover)] hover:text-[var(--nv-gold)]"
              }`}
            >
              <QrCode className="h-3.5 w-3.5" />
            </Link>

            <ThemeSwitchPill />

            <Link
              href="/auth"
              title={user ? `${displayName} • ${copy.nav.cloudSynced}` : copy.nav.localProfile}
              aria-label="Account and profile"
              className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--nv-border)] bg-[var(--nv-badge-bg)] font-mono text-[11px] font-bold text-[var(--nv-ink)] hover:border-[#059669] dark:hover:border-[#34D399]"
            >
              {initials}
              <span
                className={`absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full border-2 border-[var(--nv-surface)] ${
                  user
                    ? status?.supabaseSchemaReady === false
                      ? "bg-[#E07A5F]"
                      : "bg-[#E5B869]"
                    : "bg-[var(--nv-ink-muted)]"
                }`}
              />
            </Link>
          </div>
        </header>

        {searchError && (
          <div className="mx-auto mt-2 flex max-w-[1380px] items-center justify-between rounded-xl border border-[var(--nv-border)] bg-[var(--nv-danger-bg)] px-3.5 py-2 text-xs text-[var(--nv-danger-ink)]">
            <span>{searchError}</span>
            <button
              type="button"
              onClick={() => setSearchError(null)}
              className="ml-3 font-semibold underline"
            >
              Dismiss
            </button>
          </div>
        )}
      </div>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="no-print fixed inset-0 z-50 flex min-[960px]:hidden">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-72 flex-col justify-between overflow-y-auto border-r border-[var(--nv-border)] bg-[var(--nv-surface)] p-4">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <BrandLogo />
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close navigation menu"
                  className="rounded-lg p-1.5 text-[var(--nv-ink-muted)] hover:bg-[var(--nv-surface-nested)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Mobile Inline Search */}
              <form
                onSubmit={(e) => {
                  handleSearchSubmit(e);
                  setDrawerOpen(false);
                }}
                className="relative flex items-center"
              >
                <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[var(--nv-ink-muted)]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search or snap meal..."
                  className="h-9 w-full rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] pr-9 pl-8 text-xs text-[var(--nv-ink)] outline-none"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  aria-label="Scan meal photo"
                  className="absolute right-2 p-1 text-[var(--nv-ink-muted)]"
                >
                  <Camera className="h-4 w-4" />
                </button>
              </form>

              <nav className="space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    handleCenterNav("scan");
                    setDrawerOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-[var(--nv-ink)] hover:bg-[var(--nv-surface-nested)]"
                >
                  <Camera className="h-4 w-4 text-[var(--nv-gold)]" />
                  <span>Food Scanner (Home)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleCenterNav("overview");
                    setDrawerOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-[var(--nv-ink)] hover:bg-[var(--nv-surface-nested)]"
                >
                  <Home className="h-4 w-4 text-[var(--nv-gold)]" />
                  <span>Meal Overview</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleCenterNav("anatomy");
                    setDrawerOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-[var(--nv-ink)] hover:bg-[var(--nv-surface-nested)]"
                >
                  <Sparkles className="h-4 w-4 text-[var(--nv-gold)]" />
                  <span>Body Journey</span>
                </button>
                <Link
                  href="/compare"
                  onClick={() => setDrawerOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-[var(--nv-ink)] hover:bg-[var(--nv-surface-nested)]"
                >
                  <GitCompareArrows className="h-4 w-4 text-[var(--nv-gold)]" />
                  <span>Compare Meals</span>
                </Link>
                <Link
                  href="/feedback"
                  onClick={() => setDrawerOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-[var(--nv-ink)] hover:bg-[var(--nv-surface-nested)]"
                >
                  <MessageSquareHeart className="h-4 w-4 text-[var(--nv-gold)]" />
                  <span>Feedback</span>
                </Link>

                <div className="my-2 border-t border-[var(--nv-border)] pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      setProOpen(true);
                    }}
                    className="mb-1 flex w-full items-center gap-2.5 rounded-xl bg-[#F59E0B]/10 px-3 py-2 text-xs font-bold text-[#B45309] dark:text-[#F3CA7A]"
                  >
                    <Crown className="h-3.5 w-3.5 shrink-0" />
                    <span>NutriVision {copy.nav.proLabel} (₹149/mo)</span>
                  </button>
                  {!user && (
                    <button
                      type="button"
                      onClick={() => {
                        setDrawerOpen(false);
                        reopenOnboarding();
                      }}
                      className="mb-1 flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-[#059669] hover:bg-[var(--nv-surface-nested)] dark:text-[#34D399]"
                    >
                      <User className="h-3.5 w-3.5 shrink-0" />
                      <span>{copy.nav.switchAccount}</span>
                    </button>
                  )}
                  {SECONDARY_LINKS.map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setDrawerOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[var(--nv-ink-muted)] hover:bg-[var(--nv-surface-nested)] hover:text-[var(--nv-ink)]"
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0" />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              </nav>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3 py-2.5">
              <Link
                href="/auth"
                onClick={() => setDrawerOpen(false)}
                className="flex min-w-0 items-center gap-2"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[var(--nv-border)] bg-[var(--nv-badge-bg)] font-mono text-[10px] font-bold">
                  {initials}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-xs font-semibold">
                    {displayName}
                  </span>
                  <span className="flex items-center gap-1 text-[10px] text-[var(--nv-ink-muted)]">
                    {user ? (
                      <>
                        <Cloud className="h-2.5 w-2.5 text-[var(--nv-gold)]" />
                        {copy.nav.cloudSynced}
                      </>
                    ) : (
                      <>
                        <CloudOff className="h-2.5 w-2.5" />
                        {copy.nav.localProfile}
                      </>
                    )}
                  </span>
                </span>
              </Link>
              {user && (
                <button
                  type="button"
                  onClick={() => signOut()}
                  aria-label="Sign out"
                  className="rounded-lg p-1 text-[var(--nv-danger-ink)]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Workspace Content */}
      <main
        className={
          isViewportLockedScreen ? "min-h-0 flex-1 lg:overflow-hidden" : "flex-1"
        }
      >
        {children}
      </main>
      {!isZeroScrollScreen && <Footer />}

      {/* Floating Glass Mobile Bottom Dock */}
      <nav
        aria-label="Mobile quick navigation"
        className="no-print fixed right-3 bottom-3 left-3 z-40 grid grid-cols-5 rounded-2xl border border-[var(--nv-border)] bg-[var(--nv-surface)]/92 p-1.5 shadow-[0_14px_38px_rgba(0,0,0,0.28)] backdrop-blur-xl min-[960px]:hidden dark:shadow-[0_18px_44px_rgba(0,0,0,0.72)]"
      >
        {MOBILE_DOCK.map((item) => {
          const Icon = item.icon;
          const localizedLabel =
            item.href === "/"
              ? copy.nav.dockScan
              : item.href === "/overview"
                ? copy.nav.dockResults
                : item.href === "/overview?tab=anatomy"
                  ? copy.nav.dockBody
                  : item.href === "/safety"
                    ? copy.nav.dockExpiry
                    : copy.nav.dockGetApp;
          const active =
            item.href === "/overview?tab=anatomy"
              ? isOverview && homeTab === "anatomy"
              : item.href === "/overview"
                ? isOverview && homeTab !== "anatomy"
                : isActiveRoute(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => {
                if (item.href === "/overview?tab=anatomy") {
                  setHomeTab("anatomy");
                } else if (item.href === "/overview") {
                  setHomeTab("overview");
                }
              }}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10.5px] font-semibold transition-all ${
                active
                  ? "bg-[#059669]/12 text-[#059669] dark:bg-[#10B981]/16 dark:text-[#34D399]"
                  : "text-[var(--nv-ink-muted)] hover:text-[var(--nv-ink)]"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{localizedLabel}</span>
            </Link>
          );
        })}
      </nav>

      <WelcomeOnboarding />
      <ProUpgradeModal open={proOpen} onClose={() => setProOpen(false)} />
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <WorkspaceProvider>
      <ShellFrame>{children}</ShellFrame>
    </WorkspaceProvider>
  );
}
