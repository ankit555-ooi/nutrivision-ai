/**
 * Normalizes a Supabase URL, automatically converting a pasted Supabase Dashboard URL
 * (e.g. https://supabase.com/dashboard/project/<ref>/...) into https://<ref>.supabase.co.
 */
export function normalizeSupabaseUrl(rawUrl: string | undefined | null): string {
  const trimmed = (rawUrl ?? "").trim();
  if (!trimmed) return "";

  const dashboardMatch = trimmed.match(
    /^https?:\/\/(?:app\.)?supabase\.com\/dashboard\/project\/([a-z0-9]+)/i
  );
  if (dashboardMatch?.[1]) {
    return `https://${dashboardMatch[1]}.supabase.co`;
  }

  return trimmed.replace(/\/+$/, "");
}

export function getSupabaseConfig(): {
  url: string;
  key: string;
  isConfigured: boolean;
} {
  const url = normalizeSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const key = (
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    ""
  ).trim();

  const isPlaceholder =
    !url ||
    !key ||
    url.includes("your-project-ref") ||
    key.includes("your_supabase");

  return {
    url,
    key,
    isConfigured: Boolean(!isPlaceholder && url.startsWith("http")),
  };
}
