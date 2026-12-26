import { NextResponse } from "next/server";

export const maxDuration = 60;
import { z } from "zod";
import { compareFoodsWithGemini } from "@/lib/server/gemini";
import { enforceAiRateAndBudget } from "@/lib/server/rate-limit";
import { UserProfileSchema, type UserProfile } from "@/types/nutrition";

const MAX_FILE_BYTES = 4 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/heic",
]);

const CompareRequestSchema = z.object({
  foodA: z.string().trim().min(2, "Enter the first food").max(200),
  foodB: z.string().trim().min(2, "Enter the second food").max(200),
  profile: UserProfileSchema.partial().optional().nullable(),
});

async function extractUpload(
  entry: FormDataEntryValue | null
): Promise<{ imageBase64: string; mimeType: string } | undefined> {
  if (!(entry instanceof File) || entry.size === 0) return undefined;
  const mime =
    entry.type.toLowerCase() === "image/jpg"
      ? "image/jpeg"
      : entry.type.toLowerCase();
  if (!ALLOWED_MIME_TYPES.has(mime)) {
    throw new Error("Unsupported packet image format. Use JPEG, PNG, WebP, or HEIC.");
  }
  if (entry.size > MAX_FILE_BYTES) {
    throw new Error("Each packet image must be under 4 MB.");
  }
  const buf = await entry.arrayBuffer();
  return {
    imageBase64: Buffer.from(buf).toString("base64"),
    mimeType: mime,
  };
}

export async function POST(request: Request) {
  const limited = await enforceAiRateAndBudget(request, "compare-foods", {
    limit: 25,
    windowMs: 5 * 60 * 1000,
  });
  if (limited) return limited;

  try {
    const contentType = request.headers.get("content-type") || "";
    let foodA = "";
    let foodB = "";
    let profile: Partial<UserProfile> | null = null;
    let imageA: { imageBase64: string; mimeType: string } | undefined;
    let imageB: { imageBase64: string; mimeType: string } | undefined;

    if (contentType.includes("multipart/form-data")) {
      const fd = await request.formData();
      foodA = typeof fd.get("foodA") === "string" ? (fd.get("foodA") as string).trim() : "";
      foodB = typeof fd.get("foodB") === "string" ? (fd.get("foodB") as string).trim() : "";
      imageA = await extractUpload(fd.get("imageA"));
      imageB = await extractUpload(fd.get("imageB"));

      const profRaw = fd.get("profileJson");
      if (typeof profRaw === "string" && profRaw.trim()) {
        try {
          const parsedProf = UserProfileSchema.partial().safeParse(JSON.parse(profRaw));
          if (parsedProf.success) profile = parsedProf.data;
        } catch {
          // Ignore malformed profile JSON
        }
      }

      if (!imageA && foodA.length < 2) {
        return NextResponse.json(
          { error: "Upload Packet A photo or enter Product A name." },
          { status: 400 }
        );
      }
      if (!imageB && foodB.length < 2) {
        return NextResponse.json(
          { error: "Upload Packet B photo or enter Product B name." },
          { status: 400 }
        );
      }
    } else {
      const body = await request.json();
      const parsed = CompareRequestSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message ?? "Invalid comparison inputs." },
          { status: 400 }
        );
      }
      foodA = parsed.data.foodA;
      foodB = parsed.data.foodB;
      profile = parsed.data.profile ?? null;
    }

    const comparison = await compareFoodsWithGemini({
      foodA: foodA || "Product Packet A",
      foodB: foodB || "Product Packet B",
      imageA,
      imageB,
      profile,
    });

    return NextResponse.json({ comparison });
  } catch (error) {
    const rawMsg = error instanceof Error ? error.message : "Comparison failed.";
    let friendlyMsg = rawMsg;
    try {
      const parsedErr = JSON.parse(rawMsg);
      if (parsedErr?.error?.message) {
        friendlyMsg = String(parsedErr.error.message);
      }
    } catch {
      // Plain text message
    }
    const status = rawMsg.includes("429") ? 429 : 500;
    return NextResponse.json({ error: friendlyMsg }, { status });
  }
}
