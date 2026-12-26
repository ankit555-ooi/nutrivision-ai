import type { SupabaseClient } from "@supabase/supabase-js";
import {
  addStoredSavedFood,
  addStoredScan,
  DEFAULT_PROFILE,
  deleteStoredSavedFood,
  deleteStoredScan,
  getStoredProfile,
  getStoredSavedFoods,
  getStoredScans,
  saveStoredProfile,
  type StoredFoodScan,
  type StoredSavedFood,
} from "@/lib/local-store";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type {
  FoodAnalysisResult,
  MealType,
  UserProfile,
} from "@/types/nutrition";

const CHAT_SESSIONS_KEY = "nutrivision_chat_sessions_v1";

export interface StoredChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
}

export interface StoredChatSession {
  id: string;
  scan_id: string | null;
  title: string;
  created_at: string;
  updated_at: string;
  messages: StoredChatMessage[];
}

export interface CloudAwareScan extends StoredFoodScan {
  source: "cloud" | "local";
  image_path?: string | null;
  user_corrected_grams?: number | null;
}

export interface CloudAwareSavedFood extends StoredSavedFood {
  source: "cloud" | "local";
  notes?: string;
}

export function getLocalDateKey(input: Date | string = new Date()): string {
  const d = typeof input === "string" ? new Date(input) : input;
  if (Number.isNaN(d.getTime())) return "";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function isMissingSchemaError(err: { code?: string; message?: string } | null): boolean {
  if (!err) return false;
  const code = err.code ?? "";
  const msg = (err.message ?? "").toLowerCase();
  return (
    code === "PGRST205" ||
    code === "42P01" ||
    msg.includes("schema cache") ||
    msg.includes("does not exist")
  );
}

function isValidUuid(id: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    id
  );
}

async function getActiveCloudSession(): Promise<{
  supabase: SupabaseClient;
  userId: string;
} | null> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return { supabase, userId: data.user.id };
}

function dataUrlToBlob(dataUrl: string): { blob: Blob; ext: string; mime: string } | null {
  try {
    const [header, base64] = dataUrl.split(",");
    if (!header || !base64) return null;
    const mimeMatch = header.match(/data:([^;]+);/);
    const mime = mimeMatch?.[1] || "image/jpeg";
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const ext = mime.includes("png") ? "png" : mime.includes("webp") ? "webp" : "jpg";
    return { blob: new Blob([bytes], { type: mime }), ext, mime };
  } catch {
    return null;
  }
}

// ============================================================================
// PROFILE
// ============================================================================
export async function loadUserProfile(): Promise<{
  profile: UserProfile;
  source: "cloud" | "local";
  schemaMissing?: boolean;
}> {
  const localProfile = getStoredProfile();
  const ctx = await getActiveCloudSession();
  if (!ctx) {
    return { profile: localProfile, source: "local" };
  }

  const { data, error } = await ctx.supabase
    .from("profiles")
    .select("*")
    .eq("id", ctx.userId)
    .maybeSingle();

  if (error) {
    if (isMissingSchemaError(error)) {
      return { profile: localProfile, source: "local", schemaMissing: true };
    }
    return { profile: localProfile, source: "local" };
  }

  if (!data) {
    return { profile: { ...DEFAULT_PROFILE, id: ctx.userId }, source: "cloud" };
  }

  const merged: UserProfile = {
    ...DEFAULT_PROFILE,
    id: data.id,
    full_name: data.full_name ?? "",
    age: data.age ?? null,
    height_cm: data.height_cm !== null ? Number(data.height_cm) : null,
    weight_kg: data.weight_kg !== null ? Number(data.weight_kg) : null,
    gender: data.gender ?? "",
    activity_level: data.activity_level ?? "moderate",
    sports_category: data.sports_category ?? "",
    fitness_goal: data.fitness_goal ?? "general_fitness",
    dietary_preferences: Array.isArray(data.dietary_preferences)
      ? data.dietary_preferences
      : [],
    food_allergies: Array.isArray(data.food_allergies)
      ? data.food_allergies
      : [],
    dietary_restrictions: Array.isArray(data.dietary_restrictions)
      ? data.dietary_restrictions
      : [],
    additional_notes: data.additional_notes ?? "",
    daily_calorie_target: data.daily_calorie_target ?? 2100,
    daily_protein_target: data.daily_protein_target ?? 120,
    daily_carbs_target: data.daily_carbs_target ?? 240,
    daily_fat_target: data.daily_fat_target ?? 70,
    daily_fiber_target: data.daily_fiber_target ?? 30,
  };

  saveStoredProfile(merged);
  return { profile: merged, source: "cloud" };
}

export async function saveUserProfile(profile: UserProfile): Promise<{
  ok: boolean;
  source: "cloud" | "local";
  schemaMissing?: boolean;
  error?: string;
}> {
  const localOk = saveStoredProfile(profile);
  const ctx = await getActiveCloudSession();
  if (!ctx) {
    return { ok: localOk, source: "local" };
  }

  const payload = {
    id: ctx.userId,
    full_name: profile.full_name,
    age: profile.age ?? null,
    height_cm: profile.height_cm ?? null,
    weight_kg: profile.weight_kg ?? null,
    gender: profile.gender || null,
    activity_level: profile.activity_level,
    sports_category: profile.sports_category,
    fitness_goal: profile.fitness_goal,
    dietary_preferences: profile.dietary_preferences,
    food_allergies: profile.food_allergies,
    dietary_restrictions: profile.dietary_restrictions,
    additional_notes: profile.additional_notes,
    daily_calorie_target: profile.daily_calorie_target,
    daily_protein_target: profile.daily_protein_target,
    daily_carbs_target: profile.daily_carbs_target,
    daily_fat_target: profile.daily_fat_target,
    daily_fiber_target: profile.daily_fiber_target,
  };

  const { error } = await ctx.supabase
    .from("profiles")
    .upsert(payload, { onConflict: "id" });

  if (error) {
    if (isMissingSchemaError(error)) {
      return {
        ok: localOk,
        source: "local",
        schemaMissing: true,
      };
    }
    return { ok: false, source: "cloud", error: error.message };
  }

  return { ok: true, source: "cloud" };
}

// ============================================================================
// FOOD SCANS
// ============================================================================
export async function loadFoodScans(): Promise<{
  scans: CloudAwareScan[];
  source: "cloud" | "local";
  schemaMissing?: boolean;
}> {
  const localScans: CloudAwareScan[] = getStoredScans().map((s) => ({
    ...s,
    source: "local",
  }));

  const ctx = await getActiveCloudSession();
  if (!ctx) {
    return { scans: localScans, source: "local" };
  }

  const { data, error } = await ctx.supabase
    .from("food_scans")
    .select(
      `
      id,
      user_id,
      image_path,
      image_mime_type,
      primary_food,
      serving_description,
      serving_grams_estimate,
      confidence_score,
      user_corrected_food,
      user_corrected_grams,
      meal_type,
      consumed_at,
      created_at,
      nutrition_analyses (
        analysis_json
      )
    `
    )
    .eq("user_id", ctx.userId)
    .order("created_at", { ascending: false })
    .limit(60);

  if (error) {
    if (isMissingSchemaError(error)) {
      return { scans: localScans, source: "local", schemaMissing: true };
    }
    return { scans: localScans, source: "local" };
  }

  const imagePaths = (data ?? [])
    .map((r) => r.image_path as string | null)
    .filter((p): p is string => Boolean(p));

  const signedMap = new Map<string, string>();
  if (imagePaths.length > 0) {
    const { data: signedList } = await ctx.supabase.storage
      .from("food-images")
      .createSignedUrls(imagePaths, 3600);
    if (Array.isArray(signedList)) {
      for (const item of signedList) {
        if (item.path && item.signedUrl) {
          signedMap.set(item.path, item.signedUrl);
        }
      }
    }
  }

  const cloudScans: CloudAwareScan[] = [];
  for (const row of data ?? []) {
    const rel = Array.isArray(row.nutrition_analyses)
      ? row.nutrition_analyses[0]
      : row.nutrition_analyses;
    const analysis = (rel as { analysis_json?: FoodAnalysisResult } | null)
      ?.analysis_json;
    if (!analysis) continue;

    cloudScans.push({
      id: row.id,
      primary_food: row.user_corrected_food || row.primary_food,
      serving_description: row.serving_description,
      serving_grams_estimate: Number(
        row.user_corrected_grams ?? row.serving_grams_estimate ?? 0
      ),
      confidence_score: Number(row.confidence_score ?? 0),
      meal_type: (row.meal_type || "unspecified") as MealType,
      image_data_url: row.image_path
        ? (signedMap.get(row.image_path) ?? null)
        : null,
      image_path: row.image_path,
      user_corrected_grams:
        row.user_corrected_grams !== null
          ? Number(row.user_corrected_grams)
          : null,
      created_at: row.created_at,
      analysis,
      source: "cloud",
    });
  }

  return { scans: cloudScans, source: "cloud" };
}

export async function loadFoodScanById(
  id: string
): Promise<CloudAwareScan | null> {
  const local = getStoredScans().find((s) => s.id === id);
  const ctx = await getActiveCloudSession();
  if (!ctx || !isValidUuid(id)) {
    return local ? { ...local, source: "local" } : null;
  }

  const { data, error } = await ctx.supabase
    .from("food_scans")
    .select(
      `
      id,
      image_path,
      primary_food,
      serving_description,
      serving_grams_estimate,
      confidence_score,
      user_corrected_food,
      user_corrected_grams,
      meal_type,
      created_at,
      nutrition_analyses (
        analysis_json
      )
    `
    )
    .eq("id", id)
    .eq("user_id", ctx.userId)
    .maybeSingle();

  if (error || !data) {
    return local ? { ...local, source: "local" } : null;
  }

  const rel = Array.isArray(data.nutrition_analyses)
    ? data.nutrition_analyses[0]
    : data.nutrition_analyses;
  const analysis = (rel as { analysis_json?: FoodAnalysisResult } | null)
    ?.analysis_json;
  if (!analysis) {
    return local ? { ...local, source: "local" } : null;
  }

  let signedUrl: string | null = local?.image_data_url ?? null;
  if (data.image_path) {
    const { data: signed } = await ctx.supabase.storage
      .from("food-images")
      .createSignedUrl(data.image_path, 3600);
    if (signed?.signedUrl) signedUrl = signed.signedUrl;
  }

  return {
    id: data.id,
    primary_food: data.user_corrected_food || data.primary_food,
    serving_description: data.serving_description,
    serving_grams_estimate: Number(
      data.user_corrected_grams ?? data.serving_grams_estimate ?? 0
    ),
    confidence_score: Number(data.confidence_score ?? 0),
    meal_type: (data.meal_type || "unspecified") as MealType,
    image_data_url: signedUrl,
    image_path: data.image_path,
    user_corrected_grams:
      data.user_corrected_grams !== null
        ? Number(data.user_corrected_grams)
        : null,
    created_at: data.created_at,
    analysis,
    source: "cloud",
  };
}

export async function saveFoodScan(opts: {
  id?: string;
  analysis: FoodAnalysisResult;
  mealType: MealType;
  thumbnailDataUrl: string | null;
  uploadFile?: File | null;
  modelUsed?: string;
  createdAt?: string;
}): Promise<{
  id: string;
  savedLocally: boolean;
  savedToCloud: boolean;
  schemaMissing?: boolean;
}> {
  const id = opts.id && isValidUuid(opts.id) ? opts.id : crypto.randomUUID();
  const createdAt = opts.createdAt ?? new Date().toISOString();

  const localRecord: StoredFoodScan = {
    id,
    primary_food: opts.analysis.primaryFood,
    serving_description: opts.analysis.estimatedServingSize.description,
    serving_grams_estimate: opts.analysis.estimatedServingSize.gramsEstimate,
    confidence_score: Math.round(
      opts.analysis.scientificExplanation.overallConfidence
    ),
    meal_type: opts.mealType,
    image_data_url: opts.thumbnailDataUrl,
    created_at: createdAt,
    analysis: opts.analysis,
  };
  const savedLocally = addStoredScan(localRecord);

  const ctx = await getActiveCloudSession();
  if (!ctx) {
    return { id, savedLocally, savedToCloud: false };
  }

  let imagePath: string | null = null;
  let imageMime: string | null = null;

  try {
    if (opts.uploadFile) {
      const ext =
        opts.uploadFile.type.includes("png")
          ? "png"
          : opts.uploadFile.type.includes("webp")
            ? "webp"
            : "jpg";
      const path = `${ctx.userId}/${id}.${ext}`;
      const { error: upErr } = await ctx.supabase.storage
        .from("food-images")
        .upload(path, opts.uploadFile, {
          contentType: opts.uploadFile.type || "image/jpeg",
          upsert: true,
        });
      if (!upErr) {
        imagePath = path;
        imageMime = opts.uploadFile.type || "image/jpeg";
      }
    } else if (opts.thumbnailDataUrl) {
      const parsed = dataUrlToBlob(opts.thumbnailDataUrl);
      if (parsed) {
        const path = `${ctx.userId}/${id}.${parsed.ext}`;
        const { error: upErr } = await ctx.supabase.storage
          .from("food-images")
          .upload(path, parsed.blob, {
            contentType: parsed.mime,
            upsert: true,
          });
        if (!upErr) {
          imagePath = path;
          imageMime = parsed.mime;
        }
      }
    }
  } catch {
    // Storage bucket might not exist yet; continue saving scan metadata
  }

  const { error: scanErr } = await ctx.supabase.from("food_scans").upsert(
    {
      id,
      user_id: ctx.userId,
      image_path: imagePath,
      image_mime_type: imageMime,
      primary_food: opts.analysis.primaryFood,
      serving_description: opts.analysis.estimatedServingSize.description,
      serving_grams_estimate: opts.analysis.estimatedServingSize.gramsEstimate,
      confidence_score: Math.round(
        opts.analysis.scientificExplanation.overallConfidence
      ),
      meal_type: opts.mealType,
      consumed_at: createdAt,
      created_at: createdAt,
    },
    { onConflict: "id" }
  );

  if (scanErr) {
    return {
      id,
      savedLocally,
      savedToCloud: false,
      schemaMissing: isMissingSchemaError(scanErr),
    };
  }

  const m = opts.analysis.macros;
  const { error: analysisErr } = await ctx.supabase
    .from("nutrition_analyses")
    .upsert(
      {
        scan_id: id,
        user_id: ctx.userId,
        calories: m.calories.value,
        protein_g: m.proteinGrams.value,
        carbs_g: m.carbohydratesGrams.value,
        fat_g: m.fatGrams.value,
        fiber_g: m.fiberGrams.value,
        analysis_json: opts.analysis,
        model_version: opts.modelUsed || "gemini-3.8-flash",
      },
      { onConflict: "scan_id" }
    );

  return {
    id,
    savedLocally,
    savedToCloud: !analysisErr,
    schemaMissing: isMissingSchemaError(analysisErr),
  };
}

export async function removeFoodScan(
  id: string,
  imagePath?: string | null
): Promise<void> {
  deleteStoredScan(id);
  const ctx = await getActiveCloudSession();
  if (!ctx || !isValidUuid(id)) return;

  if (imagePath) {
    await ctx.supabase.storage
      .from("food-images")
      .remove([imagePath])
      .catch(() => null);
  }
  await ctx.supabase
    .from("food_scans")
    .delete()
    .eq("id", id)
    .eq("user_id", ctx.userId);
}

/**
 * Permanently erases all cloud scans, saved foods, and AI chat history for the signed-in user.
 */
export async function deleteAllCloudUserData(): Promise<{
  clearedCloud: boolean;
  error?: string;
}> {
  const ctx = await getActiveCloudSession();
  if (!ctx) return { clearedCloud: false };

  const [r1, r2, r3] = await Promise.all([
    ctx.supabase.from("food_scans").delete().eq("user_id", ctx.userId),
    ctx.supabase.from("saved_foods").delete().eq("user_id", ctx.userId),
    ctx.supabase.from("chat_sessions").delete().eq("user_id", ctx.userId),
  ]);

  const errMsg = r1.error?.message || r2.error?.message || r3.error?.message;
  return { clearedCloud: !errMsg, ...(errMsg ? { error: errMsg } : {}) };
}

// ============================================================================
// SAVED FOODS
// ============================================================================
export async function loadSavedFoods(): Promise<{
  items: CloudAwareSavedFood[];
  source: "cloud" | "local";
}> {
  const local: CloudAwareSavedFood[] = getStoredSavedFoods().map((f) => ({
    ...f,
    source: "local",
  }));

  const ctx = await getActiveCloudSession();
  if (!ctx) return { items: local, source: "local" };

  const { data, error } = await ctx.supabase
    .from("saved_foods")
    .select("*")
    .eq("user_id", ctx.userId)
    .order("created_at", { ascending: false });

  if (error || !data) {
    return { items: local, source: "local" };
  }

  const cloudItems: CloudAwareSavedFood[] = [];
  for (const row of data) {
    if (!row.snapshot_json) continue;
    if (
      typeof row.notes === "string" &&
      row.notes.startsWith("[MY_KITCHEN_PRIVATE]")
    ) {
      continue;
    }
    cloudItems.push({
      id: row.id,
      scan_id: row.scan_id,
      food_name: row.food_name,
      calories: Number(row.calories ?? 0),
      protein_g: Number(row.protein_g ?? 0),
      carbs_g: Number(row.carbs_g ?? 0),
      fat_g: Number(row.fat_g ?? 0),
      fiber_g: Number(row.fiber_g ?? 0),
      notes: row.notes ?? "",
      created_at: row.created_at,
      analysis: row.snapshot_json as FoodAnalysisResult,
      source: "cloud",
    });
  }

  return { items: cloudItems, source: "cloud" };
}

export async function saveFavoriteFood(opts: {
  scanId: string | null;
  analysis: FoodAnalysisResult;
}): Promise<{ ok: boolean; savedToCloud: boolean }> {
  const effectiveScanId = opts.scanId && isValidUuid(opts.scanId) ? opts.scanId : null;
  const localId = opts.scanId ? `saved-${opts.scanId}` : `saved-${crypto.randomUUID()}`;

  const localOk = addStoredSavedFood({
    id: localId,
    scan_id: opts.scanId,
    food_name: opts.analysis.primaryFood,
    calories: opts.analysis.macros.calories.value,
    protein_g: opts.analysis.macros.proteinGrams.value,
    carbs_g: opts.analysis.macros.carbohydratesGrams.value,
    fat_g: opts.analysis.macros.fatGrams.value,
    fiber_g: opts.analysis.macros.fiberGrams.value,
    created_at: new Date().toISOString(),
    analysis: opts.analysis,
  });

  const ctx = await getActiveCloudSession();
  if (!ctx) return { ok: localOk, savedToCloud: false };

  const { error } = await ctx.supabase.from("saved_foods").insert({
    user_id: ctx.userId,
    scan_id: effectiveScanId,
    food_name: opts.analysis.primaryFood,
    calories: opts.analysis.macros.calories.value,
    protein_g: opts.analysis.macros.proteinGrams.value,
    carbs_g: opts.analysis.macros.carbohydratesGrams.value,
    fat_g: opts.analysis.macros.fatGrams.value,
    fiber_g: opts.analysis.macros.fiberGrams.value,
    snapshot_json: opts.analysis,
  });

  return { ok: localOk || !error, savedToCloud: !error };
}

export async function removeSavedFood(id: string): Promise<void> {
  deleteStoredSavedFood(id);
  const ctx = await getActiveCloudSession();
  if (!ctx || !isValidUuid(id)) return;
  await ctx.supabase
    .from("saved_foods")
    .delete()
    .eq("id", id)
    .eq("user_id", ctx.userId);
}

// ============================================================================
// CHAT SESSIONS & MESSAGES
// ============================================================================
function readLocalChatSessions(): StoredChatSession[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CHAT_SESSIONS_KEY);
    return raw ? (JSON.parse(raw) as StoredChatSession[]) : [];
  } catch {
    return [];
  }
}

function writeLocalChatSessions(sessions: StoredChatSession[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      CHAT_SESSIONS_KEY,
      JSON.stringify(sessions.slice(0, 20))
    );
  } catch {
    // Ignore storage quota errors
  }
}

export async function loadChatSessions(): Promise<StoredChatSession[]> {
  const local = readLocalChatSessions();
  const ctx = await getActiveCloudSession();
  if (!ctx) return local;

  const { data: sessions, error } = await ctx.supabase
    .from("chat_sessions")
    .select(
      `
      id,
      scan_id,
      title,
      created_at,
      updated_at,
      chat_messages (
        id,
        role,
        content,
        created_at
      )
    `
    )
    .eq("user_id", ctx.userId)
    .order("updated_at", { ascending: false })
    .limit(20);

  if (error || !sessions) return local;

  return sessions.map((s) => {
    const msgs = Array.isArray(s.chat_messages) ? s.chat_messages : [];
    const sorted = [...msgs].sort(
      (a, b) =>
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    );
    return {
      id: s.id,
      scan_id: s.scan_id,
      title: s.title,
      created_at: s.created_at,
      updated_at: s.updated_at,
      messages: sorted.map((m) => ({
        id: m.id,
        role: m.role as "user" | "assistant",
        content: m.content,
        created_at: m.created_at,
      })),
    };
  });
}

export async function persistChatTurn(opts: {
  sessionId: string | null;
  scanId: string | null;
  title: string;
  userMessage: StoredChatMessage;
  assistantMessage: StoredChatMessage;
}): Promise<string> {
  const sessionId =
    opts.sessionId && isValidUuid(opts.sessionId)
      ? opts.sessionId
      : crypto.randomUUID();
  const now = new Date().toISOString();

  // Always update local cache
  const localSessions = readLocalChatSessions();
  const existing = localSessions.find((s) => s.id === sessionId);
  const updatedLocal: StoredChatSession = existing
    ? {
        ...existing,
        updated_at: now,
        messages: [...existing.messages, opts.userMessage, opts.assistantMessage],
      }
    : {
        id: sessionId,
        scan_id: opts.scanId,
        title: opts.title,
        created_at: now,
        updated_at: now,
        messages: [opts.userMessage, opts.assistantMessage],
      };
  writeLocalChatSessions([
    updatedLocal,
    ...localSessions.filter((s) => s.id !== sessionId),
  ]);

  const ctx = await getActiveCloudSession();
  if (!ctx) return sessionId;

  const validScanId =
    opts.scanId && isValidUuid(opts.scanId) ? opts.scanId : null;

  const { error: sessErr } = await ctx.supabase.from("chat_sessions").upsert(
    {
      id: sessionId,
      user_id: ctx.userId,
      scan_id: validScanId,
      title: opts.title.slice(0, 120),
      updated_at: now,
    },
    { onConflict: "id" }
  );

  if (!sessErr) {
    await ctx.supabase.from("chat_messages").insert([
      {
        session_id: sessionId,
        user_id: ctx.userId,
        role: "user",
        content: opts.userMessage.content,
      },
      {
        session_id: sessionId,
        user_id: ctx.userId,
        role: "assistant",
        content: opts.assistantMessage.content,
      },
    ]);
  }

  return sessionId;
}

// ============================================================================
// SYNC LOCAL BROWSER DATA -> SUPABASE CLOUD
// ============================================================================
export async function syncLocalWorkspaceToCloud(): Promise<{
  syncedScans: number;
  syncedSavedFoods: number;
  syncedProfile: boolean;
  schemaMissing?: boolean;
  error?: string;
}> {
  const ctx = await getActiveCloudSession();
  if (!ctx) {
    return {
      syncedScans: 0,
      syncedSavedFoods: 0,
      syncedProfile: false,
      error: "Sign in to sync your local workspace to Supabase.",
    };
  }

  const localProfile = getStoredProfile();
  const profRes = await saveUserProfile(localProfile);
  if (profRes.schemaMissing) {
    return {
      syncedScans: 0,
      syncedSavedFoods: 0,
      syncedProfile: false,
      schemaMissing: true,
    };
  }

  const localScans = getStoredScans();
  let syncedScans = 0;
  for (const scan of localScans) {
    const res = await saveFoodScan({
      id: scan.id,
      analysis: scan.analysis,
      mealType: scan.meal_type,
      thumbnailDataUrl: scan.image_data_url,
      createdAt: scan.created_at,
    });
    if (res.savedToCloud) syncedScans += 1;
  }

  const localSaved = getStoredSavedFoods();
  const { data: existingSaved } = await ctx.supabase
    .from("saved_foods")
    .select("food_name, created_at")
    .eq("user_id", ctx.userId);
  const existingKeys = new Set(
    (existingSaved ?? []).map((r) => `${r.food_name}::${String(r.created_at).slice(0, 16)}`)
  );

  let syncedSavedFoods = 0;
  for (const item of localSaved) {
    const key = `${item.food_name}::${item.created_at.slice(0, 16)}`;
    if (existingKeys.has(key)) continue;
    const { error } = await ctx.supabase.from("saved_foods").insert({
      user_id: ctx.userId,
      scan_id: item.scan_id && isValidUuid(item.scan_id) ? item.scan_id : null,
      food_name: item.food_name,
      calories: item.calories,
      protein_g: item.protein_g,
      carbs_g: item.carbs_g,
      fat_g: item.fat_g,
      fiber_g: item.fiber_g,
      snapshot_json: item.analysis,
      created_at: item.created_at,
    });
    if (!error) syncedSavedFoods += 1;
  }

  return {
    syncedScans,
    syncedSavedFoods,
    syncedProfile: profRes.ok,
  };
}
