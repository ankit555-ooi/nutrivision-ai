import { NextResponse } from "next/server";
import { z } from "zod";
import { enforceRateLimit } from "@/lib/server/rate-limit";

const FeedbackSchema = z.object({
  rating: z.number().int().min(1).max(5),
  category: z.enum([
    "Overall",
    "AI Scanner",
    "3D Anatomy",
    "UI / Design",
    "Indian Meals",
  ]),
  name: z.string().trim().max(80).optional().default(""),
  roleOrCity: z.string().trim().max(80).optional().default(""),
  message: z
    .string()
    .trim()
    .min(3, "Please enter a brief feedback comment (at least 3 characters).")
    .max(600),
});

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, "feedback", {
    limit: 15,
    windowMs: 10 * 60 * 1000,
  });
  if (limited) return limited;

  try {
    const body = await request.json();
    const parsed = FeedbackSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid feedback submission." },
        { status: 400 }
      );
    }

    const entry = {
      id: crypto.randomUUID(),
      rating: parsed.data.rating,
      category: parsed.data.category,
      name: parsed.data.name || "Exhibition Visitor",
      roleOrCity: parsed.data.roleOrCity || "Guest",
      message: parsed.data.message,
      createdAt: new Date().toISOString(),
    };

    return NextResponse.json({ ok: true, entry });
  } catch {
    return NextResponse.json(
      { error: "Unable to process feedback right now." },
      { status: 400 }
    );
  }
}
