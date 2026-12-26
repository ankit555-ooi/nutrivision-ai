import type { FoodAnalysisResult } from "@/types/nutrition";
import { resolveHealthAssessment } from "@/lib/nutrition-helpers";

export type ShareCardFormat = "story" | "square";

export interface ShareCardOptions {
  format: ShareCardFormat;
  imageUrl?: string | null;
  includePhoto: boolean;
  includeCalories: boolean;
  includeMacros: boolean;
  includeCarbsFats: boolean;
  includeItemsBreakdown: boolean;
}

export const DEFAULT_SHARE_OPTIONS: ShareCardOptions = {
  format: "story",
  imageUrl: null,
  includePhoto: true,
  includeCalories: true,
  includeMacros: true,
  includeCarbsFats: false,
  includeItemsBreakdown: false,
};

export interface LaunchVideoIdea {
  id: string;
  hook: string;
  angle: string;
  ctaPath: string;
  ctaLabel: string;
}

export const LAUNCH_REELS_IDEAS: LaunchVideoIdea[] = [
  {
    id: "thali-50",
    hook: "Can AI calculate the calories in a ₹50 Indian thali?",
    angle:
      "Show the quick snap -> editable katori & roti correction -> honest range (~600-740 kcal) instead of pretending 100% lab precision.",
    ctaPath: "/scanner?q=2%20rotis%2C%20dal%20tadka%2C%20sabzi%20%26%20rice",
    ctaLabel: "Try Thali Scan",
  },
  {
    id: "packet-sugar",
    hook: "Scan a packet: how much sugar is in one actual serving?",
    angle:
      "Contrast misleading 'per 100g' nutrition tables against per-pack/per-serving sugar & sodium plus Best Before vs Use By confirmation.",
    ctaPath: "/scanner",
    ctaLabel: "Open Label Scanner",
  },
  {
    id: "hindi-voice",
    hook: "I spoke in Hindi and AI logged my entire lunch.",
    angle:
      "Demonstrate Hinglish speech ('do roti aur ek katori dal') adjusting portions & ghee spoons in real time.",
    ctaPath: "/overview?tab=overview",
    ctaLabel: "Test Portion Editor",
  },
  {
    id: "rajma-chawal",
    hook: "Can NutriVision understand homemade rajma chawal?",
    angle:
      "Walk through My Kitchen's raw-to-cooked weight math (250g dry rajma + onion + oil -> 900g pot -> 1.5 katori eaten).",
    ctaPath: "/dashboard#my-kitchen",
    ctaLabel: "Open My Kitchen",
  },
  {
    id: "body-journey",
    hook: "Watch what happens inside the 3D nutrition viewer.",
    angle:
      "Play the 12-second NutriVision Body Journey zooming from meal to stomach absorption & muscle support with Hindi captions.",
    ctaPath: "/overview?tab=anatomy",
    ctaLabel: "Open Body Journey",
  },
];

async function loadCanvasImage(src: string): Promise<HTMLImageElement | null> {
  if (typeof window === "undefined" || !src) return null;
  return new Promise((resolve) => {
    const img = new Image();
    if (!src.startsWith("data:") && !src.startsWith("/")) {
      img.crossOrigin = "anonymous";
    }
    const timer = setTimeout(() => resolve(null), 2500);
    img.onload = () => {
      clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      clearTimeout(timer);
      resolve(null);
    };
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/**
 * Generates a branded NutriVision Meal Report Card PNG (9:16 Story or 1:1 Gym Group square).
 * Privacy-first: Never renders personal weight, allergies, health conditions, or profile details.
 */
export async function generateShareReportCardBlob(
  analysis: FoodAnalysisResult,
  opts: Partial<ShareCardOptions> = {}
): Promise<Blob | null> {
  if (typeof document === "undefined") return null;

  const merged: ShareCardOptions = { ...DEFAULT_SHARE_OPTIONS, ...opts };
  const isStory = merged.format === "story";
  const width = 1080;
  const height = isStory ? 1920 : 1080;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const health = resolveHealthAssessment(analysis);
  const photo =
    merged.includePhoto && merged.imageUrl
      ? await loadCanvasImage(merged.imageUrl)
      : null;

  // Obsidian background
  ctx.fillStyle = "#0B0D0F";
  ctx.fillRect(0, 0, width, height);

  // Subtle emerald / champagne top accent bar
  ctx.fillStyle = health.isHealthy ? "#10B981" : "#E5B869";
  ctx.fillRect(0, 0, width, 14);

  // Inner card border
  const padX = 56;
  const padTop = isStory ? 72 : 52;
  const cardW = width - padX * 2;
  const cardH = height - padTop * 2;

  ctx.fillStyle = "#12161A";
  drawRoundedRect(ctx, padX, padTop, cardW, cardH, 36);
  ctx.fill();
  ctx.strokeStyle = "#262E35";
  ctx.lineWidth = 3;
  ctx.stroke();

  // Brand + "MEAL REPORT" header
  ctx.fillStyle = "#34D399";
  ctx.font = "bold 32px sans-serif";
  ctx.fillText("NutriVision", padX + 48, padTop + 74);

  ctx.fillStyle = "#8B98A5";
  ctx.font = "bold 24px monospace";
  ctx.fillText("MEAL REPORT", width - padX - 220, padTop + 72);

  let cursorY = padTop + 114;

  // Optional Meal Photo Banner (with dark bottom vignette)
  if (photo) {
    const imgH = isStory ? 620 : 280;
    const imgW = cardW - 96;
    const imgX = padX + 48;

    ctx.save();
    drawRoundedRect(ctx, imgX, cursorY, imgW, imgH, 28);
    ctx.clip();

    const scale = Math.max(imgW / photo.width, imgH / photo.height);
    const drawW = photo.width * scale;
    const drawH = photo.height * scale;
    ctx.drawImage(
      photo,
      imgX + (imgW - drawW) / 2,
      cursorY + (imgH - drawH) / 2,
      drawW,
      drawH
    );

    const grad = ctx.createLinearGradient(0, cursorY + imgH - 160, 0, cursorY + imgH);
    grad.addColorStop(0, "rgba(18,22,26,0)");
    grad.addColorStop(1, "rgba(18,22,26,0.92)");
    ctx.fillStyle = grad;
    ctx.fillRect(imgX, cursorY + imgH - 160, imgW, 160);
    ctx.restore();

    cursorY += imgH + 46;
  } else {
    cursorY += 28;
  }

  // Dish Title (max 2 wrapped lines)
  ctx.fillStyle = "#F6F4EE";
  ctx.font = isStory ? "bold 56px Georgia, serif" : "bold 46px Georgia, serif";
  const words = analysis.primaryFood.split(" ");
  let line1 = "";
  let line2 = "";
  for (const w of words) {
    if ((line1 + " " + w).trim().length <= 24 && !line2) {
      line1 = (line1 + " " + w).trim();
    } else if ((line2 + " " + w).trim().length <= 28) {
      line2 = (line2 + " " + w).trim();
    }
  }
  ctx.fillText(line1, padX + 48, cursorY);
  cursorY += isStory ? 66 : 54;
  if (line2) {
    ctx.fillText(line2, padX + 48, cursorY);
    cursorY += isStory ? 56 : 46;
  }

  // Serving estimate subtitle
  ctx.fillStyle = "#9AA4AD";
  ctx.font = "25px sans-serif";
  ctx.fillText(
    `Estimated serving: ~${Math.round(
      analysis.estimatedServingSize.gramsEstimate
    )} g • ${analysis.identifiedFoods.length} item${analysis.identifiedFoods.length === 1 ? "" : "s"}`,
    padX + 48,
    cursorY
  );
  cursorY += isStory ? 58 : 42;

  // Big Estimated Calories Box
  if (merged.includeCalories) {
    const calBoxH = isStory ? 220 : 155;
    ctx.fillStyle = "#171C22";
    drawRoundedRect(ctx, padX + 48, cursorY, cardW - 96, calBoxH, 24);
    ctx.fill();
    ctx.strokeStyle = "#2A333B";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#F6F4EE";
    ctx.font = isStory ? "bold 104px sans-serif" : "bold 82px sans-serif";
    ctx.fillText(
      `${Math.round(analysis.macros.calories.value)}`,
      padX + 86,
      cursorY + (isStory ? 124 : 98)
    );

    ctx.fillStyle = "#34D399";
    ctx.font = "bold 28px sans-serif";
    ctx.fillText(
      `Est. kcal   (${Math.round(analysis.macros.calories.min)}–${Math.round(analysis.macros.calories.max)} range)`,
      padX + 88,
      cursorY + (isStory ? 178 : 134)
    );

    cursorY += calBoxH + 28;
  }

  // Macro Tiles (Protein & Fiber headline + optional Carbs & Fats)
  const macroList: Array<{ label: string; val: string; color: string }> = [];
  if (merged.includeMacros) {
    macroList.push(
      { label: "PROTEIN", val: `${analysis.macros.proteinGrams.value} g`, color: "#34D399" },
      { label: "FIBER", val: `${analysis.macros.fiberGrams.value} g`, color: "#E5B869" }
    );
  }
  if (merged.includeCarbsFats) {
    macroList.push(
      { label: "CARBS", val: `${analysis.macros.carbohydratesGrams.value} g`, color: "#F59E0B" },
      { label: "FATS", val: `${analysis.macros.fatGrams.value} g`, color: "#E07A5F" }
    );
  }

  if (macroList.length > 0) {
    const gap = 22;
    const tileW = (cardW - 96 - gap * (macroList.length - 1)) / macroList.length;
    const tileH = isStory ? 156 : 124;

    macroList.forEach((m, i) => {
      const x = padX + 48 + i * (tileW + gap);
      ctx.fillStyle = "#171C22";
      drawRoundedRect(ctx, x, cursorY, tileW, tileH, 20);
      ctx.fill();

      ctx.fillStyle = m.color;
      ctx.font = "bold 20px sans-serif";
      ctx.fillText(m.label, x + 24, cursorY + 46);

      ctx.fillStyle = "#F6F4EE";
      ctx.font = macroList.length > 2 ? "bold 40px sans-serif" : "bold 48px sans-serif";
      ctx.fillText(m.val, x + 24, cursorY + (isStory ? 112 : 96));
    });

    cursorY += tileH + 34;
  }

  // Optional Detected Dish Items Strip
  if (merged.includeItemsBreakdown && analysis.identifiedFoods.length > 0) {
    const itemsText = analysis.identifiedFoods
      .slice(0, 4)
      .map((f) => f.name.split("(")[0].trim())
      .join(" • ");
    ctx.fillStyle = "#CBD5E1";
    ctx.font = "23px sans-serif";
    ctx.fillText(itemsText.slice(0, 62), padX + 48, cursorY + 18);
  }

  // Privacy-Safe Footer Strip
  const footerY = height - padTop - 64;
  ctx.fillStyle = "#7D8892";
  ctx.font = "22px sans-serif";
  ctx.fillText(
    "Estimated nutrition · Scan yours free (no personal profile shared)",
    padX + 48,
    footerY - 38
  );

  ctx.fillStyle = "#34D399";
  ctx.font = "bold 26px monospace";
  ctx.fillText("nutrilens-ai-sepia.vercel.app", padX + 48, footerY + 4);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/png");
  });
}

export async function generateShareReportCardDataUrl(
  analysis: FoodAnalysisResult,
  opts: Partial<ShareCardOptions> = {}
): Promise<string | null> {
  const blob = await generateShareReportCardBlob(analysis, opts);
  if (!blob) return null;
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () =>
      resolve(typeof reader.result === "string" ? reader.result : null);
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(blob);
  });
}

export async function shareOrDownloadMealCard(
  analysis: FoodAnalysisResult,
  opts: Partial<ShareCardOptions> = {}
): Promise<"shared" | "downloaded" | "failed"> {
  const blob = await generateShareReportCardBlob(analysis, opts);
  if (!blob) return "failed";

  const safeSlug = analysis.primaryFood
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 32);
  const suffix = (opts.format ?? "story") === "story" ? "story" : "square";
  const fileName = `nutrivision-${safeSlug || "meal"}-${suffix}.png`;
  const file = new File([blob], fileName, { type: "image/png" });

  if (
    typeof navigator !== "undefined" &&
    navigator.canShare &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({
        title: `${analysis.primaryFood} — NutriVision Meal Report`,
        text: `Estimated meal breakdown on NutriVision: ~${Math.round(
          analysis.macros.calories.value
        )} kcal · ${analysis.macros.proteinGrams.value}g Protein · ${analysis.macros.fiberGrams.value}g Fiber. Scan yours: https://nutrilens-ai-sepia.vercel.app`,
        files: [file],
      });
      return "shared";
    } catch {
      // User cancelled or fallback to PNG download
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  return "downloaded";
}
