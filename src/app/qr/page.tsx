"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import {
  Check,
  Copy,
  Download,
  FileCode2,
  ImageDown,
  Printer,
  QrCode,
  Share2,
  Smartphone,
  Sparkles,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/primitives";
import { usePwaInstall } from "@/components/pwa-provider";

const PROD_ORIGIN = "https://nutrilens-ai-sepia.vercel.app";

const TARGET_PRESETS = [
  { id: "home", label: "Home Food Scanner", path: "/" },
  { id: "apk", label: "Download Android APK", path: "/downloads/nutrivision.apk" },
  { id: "overview", label: "Meal Overview", path: "/overview" },
  { id: "anatomy", label: "3D Body & Anatomy", path: "/overview?tab=anatomy" },
  { id: "feedback", label: "Visitor Feedback", path: "/feedback" },
] as const;

export default function AppQrPage() {
  const { canInstall, isInstalled, promptInstall } = usePwaInstall();
  const [selectedPreset, setSelectedPreset] =
    useState<(typeof TARGET_PRESETS)[number]["id"]>("home");
  const [useCurrentOrigin, setUseCurrentOrigin] = useState(false);
  const [currentOrigin, setCurrentOrigin] = useState(PROD_ORIGIN);

  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [qrSvg, setQrSvg] = useState<string>("");
  const [copied, setCopied] = useState(false);
  const [installNote, setInstallNote] = useState<string | null>(null);
  const [downloadingPoster, setDownloadingPoster] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined" && window.location.origin) {
      queueMicrotask(() => setCurrentOrigin(window.location.origin));
    }
  }, []);

  const targetUrl = useMemo(() => {
    const preset =
      TARGET_PRESETS.find((p) => p.id === selectedPreset) ?? TARGET_PRESETS[0];
    const base = useCurrentOrigin ? currentOrigin : PROD_ORIGIN;
    return preset.path === "/" ? base : `${base}${preset.path}`;
  }, [selectedPreset, useCurrentOrigin, currentOrigin]);

  const activePresetLabel =
    TARGET_PRESETS.find((p) => p.id === selectedPreset)?.label ?? "Main App";

  useEffect(() => {
    let active = true;
    const renderCodes = async () => {
      try {
        const [pngUrl, svgMarkup] = await Promise.all([
          QRCode.toDataURL(targetUrl, {
            width: 1024,
            margin: 3,
            errorCorrectionLevel: "H",
            color: {
              dark: "#171614",
              light: "#FAF8F4",
            },
          }),
          QRCode.toString(targetUrl, {
            type: "svg",
            margin: 3,
            errorCorrectionLevel: "H",
            color: {
              dark: "#171614",
              light: "#FAF8F4",
            },
          }),
        ]);
        if (!active) return;
        setQrDataUrl(pngUrl);
        setQrSvg(svgMarkup);
      } catch {
        // Fallback handled via empty state
      }
    };
    void renderCodes();
    return () => {
      active = false;
    };
  }, [targetUrl]);

  const triggerDownload = (href: string, filename: string) => {
    const link = document.createElement("a");
    link.href = href;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleDownloadRawPng = () => {
    if (!qrDataUrl) return;
    triggerDownload(qrDataUrl, `nutrivision-${selectedPreset}-qr.png`);
  };

  const handleDownloadSvg = () => {
    if (!qrSvg) return;
    const blob = new Blob([qrSvg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    triggerDownload(url, `nutrivision-${selectedPreset}-qr.svg`);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  const handleDownloadPosterCard = useCallback(async () => {
    if (!qrDataUrl) return;
    setDownloadingPoster(true);
    try {
      const width = 1080;
      const height = 1350;
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      // Obsidian backdrop
      ctx.fillStyle = "#0B0B0D";
      ctx.fillRect(0, 0, width, height);

      // Subtle outer card frame
      ctx.fillStyle = "#151518";
      ctx.strokeStyle = "#2E2B24";
      ctx.lineWidth = 3;
      const pad = 64;
      const cardW = width - pad * 2;
      const cardH = height - pad * 2;
      ctx.beginPath();
      ctx.roundRect(pad, pad, cardW, cardH, 44);
      ctx.fill();
      ctx.stroke();

      // Top gold accent rule
      ctx.fillStyle = "#E5B869";
      ctx.beginPath();
      ctx.roundRect(width / 2 - 72, 118, 144, 5, 3);
      ctx.fill();

      // Eyebrow & Brand title
      ctx.fillStyle = "#E5B869";
      ctx.font = "600 24px Inter, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("SCAN TO OPEN & INSTALL", width / 2, 178);

      ctx.fillStyle = "#F6F4EE";
      ctx.font = "400 74px Georgia, serif";
      ctx.fillText("NutriVision", width / 2, 266);

      ctx.fillStyle = "#8E8C86";
      ctx.font = "500 26px Inter, system-ui, sans-serif";
      ctx.fillText(
        "AI Food Intelligence • 3D Anatomy • Micronutrient Biometrics",
        width / 2,
        318
      );

      // Crisp ivory QR plate
      const qrBoxSize = 620;
      const qrBoxX = (width - qrBoxSize) / 2;
      const qrBoxY = 382;
      ctx.fillStyle = "#FAF8F4";
      ctx.strokeStyle = "#E5B869";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 36);
      ctx.fill();
      ctx.stroke();

      // Draw scannable QR code
      await new Promise<void>((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
          const inset = 32;
          ctx.drawImage(
            img,
            qrBoxX + inset,
            qrBoxY + inset,
            qrBoxSize - inset * 2,
            qrBoxSize - inset * 2
          );
          resolve();
        };
        img.onerror = () => reject(new Error("QR draw failed"));
        img.src = qrDataUrl;
      });

      // Destination label & URL
      ctx.fillStyle = "#E5B869";
      ctx.font = "600 28px Inter, system-ui, sans-serif";
      ctx.fillText(`Destination: ${activePresetLabel}`, width / 2, 1082);

      ctx.fillStyle = "#F6F4EE";
      ctx.font = "500 25px monospace";
      ctx.fillText(targetUrl, width / 2, 1134);

      ctx.fillStyle = "#8E8C86";
      ctx.font = "400 22px Inter, system-ui, sans-serif";
      ctx.fillText(
        "Point your phone camera here • Works on Android & iOS",
        width / 2,
        1202
      );

      const posterUrl = canvas.toDataURL("image/png");
      triggerDownload(posterUrl, `nutrivision-${selectedPreset}-poster.png`);
    } finally {
      setDownloadingPoster(false);
    }
  }, [qrDataUrl, activePresetLabel, targetUrl, selectedPreset]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(targetUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: "NutriVision — Food Intelligence",
          text: "Scan meals, explore 3D anatomy & track micronutrients with NutriVision.",
          url: targetUrl,
        });
      } catch {
        // User canceled share sheet
      }
    } else {
      await handleCopyLink();
    }
  };

  const handleInstallApp = async () => {
    setInstallNote(null);
    const result = await promptInstall();
    if (result === "accepted") {
      setInstallNote("NutriVision is being installed on your device.");
    } else if (result === "unavailable") {
      setInstallNote(
        "Use your browser menu: on Android Chrome tap 'Install app', or on iPhone Safari tap Share -> 'Add to Home Screen'."
      );
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="no-print flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3 py-1 text-[11px] font-semibold text-[var(--nv-gold)]">
            <QrCode className="h-3.5 w-3.5" />
            App Barcode &amp; Quick Install
          </span>
          <h1 className="nv-serif mt-2.5 text-3xl font-normal tracking-tight text-[var(--nv-ink)] sm:text-4xl">
            Scan to Open &amp; Download NutriVision
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[var(--nv-ink-muted)]">
            Visitors can point any phone camera at this QR barcode to launch NutriVision
            instantly, or you can download the poster / PNG / SVG to share or print.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--nv-ink)] transition-colors hover:border-[var(--nv-border-hover)]"
          >
            <Printer className="h-3.5 w-3.5 text-[var(--nv-gold)]" />
            Print Standee
          </button>
          <button
            type="button"
            onClick={handleNativeShare}
            className="inline-flex items-center gap-2 rounded-xl bg-[#B6842D] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#9E7122] dark:bg-[#E5B869] dark:text-[#0B0B0D] dark:hover:bg-[#ECC67F]"
          >
            <Share2 className="h-3.5 w-3.5" />
            Share Link
          </button>
        </div>
      </div>

      {/* Main 2-Column Exhibition QR + Download Hub */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Printable Branded QR Barcode Card */}
        <section className="nv-card flex min-w-0 flex-col items-center justify-between p-5 text-center sm:p-8 lg:col-span-5">
          <div className="space-y-2">
            <div className="flex justify-center">
              <BrandLogo showSub />
            </div>
            <p className="pt-1 text-xs font-medium text-[var(--nv-gold)]">
              Scan with Phone Camera • Android &amp; iOS
            </p>
          </div>

          <div className="my-5 max-w-full rounded-3xl border-2 border-[#B6842D]/45 bg-[#FAF8F4] p-3.5 shadow-sm sm:my-6 sm:p-4 dark:border-[#E5B869]/50">
            {qrDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={qrDataUrl}
                alt={`Scannable NutriVision QR code for ${targetUrl}`}
                className="h-52 w-52 max-w-full rounded-xl sm:h-64 sm:w-64"
              />
            ) : (
              <div className="flex h-52 w-52 max-w-full items-center justify-center rounded-xl bg-[#FAF8F4] text-xs font-medium text-[#635F58] sm:h-64 sm:w-64">
                Generating scannable QR…
              </div>
            )}
          </div>

          <div className="w-full min-w-0 space-y-2">
            <div className="text-xs font-semibold text-[var(--nv-ink)]">
              {activePresetLabel}
            </div>
            <div className="flex w-full min-w-0 items-center justify-between gap-2 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-3 py-2 text-left">
              <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-[var(--nv-ink-muted)]">
                {targetUrl}
              </span>
              <button
                type="button"
                onClick={handleCopyLink}
                className="no-print inline-flex shrink-0 items-center gap-1 rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--nv-ink)] hover:border-[var(--nv-gold)]"
              >
                {copied ? (
                  <>
                    <Check className="h-3 w-3 text-[var(--nv-gold)]" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    Copy
                  </>
                )}
              </button>
            </div>
          </div>
        </section>

        {/* Right: Download Formats, Destination Picker & Direct App Install */}
        <section className="no-print min-w-0 space-y-5 lg:col-span-7">
          {/* Download Barcode Assets */}
          <div className="nv-card space-y-4 p-6">
            <div>
              <h2 className="nv-serif text-2xl font-normal text-[var(--nv-ink)]">
                Download App Barcode
              </h2>
              <p className="mt-1 text-xs text-[var(--nv-ink-muted)]">
                Save the branded poster card for your exhibition desk, or download raw
                high-contrast PNG / vector SVG files.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <button
                type="button"
                onClick={handleDownloadPosterCard}
                disabled={!qrDataUrl || downloadingPoster}
                className="flex flex-col items-start gap-2 rounded-2xl bg-[#B6842D] p-4 text-left text-white transition-colors hover:bg-[#9E7122] disabled:opacity-50 dark:bg-[#E5B869] dark:text-[#0B0B0D] dark:hover:bg-[#ECC67F]"
              >
                <Download className="h-5 w-5" />
                <div>
                  <div className="text-xs font-bold">
                    {downloadingPoster ? "Rendering…" : "Poster Card (PNG)"}
                  </div>
                  <div className="text-[11px] opacity-85">1080×1350 branded card</div>
                </div>
              </button>

              <button
                type="button"
                onClick={handleDownloadRawPng}
                disabled={!qrDataUrl}
                className="flex flex-col items-start gap-2 rounded-2xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] p-4 text-left text-[var(--nv-ink)] transition-colors hover:border-[var(--nv-gold)] disabled:opacity-50"
              >
                <ImageDown className="h-5 w-5 text-[var(--nv-gold)]" />
                <div>
                  <div className="text-xs font-bold">Raw QR (PNG)</div>
                  <div className="text-[11px] text-[var(--nv-ink-muted)]">
                    1024×1024 crisp square
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={handleDownloadSvg}
                disabled={!qrSvg}
                className="flex flex-col items-start gap-2 rounded-2xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] p-4 text-left text-[var(--nv-ink)] transition-colors hover:border-[var(--nv-gold)] disabled:opacity-50"
              >
                <FileCode2 className="h-5 w-5 text-[var(--nv-coral)]" />
                <div>
                  <div className="text-xs font-bold">Vector QR (SVG)</div>
                  <div className="text-[11px] text-[var(--nv-ink-muted)]">
                    Infinite print resolution
                  </div>
                </div>
              </button>
            </div>

            {/* Target Destination Selector */}
            <div className="border-t border-[var(--nv-border)] pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--nv-ink)]">
                  Target Page When Scanned
                </span>
                {currentOrigin !== PROD_ORIGIN && (
                  <button
                    type="button"
                    onClick={() => setUseCurrentOrigin((v) => !v)}
                    className="text-[11px] font-medium text-[var(--nv-gold)] hover:underline"
                  >
                    {useCurrentOrigin ? "Switch to Live Vercel URL" : "Use Local URL"}
                  </button>
                )}
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {TARGET_PRESETS.map((preset) => {
                  const active = selectedPreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setSelectedPreset(preset.id)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                        active
                          ? "bg-[#059669] text-white dark:bg-[#10B981] dark:text-[#04140E]"
                          : "border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] text-[var(--nv-ink-muted)] hover:text-[var(--nv-ink)]"
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Direct App Download / PWA Install */}
          <div className="nv-card space-y-4 p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--nv-border)] bg-[var(--nv-gold-soft)] text-[var(--nv-gold)]">
                  <Smartphone className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="nv-serif text-2xl font-normal text-[var(--nv-ink)]">
                    Download / Install NutriVision App
                  </h2>
                  <p className="mt-0.5 text-xs text-[var(--nv-ink-muted)]">
                    Install directly to your phone or desktop Home Screen after scanning
                    — no App Store required.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <a
                  href="/downloads/nutrivision.apk"
                  download="NutriVision.apk"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#059669] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#047857] dark:bg-[#10B981] dark:text-[#04140E] dark:hover:bg-[#34D399]"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download Android APK (2.3 MB)
                </a>

                <button
                  type="button"
                  onClick={handleInstallApp}
                  disabled={isInstalled}
                  className="inline-flex items-center gap-2 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-4 py-2.5 text-xs font-semibold text-[var(--nv-ink)] transition-colors hover:border-[var(--nv-gold)] disabled:opacity-60"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[var(--nv-gold)]" />
                  {isInstalled
                    ? "App Installed"
                    : canInstall
                      ? "Install Web App"
                      : "How to Install"}
                </button>
              </div>
            </div>

            {installNote && (
              <div className="rounded-xl border border-[var(--nv-gold)]/40 bg-[var(--nv-gold-soft)]/50 px-3.5 py-2.5 text-xs text-[var(--nv-ink)]">
                {installNote}
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] p-3.5 text-xs">
                <div className="font-semibold text-[var(--nv-ink)]">
                  Android APK Install (1-Time Security Prompt)
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-[var(--nv-ink-muted)]">
                  Tap <strong>Download Android APK</strong> above, open the downloaded file, and if
                  Android asks <em>&ldquo;Install unknown apps&rdquo;</em>, tap{" "}
                  <strong>Settings → Allow from this source → Install</strong> (or tap{" "}
                  <strong>Install Web App</strong> for instant install with zero security prompt).
                </p>
              </div>
              <div className="rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] p-3.5 text-xs">
                <div className="font-semibold text-[var(--nv-ink)]">
                  iPhone / iPad (Safari)
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-[var(--nv-ink-muted)]">
                  Scan QR → Open in Safari → Tap <strong>Share</strong> icon →{" "}
                  <strong>Add to Home Screen</strong>.
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
