import { NextResponse } from "next/server";

export const maxDuration = 60;
import { z } from "zod";
import { generateFoodChatReply } from "@/lib/server/gemini";
import { enforceAiRateAndBudget } from "@/lib/server/rate-limit";
import {
  FoodAnalysisSchema,
  UserProfileSchema,
} from "@/types/nutrition";

const ChatRequestSchema = z.object({
  message: z.string().trim().min(1).max(2000),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string(),
      })
    )
    .optional()
    .default([]),
  profile: UserProfileSchema.partial().optional().nullable(),
  analysisContext: FoodAnalysisSchema.optional().nullable(),
  language: z.enum(["en", "hi"]).optional().default("en"),
});

export async function POST(request: Request) {
  const limited = await enforceAiRateAndBudget(request, "food-chat", {
    limit: 40,
    windowMs: 5 * 60 * 1000,
  });
  if (limited) return limited;

  try {
    const body = await request.json();
    const parsed = ChatRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid chat request." },
        { status: 400 }
      );
    }

    const { message, history, profile, analysisContext, language } = parsed.data;

    const reply = await generateFoodChatReply({
      message,
      history,
      profile: profile ?? null,
      selectedAnalysis: analysisContext ?? null,
      language,
    });

    return NextResponse.json({ reply });
  } catch (error) {
    const rawMsg =
      error instanceof Error ? error.message : "Failed to generate chat response.";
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
