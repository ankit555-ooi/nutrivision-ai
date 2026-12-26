"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseConfig } from "./config";

let browserClient: SupabaseClient | null = null;

/**
 * Returns a singleton Supabase browser client, or null when Supabase env vars are not configured.
 */
export function getSupabaseBrowserClient(): SupabaseClient | null {
  const { url, key, isConfigured } = getSupabaseConfig();
  if (!isConfigured) return null;

  if (!browserClient) {
    browserClient = createBrowserClient(url, key);
  }
  return browserClient;
}
