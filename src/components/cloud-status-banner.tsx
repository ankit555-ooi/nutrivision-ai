"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Check,
  Cloud,
  CloudOff,
  Copy,
  Database,
  LogIn,
  RefreshCw,
} from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { syncLocalWorkspaceToCloud } from "@/lib/data-store";

export function CloudStatusBanner({
  onSynced,
  compact = false,
}: {
  onSynced?: () => void;
  compact?: boolean;
}) {
  const { user, loading, supabaseConfigured, status, refreshStatus } = useAuth();
  const [mounted, setMounted] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState<string | null>(null);
  const [copiedSql, setCopiedSql] = useState(false);

  useEffect(() => {
    queueMicrotask(() => setMounted(true));
  }, []);

  if (!mounted || loading || !supabaseConfigured) return null;

  const handleCopySql = async () => {
    try {
      const res = await fetch("/api/schema-sql");
      const sql = await res.text();
      await navigator.clipboard.writeText(sql);
      setCopiedSql(true);
      setTimeout(() => setCopiedSql(false), 3000);
    } catch {
      // Ignore clipboard permission failure
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    setSyncMsg(null);
    const res = await syncLocalWorkspaceToCloud();
    setSyncing(false);
    await refreshStatus();
    if (res.schemaMissing) {
      setSyncMsg(
        "Database tables not found yet. Run supabase/schema.sql in your Supabase SQL Editor first."
      );
      return;
    }
    if (res.error) {
      setSyncMsg(res.error);
      return;
    }
    setSyncMsg(
      `Synced ${res.syncedScans} scan(s), ${res.syncedSavedFoods} saved item(s)${res.syncedProfile ? ", and profile" : ""} to Supabase.`
    );
    onSynced?.();
  };

  // Signed in, but Supabase tables haven't been created via schema.sql yet
  if (user && status && !status.supabaseSchemaReady) {
    return (
      <div className="nv-card flex flex-wrap items-center justify-between gap-4 border-amber-400/50 bg-[var(--nv-warning-bg)]/70 p-4 text-xs">
        <div className="flex items-start gap-3">
          <Database className="mt-0.5 h-5 w-5 shrink-0 text-[var(--nv-warning-ink)]" />
          <div>
            <div className="font-bold text-[var(--nv-warning-ink)]">
              Supabase Auth Connected — Initialize Database Schema
            </div>
            <p className="mt-0.5 text-[var(--nv-ink-muted)]">
              Signed in as <strong>{user.email}</strong> on{" "}
              <code className="font-mono">{status.supabaseHost}</code>. Run{" "}
              <code className="font-mono">supabase/schema.sql</code> in the
              Supabase SQL Editor to enable cloud tables &amp; food image storage.
              Your data safely stays in browser storage until then.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopySql}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#B6842D] px-3 py-2 text-xs font-semibold text-white hover:bg-[#9E7122] dark:bg-[#E5B869] dark:text-[#0B0B0D] dark:hover:bg-[#ECC67F]"
          >
            {copiedSql ? (
              <>
                <Check className="h-3.5 w-3.5" />
                SQL Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy schema.sql
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => refreshStatus()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface)] px-3 py-2 text-xs font-semibold text-[var(--nv-ink)] hover:bg-[var(--nv-surface-muted)]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Re-check
          </button>
        </div>
      </div>
    );
  }

  // Signed in & schema ready
  if (user) {
    if (compact && !syncMsg) return null;
    return (
      <div className="nv-card flex flex-wrap items-center justify-between gap-3 border-[var(--nv-gold)]/30 bg-[var(--nv-gold-soft)]/50 px-4 py-3 text-xs">
        <div className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#B6842D] text-white dark:bg-[#E5B869] dark:text-[#0B0B0D]">
            <Cloud className="h-4 w-4" />
          </span>
          <div>
            <span className="font-bold text-[var(--nv-ink)]">
              Cloud Sync Active
            </span>{" "}
            <span className="text-[var(--nv-ink-muted)]">
              • {user.email}
              {status?.supabaseHost ? ` (${status.supabaseHost})` : ""}
            </span>
            {syncMsg && (
              <div className="mt-0.5 font-medium text-[var(--nv-gold)]">
                {syncMsg}
              </div>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={handleSync}
          disabled={syncing}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--nv-border)] bg-[var(--nv-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--nv-ink)] hover:bg-[var(--nv-surface-muted)] disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
          {syncing ? "Syncing…" : "Push Local Data to Cloud"}
        </button>
      </div>
    );
  }

  // Guest / local mode
  return (
    <div className="nv-card flex flex-wrap items-center justify-between gap-3 bg-[var(--nv-surface)] px-4 py-3 text-xs">
      <div className="flex items-center gap-2.5">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--nv-surface-muted)] text-[var(--nv-ink-muted)]">
          <CloudOff className="h-4 w-4" />
        </span>
        <div>
          <span className="font-bold text-[var(--nv-ink)]">
            Local Browser Mode
          </span>{" "}
          <span className="text-[var(--nv-ink-muted)]">
            — Scans &amp; profile are saved on this device. Sign in to sync with
            Supabase cloud storage.
          </span>
        </div>
      </div>
      <Link
        href="/auth"
        className="inline-flex items-center gap-1.5 rounded-xl bg-[#B6842D] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#9E7122] dark:bg-[#E5B869] dark:text-[#0B0B0D] dark:hover:bg-[#ECC67F]"
      >
        <LogIn className="h-3.5 w-3.5" />
        Sign In / Sync
      </Link>
    </div>
  );
}
