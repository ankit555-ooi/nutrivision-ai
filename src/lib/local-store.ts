import type {
  FoodAnalysisResult,
  MealType,
  UserProfile,
} from "@/types/nutrition";

const PROFILE_KEY = "nutrivision_profile_v1";
const SCANS_KEY = "nutrivision_scans_v1";
const SAVED_KEY = "nutrivision_saved_foods_v1";
const DRAFT_SCAN_KEY = "nutrivision_draft_scan_v1";

export const DEFAULT_PROFILE: UserProfile = {
  full_name: "",
  age: null,
  height_cm: null,
  weight_kg: null,
  gender: "",
  activity_level: "moderate",
  sports_category: "",
  fitness_goal: "general_fitness",
  dietary_preferences: [],
  food_allergies: [],
  dietary_restrictions: [],
  additional_notes: "",
  daily_calorie_target: 2100,
  daily_protein_target: 120,
  daily_carbs_target: 240,
  daily_fat_target: 70,
  daily_fiber_target: 30,
};

export interface StoredFoodScan {
  id: string;
  primary_food: string;
  serving_description: string;
  serving_grams_estimate: number;
  confidence_score: number;
  meal_type: MealType;
  image_data_url: string | null;
  created_at: string;
  confirmed?: boolean;
  analysis: FoodAnalysisResult;
}

export interface DraftFoodScan {
  id: string;
  meal_type: MealType;
  image_data_url: string | null;
  created_at: string;
  model_used?: string;
  analysis: FoodAnalysisResult;
}

export interface StoredSavedFood {
  id: string;
  scan_id: string | null;
  food_name: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fiber_g: number;
  created_at: string;
  analysis: FoodAnalysisResult;
}

function safeReadJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson<T>(key: string, value: T): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function getStoredProfile(): UserProfile {
  const stored = safeReadJson<Partial<UserProfile> | null>(PROFILE_KEY, null);
  return { ...DEFAULT_PROFILE, ...(stored ?? {}) };
}

export function saveStoredProfile(profile: UserProfile): boolean {
  return safeWriteJson(PROFILE_KEY, profile);
}

export function normalizeDemoImageUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  if (url === "/demo/paneer-thali.svg") return "/demo/paneer-thali.jpg";
  if (url === "/demo/masala-dosa.svg" || url === "/demo/salmon-bowl.svg") {
    return "/demo/masala-dosa.jpg";
  }
  if (url === "/demo/moong-chilla.svg" || url === "/demo/berry-oats.svg") {
    return "/demo/moong-chilla.jpg";
  }
  if (url.startsWith("/demo/") && url.endsWith(".svg")) {
    return "/demo/paneer-thali.jpg";
  }
  return url;
}

export function getStoredScans(): StoredFoodScan[] {
  return safeReadJson<StoredFoodScan[]>(SCANS_KEY, []).map((s) => ({
    ...s,
    image_data_url: normalizeDemoImageUrl(s.image_data_url),
  }));
}

export function getStoredScanById(id: string): StoredFoodScan | null {
  return getStoredScans().find((s) => s.id === id) ?? null;
}

export function addStoredScan(scan: StoredFoodScan): boolean {
  const current = getStoredScans();
  // Keep up to 40 most recent scans so localStorage stays lean
  const next = [scan, ...current.filter((s) => s.id !== scan.id)].slice(0, 40);
  const ok = safeWriteJson(SCANS_KEY, next);
  if (!ok && scan.image_data_url) {
    // Retry without thumbnail if storage quota is tight
    const withoutImg = { ...scan, image_data_url: null };
    return safeWriteJson(SCANS_KEY, [withoutImg, ...current].slice(0, 40));
  }
  return ok;
}

export function deleteStoredScan(id: string): void {
  const next = getStoredScans().filter((s) => s.id !== id);
  safeWriteJson(SCANS_KEY, next);
}

export function getStoredSavedFoods(): StoredSavedFood[] {
  return safeReadJson<StoredSavedFood[]>(SAVED_KEY, []);
}

export function addStoredSavedFood(item: StoredSavedFood): boolean {
  const current = getStoredSavedFoods();
  const next = [item, ...current.filter((f) => f.id !== item.id)];
  return safeWriteJson(SAVED_KEY, next);
}

export function deleteStoredSavedFood(id: string): void {
  const next = getStoredSavedFoods().filter((f) => f.id !== id);
  safeWriteJson(SAVED_KEY, next);
}

export function isFoodSavedByScanId(scanId: string | null | undefined): boolean {
  if (!scanId) return false;
  return getStoredSavedFoods().some((f) => f.scan_id === scanId);
}

export function saveDraftScan(draft: DraftFoodScan): boolean {
  const ok = safeWriteJson(DRAFT_SCAN_KEY, draft);
  if (!ok && draft.image_data_url) {
    return safeWriteJson(DRAFT_SCAN_KEY, { ...draft, image_data_url: null });
  }
  return ok;
}

export function getDraftScan(): DraftFoodScan | null {
  const draft = safeReadJson<DraftFoodScan | null>(DRAFT_SCAN_KEY, null);
  if (!draft) return null;
  return {
    ...draft,
    image_data_url: normalizeDemoImageUrl(draft.image_data_url),
  };
}

export function clearDraftScan(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(DRAFT_SCAN_KEY);
  } catch {
    // Ignore storage removal errors
  }
}

export function getTodayScansSummary(): {
  count: number;
  calories: number;
  protein: number;
  latestScans: StoredFoodScan[];
} {
  const todayStr = new Date().toDateString();
  const scans = getStoredScans();
  const todays = scans.filter(
    (s) => new Date(s.created_at).toDateString() === todayStr
  );
  return {
    count: todays.length,
    calories: Math.round(
      todays.reduce((sum, s) => sum + (s.analysis?.macros?.calories?.value ?? 0), 0)
    ),
    protein: Math.round(
      todays.reduce(
        (sum, s) => sum + (s.analysis?.macros?.proteinGrams?.value ?? 0),
        0
      )
    ),
    latestScans: scans.slice(0, 4),
  };
}

export function clearAllLocalData(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(SCANS_KEY);
    window.localStorage.removeItem(SAVED_KEY);
    window.localStorage.removeItem(DRAFT_SCAN_KEY);
    window.localStorage.removeItem(PROFILE_KEY);
  } catch {
    // Ignore storage errors
  }
}

/**
 * Compresses an uploaded image file into a small JPEG data URL (max 420px) for local history preview.
 */
export function compressImageToDataUrl(file: File): Promise<string | null> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 420;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", 0.72));
      };
      img.onerror = () => resolve(null);
      img.src = String(reader.result);
    };
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
}
