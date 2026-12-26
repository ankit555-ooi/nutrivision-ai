"use client";

import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { FoodAnalysisResult, UserProfile } from "@/types/nutrition";

const MACRO_COLORS = ["#E07A5F", "#D99B66", "#E5B869"];

export function MacroDistributionCharts({
  analysis,
  profile,
}: {
  analysis: FoodAnalysisResult;
  profile?: Partial<UserProfile> | null;
}) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    queueMicrotask(() => setMounted(true));
  }, []);

  const proteinCals = Math.round(analysis.macros.proteinGrams.value * 4);
  const carbsCals = Math.round(analysis.macros.carbohydratesGrams.value * 4);
  const fatCals = Math.round(analysis.macros.fatGrams.value * 9);

  const pieData = [
    { name: "Protein (kcal)", value: proteinCals, grams: analysis.macros.proteinGrams.value },
    { name: "Carbs (kcal)", value: carbsCals, grams: analysis.macros.carbohydratesGrams.value },
    { name: "Fats (kcal)", value: fatCals, grams: analysis.macros.fatGrams.value },
  ];

  const barData = [
    {
      nutrient: "Protein (g)",
      meal: analysis.macros.proteinGrams.value,
      dailyTarget: profile?.daily_protein_target ?? 120,
    },
    {
      nutrient: "Carbs (g)",
      meal: analysis.macros.carbohydratesGrams.value,
      dailyTarget: profile?.daily_carbs_target ?? 240,
    },
    {
      nutrient: "Fat (g)",
      meal: analysis.macros.fatGrams.value,
      dailyTarget: profile?.daily_fat_target ?? 70,
    },
    {
      nutrient: "Fiber (g)",
      meal: analysis.macros.fiberGrams.value,
      dailyTarget: profile?.daily_fiber_target ?? 30,
    },
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Donut Chart */}
      <div className="nv-card p-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-[var(--nv-ink)]">
              Caloric Energy Split
            </h3>
            <p className="text-xs text-[var(--nv-ink-muted)]">
              Estimated kcal contribution by macronutrient
            </p>
          </div>
          <span className="nv-pill px-3 py-1 font-mono text-xs font-bold">
            ~{analysis.macros.calories.value} kcal
          </span>
        </div>

        <div className="mt-4 h-64 w-full">
          {mounted && (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={58}
                  outerRadius={88}
                  paddingAngle={3}
                >
                  {pieData.map((entry, idx) => (
                    <Cell
                      key={entry.name}
                      fill={MACRO_COLORS[idx % MACRO_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value, _name, item) => [
                    `${value} kcal (${item?.payload?.grams ?? 0} g)`,
                    item?.payload?.name ?? "Macro",
                  ]}
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid var(--nv-border)",
                    backgroundColor: "var(--nv-surface)",
                    color: "var(--nv-ink)",
                    fontSize: "12px",
                  }}
                />
                <Legend
                  wrapperStyle={{ fontSize: "12px" }}
                  formatter={(value) => (
                    <span style={{ color: "var(--nv-ink)" }}>{value}</span>
                  )}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Bar Chart vs Daily Target */}
      <div className="nv-card p-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-[var(--nv-ink)]">
              Meal Macros vs. Daily Target
            </h3>
            <p className="text-xs text-[var(--nv-ink-muted)]">
              Comparison against {profile?.daily_calorie_target ?? 2100} kcal daily plan
            </p>
          </div>
        </div>

        <div className="mt-4 h-64 w-full">
          {mounted && (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--nv-border)" />
                <XAxis dataKey="nutrient" tick={{ fontSize: 11, fill: "var(--nv-ink-muted)" }} />
                <YAxis tick={{ fontSize: 11, fill: "var(--nv-ink-muted)" }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid var(--nv-border)",
                    backgroundColor: "var(--nv-surface)",
                    color: "var(--nv-ink)",
                    fontSize: "12px",
                  }}
                />
                <Legend
                  wrapperStyle={{ fontSize: "12px" }}
                  formatter={(value) => (
                    <span style={{ color: "var(--nv-ink)" }}>{value}</span>
                  )}
                />
                <Bar dataKey="meal" name="This Meal (est.)" fill="#E07A5F" radius={[6, 6, 0, 0]} />
                <Bar dataKey="dailyTarget" name="Daily Target" fill="#E5B869" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}

export function WeeklyTrendsChart({
  data,
}: {
  data: Array<{ dateLabel: string; calories: number; protein: number }>;
}) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    queueMicrotask(() => setMounted(true));
  }, []);

  return (
    <div className="h-64 w-full">
      {mounted && (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 10, right: 10, left: -14, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--nv-border)" />
            <XAxis dataKey="dateLabel" tick={{ fontSize: 11, fill: "var(--nv-ink-muted)" }} />
            <YAxis tick={{ fontSize: 11, fill: "var(--nv-ink-muted)" }} />
            <Tooltip
              contentStyle={{
                borderRadius: "12px",
                border: "1px solid var(--nv-border)",
                backgroundColor: "var(--nv-surface)",
                color: "var(--nv-ink)",
                fontSize: "12px",
              }}
            />
            <Legend
              wrapperStyle={{ fontSize: "12px" }}
              formatter={(value) => (
                <span style={{ color: "var(--nv-ink)" }}>{value}</span>
              )}
            />
            <Bar dataKey="calories" name="Calories (kcal)" fill="#E5B869" radius={[6, 6, 0, 0]} />
            <Bar dataKey="protein" name="Protein (g)" fill="#E07A5F" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
