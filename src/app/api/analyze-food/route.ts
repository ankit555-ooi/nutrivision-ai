import { NextResponse } from "next/server";

export const maxDuration = 60;
import {
  DEFAULT_GEMINI_TIMEOUT_MS,
  streamFoodAnalysisWithGemini,
} from "@/lib/server/gemini";
import {
  enforceAiRateAndBudget,
  recordSuccessfulScanTelemetry,
} from "@/lib/server/rate-limit";
import { readProCookieFromRequest } from "@/lib/server/razorpay";
import { UserProfileSchema, type UserProfile } from "@/types/nutrition";

const MAX_FILE_BYTES = 4 * 1024 * 1024; // 4 MB max after client 1024px resize
const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/heic",
]);

function mapGeminiError(
  error: unknown,
  hasImageFile = true
): { status: number; message: string; code: string } {
  const msg = error instanceof Error ? error.message : "Unknown AI error";
  const lower = msg.toLowerCase();

  if (error instanceof DOMException && error.name === "AbortError") {
    return {
      status: 499,
      code: "CANCELLED",
      message: "Analysis was cancelled.",
    };
  }
  if (lower.includes("timed out") || lower.includes("timeout")) {
    return {
      status: 504,
      code: "TIMEOUT",
      message: hasImageFile
        ? "Food analysis timed out. Please retry with a clearer photo or add a short dish hint."
        : "Food description analysis timed out. Please retry or simplify the description.",
    };
  }
  if (
    msg.includes("429") ||
    lower.includes("quota") ||
    lower.includes("resource_exhausted") ||
    lower.includes("rate")
  ) {
    return {
      status: 429,
      code: "RATE_LIMIT",
      message:
        "Gemini API quota or rate limit reached. Please wait briefly and try again.",
    };
  }
  if (msg.includes("503") || lower.includes("high demand") || lower.includes("unavailable")) {
    return {
      status: 503,
      code: "MODEL_OVERLOADED",
      message:
        "Gemini vision servers are temporarily busy. Please retry in a few seconds.",
    };
  }
  if (msg.includes("GOOGLE_API_KEY")) {
    return {
      status: 500,
      code: "CONFIG_ERROR",
      message: "Server AI configuration is incomplete.",
    };
  }
  if (lower.includes("json") || lower.includes("schema mismatch")) {
    return {
      status: 502,
      code: "INVALID_AI_JSON",
      message:
        "AI returned an incomplete or invalid nutritional format. Please retry.",
    };
  }
  return {
    status: 502,
    code: "UPSTREAM_ERROR",
    message: msg,
  };
}

export async function POST(request: Request) {
  const proSession = readProCookieFromRequest(request);
  const limited = await enforceAiRateAndBudget(request, "analyze-food", {
    limit: proSession ? 45 : 25,
    windowMs: 5 * 60 * 1000,
  });
  if (limited) return limited;

  const reqStart = Date.now();

  try {
    const contentType = request.headers.get("content-type") || "";
    if (!contentType.includes("multipart/form-data")) {
      return NextResponse.json(
        { error: "Expected multipart/form-data with a food image." },
        { status: 400 }
      );
    }

    const formData = await request.formData();
    const rawImageEntries = formData
      .getAll("image")
      .filter((entry): entry is File => entry instanceof File && entry.size > 0)
      .slice(0, 4);
    const angleLabelsRaw = formData
      .getAll("angleLabel")
      .filter((v): v is string => typeof v === "string");
    const rawScanMode = formData.get("scanMode");
    const scanMode: "standard" | "packet_label" | "produce_360" =
      rawScanMode === "produce_360"
        ? "produce_360"
        : rawScanMode === "packet_label"
          ? "packet_label"
          : "standard";
    const foodCorrection =
      typeof formData.get("foodCorrection") === "string"
        ? (formData.get("foodCorrection") as string).trim()
        : "";
    const servingGramsRaw = formData.get("servingGramsCorrection");
    const servingGramsCorrection =
      typeof servingGramsRaw === "string" && servingGramsRaw.trim()
        ? Number(servingGramsRaw)
        : undefined;
    const notes =
      typeof formData.get("notes") === "string"
        ? (formData.get("notes") as string).trim()
        : "";
    const language: "en" | "hi" =
      formData.get("language") === "hi" ? "hi" : "en";

    let profile: Partial<UserProfile> | null = null;
    const profileRaw = formData.get("profileJson");
    if (typeof profileRaw === "string" && profileRaw.trim()) {
      try {
        const parsedProfile = UserProfileSchema.partial().safeParse(
          JSON.parse(profileRaw)
        );
        if (parsedProfile.success) {
          profile = parsedProfile.data;
        }
      } catch {
        // Ignore malformed optional profile payload
      }
    }

    const hasImageFile = rawImageEntries.length > 0;
    const hasTextDescription = foodCorrection.length >= 2 || notes.length >= 2;

    if (!hasImageFile && !hasTextDescription) {
      return NextResponse.json(
        { error: "Please attach a food image or enter a food description." },
        { status: 400 }
      );
    }

    const images: Array<{
      imageBase64: string;
      mimeType: string;
      angleLabel?: string;
    }> = [];
    let serverPreprocessMs = 0;
    const uploadBytes = rawImageEntries.reduce((sum, f) => sum + f.size, 0);

    if (hasImageFile) {
      const tPreprocess0 = Date.now();
      for (let i = 0; i < rawImageEntries.length; i++) {
        const f = rawImageEntries[i];
        const mime =
          f.type.toLowerCase() === "image/jpg"
            ? "image/jpeg"
            : f.type.toLowerCase();
        if (!ALLOWED_MIME_TYPES.has(mime)) {
          return NextResponse.json(
            {
              error:
                "Unsupported image format. Please upload JPEG, PNG, WebP, or HEIC.",
            },
            { status: 400 }
          );
        }
        if (f.size === 0 || f.size > MAX_FILE_BYTES) {
          return NextResponse.json(
            { error: "Each uploaded image must be under 4 MB." },
            { status: 400 }
          );
        }
        const arrayBuffer = await f.arrayBuffer();
        images.push({
          imageBase64: Buffer.from(arrayBuffer).toString("base64"),
          mimeType: mime,
          angleLabel: angleLabelsRaw[i] || `Angle ${i + 1}`,
        });
      }
      serverPreprocessMs = Date.now() - tPreprocess0;
    }

    if (
      servingGramsCorrection !== undefined &&
      (!Number.isFinite(servingGramsCorrection) ||
        servingGramsCorrection <= 0 ||
        servingGramsCorrection > 5000)
    ) {
      return NextResponse.json(
        { error: "Serving grams correction must be between 1 and 5000 g." },
        { status: 400 }
      );
    }

    const wantsStream =
      request.headers.get("accept")?.includes("application/x-ndjson") ||
      formData.get("stream") === "1";

    // Non-streaming JSON mode (e.g., for external / mobile API consumers)
    if (!wantsStream) {
      const { analysis, timings } = await streamFoodAnalysisWithGemini({
        images,
        scanMode,
        profile,
        foodCorrection: foodCorrection || undefined,
        servingGramsCorrection,
        notes: notes || undefined,
        language,
        signal: request.signal,
        timeoutMs: DEFAULT_GEMINI_TIMEOUT_MS,
      });

      const totalMs = Date.now() - reqStart;
      recordSuccessfulScanTelemetry(hasImageFile);
      console.info("[NutriVision /api/analyze-food]", {
        bytes: uploadBytes,
        mode: hasImageFile ? "image" : "text",
        serverPreprocessMs,
        ...timings,
        totalMs,
      });

      return NextResponse.json({
        scanId: crypto.randomUUID(),
        analysis,
        modelUsed: timings.modelUsed,
        timings: {
          serverPreprocessMs,
          ...timings,
          totalMs,
        },
      });
    }

    // Streaming NDJSON mode for progressive web UI updates
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        const writeEvent = (payload: unknown) => {
          try {
            controller.enqueue(encoder.encode(`${JSON.stringify(payload)}\n`));
          } catch {
            // Stream closed
          }
        };

        writeEvent({
          type: "stage",
          stage: "identifying",
          serverPreprocessMs,
          uploadBytes,
        });

        try {
          const { analysis, timings } = await streamFoodAnalysisWithGemini({
            images,
            scanMode,
            profile,
            foodCorrection: foodCorrection || undefined,
            servingGramsCorrection,
            notes: notes || undefined,
            language,
            signal: request.signal,
            timeoutMs: DEFAULT_GEMINI_TIMEOUT_MS,
            onProgress: ({ preview, firstChunkMs, modelUsed }) => {
              const stage = preview.personalizedInsights
                ? "preparing"
                : preview.macros
                  ? "insights"
                  : "nutrition";
              writeEvent({
                type: "partial",
                stage,
                preview,
                firstChunkMs,
                modelUsed,
              });
            },
          });

          const totalMs = Date.now() - reqStart;
          recordSuccessfulScanTelemetry(hasImageFile);
          console.info("[NutriVision /api/analyze-food stream]", {
            bytes: uploadBytes,
            mode: hasImageFile ? "image" : "text",
            serverPreprocessMs,
            ...timings,
            totalMs,
          });

          writeEvent({
            type: "complete",
            scanId: crypto.randomUUID(),
            analysis,
            modelUsed: timings.modelUsed,
            timings: {
              serverPreprocessMs,
              ...timings,
              totalMs,
            },
          });
        } catch (err) {
          const mapped = mapGeminiError(err, hasImageFile);
          const totalMs = Date.now() - reqStart;
          console.error("[NutriVision /api/analyze-food error]", {
            code: mapped.code,
            message: mapped.message,
            totalMs,
          });
          writeEvent({
            type: "error",
            code: mapped.code,
            error: mapped.message,
            totalMs,
          });
        } finally {
          try {
            controller.close();
          } catch {
            // Already closed
          }
        }
      },
    });

    return new Response(stream, {
      status: 200,
      headers: {
        "Content-Type": "application/x-ndjson; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        "X-Accel-Buffering": "no",
      },
    });
  } catch (error) {
    const mapped = mapGeminiError(error);
    return NextResponse.json(
      { error: mapped.message, code: mapped.code },
      { status: mapped.status }
    );
  }
}
