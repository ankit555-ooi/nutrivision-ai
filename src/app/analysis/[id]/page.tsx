"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Loader2 } from "lucide-react";
import {
  loadFoodScanById,
  loadUserProfile,
  type CloudAwareScan,
} from "@/lib/data-store";
import { DEMO_FOOD_ANALYSIS, DEMO_PROFILE } from "@/lib/demo-data";
import type { UserProfile } from "@/types/nutrition";
import { FoodAnalysisDashboard } from "@/components/food-analysis-dashboard";
import { EmptyState } from "@/components/ui/primitives";

function AnalysisDetailInner() {
  const params = useParams<{ id: string }>();
  const scanId = params?.id;

  const [loading, setLoading] = useState(true);
  const [scan, setScan] = useState<CloudAwareScan | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);

  useEffect(() => {
    const load = async () => {
      if (scanId && scanId !== "demo") {
        const [foundScan, profRes] = await Promise.all([
          loadFoodScanById(scanId),
          loadUserProfile(),
        ]);
        setScan(foundScan);
        setProfile(profRes.profile);
      } else if (scanId === "demo") {
        setProfile(DEMO_PROFILE);
      }
      setLoading(false);
    };
    load();
  }, [scanId]);

  if (loading) {
    return (
      <div className="flex justify-center py-24">
        <Loader2 className="h-8 w-8 animate-spin text-[var(--nv-gold)]" />
      </div>
    );
  }

  if (scanId === "demo") {
    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
        <Link
          href="/history"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--nv-ink-muted)] hover:text-[var(--nv-ink)]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Scan History
        </Link>
        <FoodAnalysisDashboard
          initialAnalysis={DEMO_FOOD_ANALYSIS}
          profile={profile}
          imageUrl="/demo/paneer-thali.jpg"
          isDemo
        />
      </div>
    );
  }

  if (!scan) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          icon={<ArrowLeft className="h-6 w-6" />}
          title="Analysis not found"
          description="This food scan is no longer in your local history. Scan a new meal to generate an updated report."
          action={
            <Link
              href="/scanner"
              className="rounded-xl bg-[#B6842D] px-4 py-2 text-xs font-semibold text-white dark:bg-[#E5B869] dark:text-[#0B0B0D]"
            >
              Go to AI Scanner
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <Link
        href="/history"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--nv-ink-muted)] hover:text-[var(--nv-ink)]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Scan History
      </Link>

      <FoodAnalysisDashboard
        initialAnalysis={scan.analysis}
        profile={profile}
        scanId={scan.id}
        imageUrl={scan.image_data_url}
      />
    </div>
  );
}

export default function AnalysisDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center py-24">
          <Loader2 className="h-7 w-7 animate-spin text-[var(--nv-gold)]" />
        </div>
      }
    >
      <AnalysisDetailInner />
    </Suspense>
  );
}
