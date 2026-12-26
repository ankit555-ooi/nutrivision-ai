import type { FoodAnalysisResult } from "@/types/nutrition";
import { resolveHealthAssessment } from "@/lib/nutrition-helpers";

/**
 * Renders a crisp high-resolution NutriVision Meal Report Card PNG for WhatsApp/Instagram sharing.
 */
export async function generateShareReportCardBlob(
  analysis: FoodAnalysisResult
): Promise<Blob | null> {
  if (typeof document === "undefined") return null;

  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1080;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const health = resolveHealthAssessment(analysis);

  // Obsidian background
  ctx.fillStyle = "#0B0D0F";
  ctx.fillRect(0, 0, 1080, 1080);

  // Subtle top emerald accent bar
  ctx.fillStyle = health.isHealthy ? "#10B981" : "#E07A5F";
  ctx.fillRect(0, 0, 1080, 12);

  // Outer card frame
  ctx.strokeStyle = "#242A2E";
  ctx.lineWidth = 3;
  ctx.strokeRect(48, 56, 984, 968);

  // Brand header
  ctx.fillStyle = "#10B981";
  ctx.font = "bold 28px sans-serif";
  ctx.fillText("NUTRIVISION • FOOD & 3D HEALTH REPORT", 92, 128);

  // Health Pill
  const scoreBg = health.isHealthy ? "rgba(16,185,129,0.18)" : "rgba(239,68,68,0.18)";
  const scoreFg = health.isHealthy ? "#34D399" : "#F87171";
  ctx.fillStyle = scoreBg;
  ctx.fillRect(92, 162, 340, 56);
  ctx.fillStyle = scoreFg;
  ctx.font = "bold 28px sans-serif";
  ctx.fillText(
    `${health.isHealthy ? "HEALTHY CHOICE" : "LIMIT INTAKE"} • ${health.healthPercentage}%`,
    114,
    200
  );

  // Dish Title (wrap max 2 lines)
  ctx.fillStyle = "#F6F4EE";
  ctx.font = "bold 50px Georgia, serif";
  const words = analysis.primaryFood.split(" ");
  let line1 = "";
  let line2 = "";
  for (const w of words) {
    if ((line1 + " " + w).trim().length <= 28 && !line2) {
      line1 = (line1 + " " + w).trim();
    } else if ((line2 + " " + w).trim().length <= 32) {
      line2 = (line2 + " " + w).trim();
    }
  }
  ctx.fillText(line1, 92, 292);
  if (line2) ctx.fillText(line2, 92, 354);

  // Serving & DB Tag
  ctx.fillStyle = "#9AA4AD";
  ctx.font = "24px sans-serif";
  ctx.fillText(
    `Serving: ${analysis.estimatedServingSize.description} (~${Math.round(
      analysis.estimatedServingSize.gramsEstimate
    )} g)`,
    92,
    line2 ? 410 : 356
  );

  // Big Calorie Hero Box
  ctx.fillStyle = "#14181C";
  ctx.fillRect(92, 446, 896, 178);
  ctx.strokeStyle = "#262D33";
  ctx.strokeRect(92, 446, 896, 178);

  ctx.fillStyle = "#F6F4EE";
  ctx.font = "bold 92px sans-serif";
  ctx.fillText(`${Math.round(analysis.macros.calories.value)} kcal`, 128, 558);

  ctx.fillStyle = "#E5B869";
  ctx.font = "26px monospace";
  ctx.fillText(
    `Range: ${Math.round(analysis.macros.calories.min)}–${Math.round(
      analysis.macros.calories.max
    )} kcal`,
    132,
    598
  );

  // 4 Macro Tiles
  const macros = [
    { label: "PROTEIN", val: `${analysis.macros.proteinGrams.value}g`, color: "#E07A5F" },
    { label: "CARBS", val: `${analysis.macros.carbohydratesGrams.value}g`, color: "#D99B66" },
    { label: "FATS", val: `${analysis.macros.fatGrams.value}g`, color: "#E5B869" },
    { label: "FIBER", val: `${analysis.macros.fiberGrams.value}g`, color: "#34D399" },
  ];
  macros.forEach((m, idx) => {
    const x = 92 + idx * 230;
    const y = 656;
    ctx.fillStyle = "#14181C";
    ctx.fillRect(x, y, 206, 150);
    ctx.fillStyle = m.color;
    ctx.font = "bold 20px sans-serif";
    ctx.fillText(m.label, x + 22, y + 48);
    ctx.fillStyle = "#F6F4EE";
    ctx.font = "bold 46px sans-serif";
    ctx.fillText(m.val, x + 22, y + 114);
  });

  // Summary / Disclaimer Footer
  ctx.fillStyle = "#C6CDD4";
  ctx.font = "24px sans-serif";
  ctx.fillText(health.verdictSummary.slice(0, 68), 92, 868);

  ctx.fillStyle = "#7D8892";
  ctx.font = "20px sans-serif";
  ctx.fillText(
    `Educational estimate (${analysis.nutritionDbVersion || "IFCT-2017 / NIN v1.0"}) — not medical advice.`,
    92,
    928
  );
  ctx.fillStyle = "#10B981";
  ctx.font = "bold 22px monospace";
  ctx.fillText("nutrilens-ai-sepia.vercel.app", 92, 976);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/png");
  });
}

export async function shareOrDownloadMealCard(
  analysis: FoodAnalysisResult
): Promise<"shared" | "downloaded" | "failed"> {
  const blob = await generateShareReportCardBlob(analysis);
  if (!blob) return "failed";

  const safeSlug = analysis.primaryFood
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 32);
  const fileName = `nutrivision-${safeSlug || "meal"}.png`;
  const file = new File([blob], fileName, { type: "image/png" });

  if (
    typeof navigator !== "undefined" &&
    navigator.canShare &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({
        title: `${analysis.primaryFood} — NutriVision Report`,
        text: `Checked my meal on NutriVision: ${Math.round(
          analysis.macros.calories.value
        )} kcal (${analysis.macros.proteinGrams.value}g protein).`,
        files: [file],
      });
      return "shared";
    } catch {
      // User cancelled or Web Share fallback -> trigger PNG download below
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
