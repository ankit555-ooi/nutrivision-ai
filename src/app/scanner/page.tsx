"use client";

import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Barcode,
  Camera,
  CheckCircle2,
  Clock,
  Loader2,
  Mic,
  MicOff,
  RefreshCw,
  RotateCcw,
  UploadCloud,
  Video,
  X,
  XCircle,
} from "lucide-react";
import {
  MEAL_TYPES,
  type FoodAnalysisResult,
  type MealType,
  type UserProfile,
} from "@/types/nutrition";
import {
  loadUserProfile,
  saveFoodScan,
} from "@/lib/data-store";
import { useAuth } from "@/components/auth-provider";
import {
  prepareFoodImageForUpload,
  validateFoodImageFile,
} from "@/lib/image-utils";
import type { PartialFoodPreview } from "@/lib/server/gemini";
import { FoodAnalysisDashboard } from "@/components/food-analysis-dashboard";
import { useVoiceDishInput } from "@/lib/use-voice-input";
import { recordFunnelEvent } from "@/lib/funnel-telemetry";

type AnalysisStage =
  | "idle"
  | "uploading"
  | "identifying"
  | "nutrition"
  | "insights"
  | "preparing"
  | "done";

const STAGES: Array<{ key: Exclude<AnalysisStage, "idle" | "done">; label: string }> = [
  { key: "uploading", label: "Uploading food image" },
  { key: "identifying", label: "Identifying food" },
  { key: "nutrition", label: "Analysing nutritional information" },
  { key: "insights", label: "Generating personalized insights" },
  { key: "preparing", label: "Preparing visual results" },
];

const CLIENT_TIMEOUT_MS = 58000;

export default function ScannerPage() {
  const { status } = useAuth();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const [mealType, setMealType] = useState<MealType>("lunch");
  const [foodCorrection, setFoodCorrection] = useState("");
  const [servingGramsCorrection, setServingGramsCorrection] = useState("");
  const [notes, setNotes] = useState("");
  const [showCorrectionPanel, setShowCorrectionPanel] = useState(false);

  const [analyzing, setAnalyzing] = useState(false);
  const [stage, setStage] = useState<AnalysisStage>("idle");
  const [elapsedMs, setElapsedMs] = useState(0);
  const [partialPreview, setPartialPreview] =
    useState<PartialFoodPreview | null>(null);
  const [timingSummary, setTimingSummary] = useState<{
    totalMs: number;
    timeToFirstResponseMs?: number | null;
    modelUsed?: string;
    originalBytes?: number;
    processedBytes?: number;
  } | null>(null);
  const [storageWarning, setStorageWarning] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<FoodAnalysisResult | null>(null);
  const [scanId, setScanId] = useState<string | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);

  const {
    supported: voiceSupported,
    listening: voiceListening,
    toggleListening: toggleVoice,
  } = useVoiceDishInput((spoken) => {
    setFoodCorrection(spoken);
  });

  useEffect(() => {
    const loadProfile = async () => {
      const res = await loadUserProfile();
      setProfile(res.profile);
    };
    loadProfile();
    if (typeof window !== "undefined") {
      const q = new URLSearchParams(window.location.search).get("q");
      if (q && q.trim()) {
        queueMicrotask(() => setFoodCorrection(q.trim()));
      }
    }
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [previewUrl]);

  // Live elapsed timer while analyzing
  useEffect(() => {
    if (!analyzing) return;
    const started = performance.now();
    const id = window.setInterval(() => {
      setElapsedMs(Math.round(performance.now() - started));
    }, 100);
    return () => window.clearInterval(id);
  }, [analyzing]);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  };

  const openCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError(
        "Live camera preview is unavailable in this browser. Use the file picker or mobile camera upload instead."
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 60);
    } catch {
      setCameraError(
        "Camera permission denied or no camera device detected. You can upload a food image file instead."
      );
    }
  };

  const captureFromCamera = (autoAnalyze = true) => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const captured = new File([blob], `camera-meal-${Date.now()}.jpg`, {
          type: "image/jpeg",
        });
        acceptFile(captured);
        stopCamera();
        if (autoAnalyze) {
          void runAnalysis(captured);
        }
      },
      "image/jpeg",
      0.88
    );
  };

  const acceptFile = (file: File) => {
    setError(null);
    setStorageWarning(null);
    const validationErr = validateFoodImageFile(file);
    if (validationErr) {
      setError(validationErr);
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setAnalysis(null);
    setScanId(null);
    setPartialPreview(null);
    setTimingSummary(null);
    setStage("idle");
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) acceptFile(file);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) acceptFile(file);
  };

  const cancelAnalysis = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort(new Error("USER_CANCELLED"));
    }
  };

  const runAnalysis = async (fileOverride?: File) => {
    const targetFile = fileOverride ?? selectedFile;
    const hasDescription =
      foodCorrection.trim().length >= 2 || notes.trim().length >= 2;
    if (!targetFile && !hasDescription) {
      setError("Please upload a food photo or enter a food description.");
      return;
    }

    setError(null);
    setStorageWarning(null);
    setPartialPreview(null);
    setTimingSummary(null);
    setElapsedMs(0);
    setStage("uploading");
    setAnalyzing(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;
    let timedOut = false;

    const timeoutId = window.setTimeout(() => {
      timedOut = true;
      controller.abort(new Error("CLIENT_TIMEOUT"));
    }, CLIENT_TIMEOUT_MS);

    const clientStart = performance.now();
    recordFunnelEvent("scan_started");

    try {
      const currentProfile = profile ?? (await loadUserProfile()).profile;
      setProfile(currentProfile);

      const prepared = targetFile
        ? await prepareFoodImageForUpload(targetFile)
        : null;

      const formData = new FormData();
      if (prepared) {
        formData.append("image", prepared.uploadFile);
      }
      formData.append("mealType", mealType);
      formData.append("stream", "1");
      formData.append("profileJson", JSON.stringify(currentProfile));
      if (foodCorrection.trim()) {
        formData.append("foodCorrection", foodCorrection.trim());
      }
      if (servingGramsCorrection.trim()) {
        formData.append("servingGramsCorrection", servingGramsCorrection.trim());
      }
      if (notes.trim()) {
        formData.append("notes", notes.trim());
      }

      const res = await fetch("/api/analyze-food", {
        method: "POST",
        headers: {
          Accept: "application/x-ndjson",
        },
        body: formData,
        signal: controller.signal,
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        setError(
          (errJson as { error?: string }).error ||
            `Request failed (${res.status}). Please retry.`
        );
        setStage("idle");
        return;
      }

      const contentType = res.headers.get("content-type") || "";

      // Non-streaming JSON fallback if response isn't NDJSON
      if (!contentType.includes("application/x-ndjson") || !res.body) {
        const json = await res.json();
        const analyzed = json.analysis as FoodAnalysisResult;
        const newScanId = (json.scanId as string) || crypto.randomUUID();
        setStage("preparing");
        const saveRes = await saveFoodScan({
          id: newScanId,
          analysis: analyzed,
          mealType,
          thumbnailDataUrl: prepared?.thumbnailDataUrl ?? null,
          uploadFile: prepared?.uploadFile ?? null,
          modelUsed: json.modelUsed,
        });
        if (!saveRes.savedLocally && !saveRes.savedToCloud) {
          setStorageWarning(
            "Analysis generated, but browser history storage is full so it could not be saved to History."
          );
        }
        setAnalysis(analyzed);
        setScanId(saveRes.id);
        setStage("done");
        setShowCorrectionPanel(false);
        setTimingSummary({
          totalMs: Math.round(performance.now() - clientStart),
          modelUsed: json.modelUsed,
          originalBytes: prepared?.originalBytes,
          processedBytes: prepared?.processedBytes,
        });
        return;
      }

      // Parse NDJSON stream progressively
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let completed = false;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;

          let evt: {
            type: string;
            stage?: AnalysisStage;
            preview?: PartialFoodPreview;
            scanId?: string;
            analysis?: FoodAnalysisResult;
            modelUsed?: string;
            firstChunkMs?: number;
            timings?: { timeToFirstResponseMs?: number | null; totalMs?: number };
            error?: string;
          };

          try {
            evt = JSON.parse(trimmed);
          } catch {
            continue;
          }

          if (evt.type === "stage" && evt.stage) {
            setStage(evt.stage);
          } else if (evt.type === "partial") {
            if (evt.stage) setStage(evt.stage);
            if (evt.preview) {
              setPartialPreview((prev) => ({
                ...(prev ?? {}),
                ...evt.preview,
              }));
            }
          } else if (evt.type === "complete" && evt.analysis) {
            completed = true;
            setStage("preparing");
            const analyzed = evt.analysis;
            const newScanId = evt.scanId || crypto.randomUUID();

            const saveRes = await saveFoodScan({
              id: newScanId,
              analysis: analyzed,
              mealType,
              thumbnailDataUrl: prepared?.thumbnailDataUrl ?? null,
              uploadFile: prepared?.uploadFile ?? null,
              modelUsed: evt.modelUsed,
            });

            if (!saveRes.savedLocally && !saveRes.savedToCloud) {
              setStorageWarning(
                "Analysis completed, but saving to browser History failed (storage limit). Your results are shown below."
              );
            }

            setAnalysis(analyzed);
            setScanId(saveRes.id);
            setStage("done");
            setShowCorrectionPanel(false);
            const totalMs = Math.round(performance.now() - clientStart);
            recordFunnelEvent("scan_completed", { durationMs: totalMs });
            recordFunnelEvent("meal_logged");
            setTimingSummary({
              totalMs,
              timeToFirstResponseMs: evt.timings?.timeToFirstResponseMs ?? null,
              modelUsed: evt.modelUsed,
              originalBytes: prepared?.originalBytes,
              processedBytes: prepared?.processedBytes,
            });
          } else if (evt.type === "error") {
            recordFunnelEvent("scan_failed");
            setError(evt.error || "Food analysis failed. Please retry.");
            setStage("idle");
            return;
          }
        }
      }

      if (!completed) {
        setError(
          "The analysis stream ended unexpectedly before completion. Please retry."
        );
        setStage("idle");
      }
    } catch (err) {
      if (timedOut) {
        setError(
          targetFile
            ? `Analysis timed out after ${Math.round(CLIENT_TIMEOUT_MS / 1000)}s. Please retry with a clearer photo or add a short description hint.`
            : `Analysis timed out after ${Math.round(CLIENT_TIMEOUT_MS / 1000)}s. Please retry or simplify the meal description.`
        );
      } else if (
        err instanceof DOMException &&
        err.name === "AbortError"
      ) {
        setError("Analysis cancelled.");
      } else if (
        err instanceof Error &&
        err.message === "USER_CANCELLED"
      ) {
        setError("Analysis cancelled.");
      } else {
        recordFunnelEvent("scan_failed");
        setError(
          err instanceof Error
            ? err.message
            : "Network error while analyzing your food image. Please try again."
        );
      }
      if (timedOut) recordFunnelEvent("scan_failed");
      setStage("idle");
    } finally {
      window.clearTimeout(timeoutId);
      abortControllerRef.current = null;
      setAnalyzing(false);
    }
  };

  const activeStageIndex = STAGES.findIndex((s) => s.key === stage);

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="nv-serif text-3xl font-normal tracking-tight text-[var(--nv-ink)] sm:text-4xl">
            Analyze any meal by photo, voice, or text
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[var(--nv-ink-muted)]">
            Upload a meal photo, snap from live camera, speak a dish aloud, or type what you ate—all options generate the complete nutrition &amp; 3D body report.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-[var(--nv-ink-muted)]">
          <Link
            href="/grocery"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5B869]/40 bg-[#241E14] px-3 py-1 font-semibold text-[#E5B869] hover:border-[#E5B869]"
          >
            <Barcode className="h-3.5 w-3.5" />
            Shop Barcode &amp; Grocery Scanner
          </Link>
          <span className="rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2.5 py-1">
            1. Add photo or dish text
          </span>
          <span className="rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2.5 py-1">
            2. Optional weight &amp; oil note
          </span>
          <span className="rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface)] px-2.5 py-1">
            3. View macros &amp; body map
          </span>
        </div>
      </div>

      {/* Gemini API Key Notice when unconfigured */}
      {status && !status.geminiConfigured && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--nv-border)] bg-[var(--nv-warning-bg)]/75 px-4 py-3 text-xs text-[var(--nv-warning-ink)]">
          <span>
            <strong>Gemini Vision Key Needed for Live Scans:</strong> Add{" "}
            <code className="font-mono">GOOGLE_API_KEY</code> in{" "}
            <code className="font-mono">.env.local</code> to enable live photo
            analysis. You can still explore the full interactive{" "}
            <a href="/demo" className="font-bold underline">
              Demo Dashboard
            </a>{" "}
            without a key.
          </span>
        </div>
      )}

      {/* Scanner Upload / Camera Panel */}
      <section className="nv-card p-6 sm:p-8">
        <div className="grid gap-8 lg:grid-cols-12">
          {/* Left: Dropzone / Camera / Preview */}
          <div className="space-y-4 lg:col-span-6">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--nv-ink-muted)]">
                <span className="rounded bg-[var(--nv-mint)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--nv-forest)]">
                  Option A
                </span>
                Photo or Live Camera
              </span>
              <span className="text-[11px] text-[var(--nv-ink-muted)]">
                Optional if typing dish below
              </span>
            </div>
            {cameraOpen ? (
              <div className="relative overflow-hidden rounded-2xl border border-[var(--nv-border)] bg-black">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="h-72 w-full object-cover"
                />
                <div className="pointer-events-none absolute inset-x-6 top-6 bottom-16 rounded-xl border border-dashed border-white/55">
                  <span className="absolute top-2 left-2 rounded-md bg-black/55 px-2 py-0.5 text-[10px] font-medium text-white">
                    Center meal in frame
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 bg-[#141c18] px-4 py-3">
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/10"
                  >
                    <X className="h-4 w-4" />
                    Cancel
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => captureFromCamera(false)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 px-3 py-2 text-xs font-semibold text-white hover:bg-white/10"
                    >
                      Capture Only
                    </button>
                    <button
                      type="button"
                      onClick={() => captureFromCamera(true)}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#E5B869] px-4 py-2 text-xs font-bold text-[#0B0B0D] hover:bg-[#ECC67F]"
                    >
                      <Camera className="h-4 w-4" />
                      Snap &amp; Analyze Live
                    </button>
                  </div>
                </div>
              </div>
            ) : previewUrl ? (
              <div className="relative overflow-hidden rounded-2xl border border-[var(--nv-border)] bg-[var(--nv-bg)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewUrl}
                  alt="Selected food preview"
                  className="h-72 w-full object-cover"
                />
                <button
                  type="button"
                  disabled={analyzing}
                  onClick={() => {
                    setSelectedFile(null);
                    if (previewUrl) URL.revokeObjectURL(previewUrl);
                    setPreviewUrl(null);
                    setAnalysis(null);
                    setPartialPreview(null);
                    setTimingSummary(null);
                    setStage("idle");
                  }}
                  aria-label="Remove selected image"
                  className="absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-black/65 text-white hover:bg-black/80 disabled:opacity-40"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                className="flex h-72 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[var(--nv-border)] bg-[var(--nv-bg)] p-6 text-center hover:border-[#4C9A52]"
              >
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--nv-mint)] text-[#102F25] dark:text-[#8BCB88]">
                  <UploadCloud className="h-7 w-7" />
                </div>
                <p className="mt-4 text-sm font-bold text-[var(--nv-ink)]">
                  Drop a food image here, or click to browse
                </p>
                <p className="mt-1 text-xs text-[var(--nv-ink-muted)]">
                  Supports JPEG, PNG, WebP, HEIC (auto-resized to ≤1024px)
                </p>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/heic"
              capture="environment"
              onChange={handleFileChange}
              className="hidden"
            />

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                disabled={analyzing}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-bg)] px-4 py-2.5 text-xs font-semibold text-[var(--nv-ink)] hover:bg-[var(--nv-surface-muted)] disabled:opacity-50"
              >
                <UploadCloud className="h-4 w-4" />
                Choose Image File
              </button>
              <button
                type="button"
                disabled={analyzing}
                onClick={openCamera}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-bg)] px-4 py-2.5 text-xs font-semibold text-[var(--nv-ink)] hover:bg-[var(--nv-surface-muted)] disabled:opacity-50"
              >
                <Video className="h-4 w-4" />
                Use Device Camera
              </button>
            </div>

            {cameraError && (
              <p className="rounded-xl bg-[var(--nv-warning-bg)] px-3.5 py-2.5 text-xs text-[var(--nv-warning-ink)]">
                {cameraError}
              </p>
            )}
          </div>

          {/* Right: Context, Correction Options & Analyze Trigger */}
          <div className="flex flex-col justify-between space-y-5 lg:col-span-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--nv-ink-muted)]">
                  <span className="rounded bg-[var(--nv-mint)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--nv-forest)]">
                    Option B
                  </span>
                  Describe Dish &amp; Portion
                </span>
                <span className="text-[11px] text-[var(--nv-ink-muted)]">
                  Works on its own or with photo
                </span>
              </div>
              <div>
                <label
                  htmlFor="meal-type-select"
                  className="block text-xs font-semibold uppercase tracking-wider text-[var(--nv-ink-muted)]"
                >
                  Meal Context
                </label>
                <select
                  id="meal-type-select"
                  value={mealType}
                  onChange={(e) => setMealType(e.target.value as MealType)}
                  className="mt-1.5 w-full rounded-xl border border-[var(--nv-border)] bg-[var(--nv-bg)] px-3.5 py-2.5 text-sm text-[var(--nv-ink)] outline-none focus:border-[#4C9A52]"
                >
                  {MEAL_TYPES.map((mt) => (
                    <option key={mt} value={mt}>
                      {mt.replace("_", " ").replace(/\b\w/g, (c) => c.toUpperCase())}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="food-correction-input"
                    className="block text-xs font-semibold uppercase tracking-wider text-[var(--nv-ink-muted)]"
                  >
                    Food Description (or Photo Hint)
                  </label>
                  <span className="text-[11px] text-[var(--nv-ink-muted)]">
                    Works with or without photo
                  </span>
                </div>
                <div className="relative mt-1.5">
                  <input
                    id="food-correction-input"
                    type="text"
                    value={foodCorrection}
                    onChange={(e) => setFoodCorrection(e.target.value)}
                    placeholder={
                      voiceListening
                        ? "Listening… speak dish name and portion"
                        : "e.g. 2 rotis, dal tadka, and cucumber salad"
                    }
                    className={`w-full rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] py-2.5 pl-3.5 text-sm text-[var(--nv-ink)] outline-none focus:border-[var(--nv-gold)] ${
                      voiceSupported ? "pr-11" : "pr-3.5"
                    }`}
                  />
                  {voiceSupported && (
                    <button
                      type="button"
                      onClick={toggleVoice}
                      title={voiceListening ? "Stop voice input" : "Speak dish name"}
                      aria-label={voiceListening ? "Stop voice input" : "Speak dish name"}
                      className={`absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1.5 transition-colors ${
                        voiceListening
                          ? "bg-[#E07A5F]/15 text-[#E07A5F] animate-pulse"
                          : "text-[var(--nv-ink-muted)] hover:text-[var(--nv-gold)]"
                      }`}
                    >
                      {voiceListening ? (
                        <MicOff className="h-4 w-4" />
                      ) : (
                        <Mic className="h-4 w-4" />
                      )}
                    </button>
                  )}
                </div>
                {!selectedFile && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {[
                      "2 rotis, dal tadka & kachumber salad",
                      "Masala dosa with sambar & coconut chutney",
                      "Rajma chawal with sliced onions & lime",
                      "3 idlis with vegetable sambar & chutney",
                      "Palak paneer with 2 tandoori rotis & buttermilk",
                    ].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setFoodCorrection(preset)}
                        className="rounded-lg border border-[var(--nv-border)] bg-[var(--nv-surface-nested)] px-2.5 py-1 text-[11px] font-medium text-[var(--nv-ink-muted)] hover:border-[var(--nv-gold)] hover:text-[var(--nv-ink)]"
                      >
                        + {preset}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="grams-correction-input"
                    className="block text-xs font-semibold uppercase tracking-wider text-[var(--nv-ink-muted)]"
                  >
                    Known Weight (g, optional)
                  </label>
                  <input
                    id="grams-correction-input"
                    type="number"
                    min={1}
                    max={5000}
                    value={servingGramsCorrection}
                    onChange={(e) => setServingGramsCorrection(e.target.value)}
                    placeholder="e.g. 320"
                    className="mt-1.5 w-full rounded-xl border border-[var(--nv-border)] bg-[var(--nv-bg)] px-3.5 py-2.5 text-sm text-[var(--nv-ink)] outline-none focus:border-[#4C9A52]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="meal-notes-input"
                    className="block text-xs font-semibold uppercase tracking-wider text-[var(--nv-ink-muted)]"
                  >
                    Preparation / Cooking Note
                  </label>
                  <input
                    id="meal-notes-input"
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g. Home-cooked, light ghee, roasted"
                    className="mt-1.5 w-full rounded-xl border border-[var(--nv-border)] bg-[var(--nv-bg)] px-3.5 py-2.5 text-sm text-[var(--nv-ink)] outline-none focus:border-[#4C9A52]"
                  />
                </div>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[var(--nv-danger-bg)] px-4 py-3 text-xs font-medium text-[var(--nv-danger-ink)]"
              >
                <span className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  {error}
                </span>
                {(selectedFile ||
                  foodCorrection.trim().length >= 2 ||
                  notes.trim().length >= 2) &&
                  !analyzing && (
                  <button
                    type="button"
                    onClick={() => runAnalysis()}
                    className="inline-flex items-center gap-1 rounded-lg bg-white/80 px-2.5 py-1 text-xs font-bold text-[#992626] hover:bg-white"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Retry
                  </button>
                )}
              </div>
            )}

            {storageWarning && (
              <div className="rounded-xl bg-[var(--nv-warning-bg)] px-4 py-3 text-xs text-[var(--nv-warning-ink)]">
                {storageWarning}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => runAnalysis()}
                disabled={
                  analyzing ||
                  (!selectedFile &&
                    foodCorrection.trim().length < 2 &&
                    notes.trim().length < 2)
                }
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#B6842D] px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#9E7122] disabled:opacity-55 dark:bg-[#E5B869] dark:text-[#0B0B0D] dark:hover:bg-[#ECC67F]"
              >
                {analyzing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Analyzing… ({(elapsedMs / 1000).toFixed(1)}s)
                  </>
                ) : analysis ? (
                  <>
                    <RefreshCw className="h-4 w-4" />
                    Re-Analyze With Corrections
                  </>
                ) : selectedFile ? (
                  <>
                    <Camera className="h-4 w-4" />
                    Analyze Food Image
                  </>
                ) : (
                  <>
                    <Camera className="h-4 w-4" />
                    Analyze Food Description
                  </>
                )}
              </button>

              {analyzing && (
                <button
                  type="button"
                  onClick={cancelAnalysis}
                  className="inline-flex items-center gap-1.5 rounded-2xl border border-[var(--nv-border)] bg-[var(--nv-surface)] px-4 py-3.5 text-xs font-bold text-[var(--nv-danger-ink)] hover:bg-[var(--nv-danger-bg)]"
                >
                  <XCircle className="h-4 w-4" />
                  Cancel
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Staged Progress + Streaming Partial Preview */}
      {analyzing && (
        <section className="nv-card space-y-6 p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-[var(--nv-ink)]">
                Live Food Intelligence Pipeline
              </h2>
              <p className="text-xs text-[var(--nv-ink-muted)]">
                Streaming structured nutrition insights as they arrive
              </p>
            </div>
            <div className="inline-flex items-center gap-2 rounded-full bg-[var(--nv-mint)] px-3.5 py-1.5 font-mono text-xs font-bold text-[#102F25] dark:text-[#DDF5E5]">
              <Clock className="h-3.5 w-3.5" />
              {(elapsedMs / 1000).toFixed(1)}s elapsed
            </div>
          </div>

          <ol className="grid gap-3 sm:grid-cols-5">
            {STAGES.map((s, idx) => {
              const isDone =
                stage === "done" ||
                (activeStageIndex !== -1 && idx < activeStageIndex);
              const isCurrent = idx === activeStageIndex;
              return (
                <li
                  key={s.key}
                  className={`flex items-center gap-2.5 rounded-2xl border p-3.5 text-xs transition-colors ${
                    isDone
                      ? "border-[#8BCB88] bg-[var(--nv-mint)]/55 text-[#102F25] dark:text-[#DDF5E5]"
                      : isCurrent
                        ? "border-[#4C9A52] bg-[var(--nv-bg)] font-bold text-[var(--nv-ink)]"
                        : "border-[var(--nv-border)] bg-[var(--nv-bg)] text-[var(--nv-ink-muted)] opacity-70"
                  }`}
                >
                  {isDone ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#4C9A52]" />
                  ) : isCurrent ? (
                    <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#4C9A52]" />
                  ) : (
                    <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-current text-[10px]">
                      {idx + 1}
                    </span>
                  )}
                  <span>
                    {s.key === "uploading" && !selectedFile
                      ? "Reading meal description"
                      : s.label}
                  </span>
                </li>
              );
            })}
          </ol>

          {/* Progressive Streaming Results Preview */}
          {partialPreview && (partialPreview.primaryFood || partialPreview.macros) && (
            <div className="rounded-2xl border border-[#8BCB88] bg-[var(--nv-bg)] p-5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#4C9A52]">
                Streaming Live Preview…
              </div>
              {partialPreview.primaryFood && (
                <h3 className="mt-1 text-xl font-extrabold text-[var(--nv-ink)]">
                  {partialPreview.primaryFood}
                </h3>
              )}
              {partialPreview.estimatedServingSize && (
                <p className="text-xs text-[var(--nv-ink-muted)]">
                  {partialPreview.estimatedServingSize.description}
                </p>
              )}
              {partialPreview.macros && (
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
                  <div className="rounded-xl bg-[var(--nv-surface)] p-3 text-xs">
                    <div className="text-[var(--nv-ink-muted)]">Calories</div>
                    <div className="mt-1 text-base font-extrabold">
                      {partialPreview.macros.calories.value} kcal
                    </div>
                  </div>
                  <div className="rounded-xl bg-[var(--nv-surface)] p-3 text-xs">
                    <div className="text-[var(--nv-ink-muted)]">Protein</div>
                    <div className="mt-1 text-base font-extrabold">
                      {partialPreview.macros.proteinGrams.value} g
                    </div>
                  </div>
                  <div className="rounded-xl bg-[var(--nv-surface)] p-3 text-xs">
                    <div className="text-[var(--nv-ink-muted)]">Carbs</div>
                    <div className="mt-1 text-base font-extrabold">
                      {partialPreview.macros.carbohydratesGrams.value} g
                    </div>
                  </div>
                  <div className="rounded-xl bg-[var(--nv-surface)] p-3 text-xs">
                    <div className="text-[var(--nv-ink-muted)]">Fats</div>
                    <div className="mt-1 text-base font-extrabold">
                      {partialPreview.macros.fatGrams.value} g
                    </div>
                  </div>
                  <div className="rounded-xl bg-[var(--nv-surface)] p-3 text-xs">
                    <div className="text-[var(--nv-ink-muted)]">Fiber</div>
                    <div className="mt-1 text-base font-extrabold">
                      {partialPreview.macros.fiberGrams.value} g
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* Performance Summary Pill */}
      {timingSummary && analysis && !analyzing && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--nv-border)] bg-[var(--nv-surface)] px-4 py-2.5 text-xs text-[var(--nv-ink-muted)]">
          <span>
            Completed in{" "}
            <strong className="font-mono text-[var(--nv-ink)]">
              {(timingSummary.totalMs / 1000).toFixed(2)}s
            </strong>
            {timingSummary.timeToFirstResponseMs
              ? ` (first token ${(timingSummary.timeToFirstResponseMs / 1000).toFixed(2)}s)`
              : ""}
            {timingSummary.modelUsed ? ` • Model: ${timingSummary.modelUsed}` : ""}
          </span>
          {timingSummary.originalBytes && timingSummary.processedBytes && (
            <span className="font-mono">
              Image optimized: {Math.round(timingSummary.originalBytes / 1024)} KB →{" "}
              {Math.round(timingSummary.processedBytes / 1024)} KB
            </span>
          )}
        </div>
      )}

      {showCorrectionPanel && analysis && (
        <div className="rounded-2xl border border-[#8BCB88] bg-[var(--nv-mint)]/45 p-4 text-xs text-[var(--nv-ink)]">
          Update the <strong>Food Name Hint</strong>, <strong>Known Weight</strong>,
          or <strong>Preparation Note</strong> above and click{" "}
          <strong>Re-Analyze With Corrections</strong> to regenerate a refined
          analysis.
        </div>
      )}

      {analysis && !analyzing && (
        <FoodAnalysisDashboard
          initialAnalysis={analysis}
          profile={profile}
          scanId={scanId}
          imageUrl={previewUrl}
          onCorrectionRequest={() => {
            setShowCorrectionPanel(true);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        />
      )}
    </div>
  );
}
