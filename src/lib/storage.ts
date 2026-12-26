import { supabase, isSupabaseConfigured } from "./supabase";
import type { User as SupabaseUser } from "@supabase/supabase-js";
import {
  MetabolicProfile,
  NutritionLog,
  HydrationLog,
  WeightLog,
  ComplaintIssue,
  UserAccount,
} from "../types";
import { getLastNDaysKeys, getLocalDateKey } from "./dates";

declare const __ADMIN_EMAILS__: string;

const LOCAL_ACCOUNTS_KEY = "metrology_local_accounts_v1";
const LOCAL_ISSUES_KEY = "metrology_issues_v1";
const SANDBOX_SESSION_KEY = "sandbox_user_session";

let activeSupabaseUser: SupabaseUser | null = null;

export function setActiveSupabaseSession(user: SupabaseUser | null): void {
  activeSupabaseUser = user;
}

export interface LocalSessionUser {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  phoneNumber?: string;
  isDemo?: boolean;
}

interface StoredLocalAccount {
  uid: string;
  email: string;
  displayName: string;
  phoneNumber?: string;
  photoURL?: string;
  passwordHash: string;
  created_at: string;
  isAdmin: boolean;
}

function getUserScopeKeys(uid: string) {
  const safeUid = uid.replace(/[^a-zA-Z0-9_-]/g, "_");
  return {
    profile: `metrology_${safeUid}_profile_v1`,
    nutrition: `metrology_${safeUid}_nutrition_v1`,
    hydration: `metrology_${safeUid}_hydration_v1`,
    weight: `metrology_${safeUid}_weight_v1`,
  };
}

function safeGetLocalStorage<T>(key: string, fallback: T): T {
  const data = localStorage.getItem(key);
  if (!data) return fallback;
  try {
    return JSON.parse(data) as T;
  } catch {
    return fallback;
  }
}

export function isAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  const lower = email.trim().toLowerCase();
  if (lower === "admin@metabolic.tech") return true;
  const configured = (typeof __ADMIN_EMAILS__ !== "undefined" ? __ADMIN_EMAILS__ : "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return configured.includes(lower);
}

function getActiveSessionUser(): LocalSessionUser | null {
  if (isSupabaseConfigured && activeSupabaseUser) {
    const meta = (activeSupabaseUser.user_metadata || {}) as Record<string, string | undefined>;
    return {
      uid: activeSupabaseUser.id,
      email: activeSupabaseUser.email || "",
      displayName: meta.full_name || meta.display_name || activeSupabaseUser.email || "User",
      photoURL: meta.avatar_url || "preset:preset_cyan_core",
    };
  }
  const saved = localStorage.getItem(SANDBOX_SESSION_KEY);
  if (!saved) return null;
  try {
    const parsed = JSON.parse(saved);
    if (parsed && parsed.uid) {
      return parsed as LocalSessionUser;
    }
  } catch {
    // Ignore malformed storage
  }
  return null;
}

export function getStorageMode(): "supabase" | "local" {
  return isSupabaseConfigured && activeSupabaseUser ? "supabase" : "local";
}

// -------------------------------------------------------------
// LOCAL ACCOUNT AUTHENTICATION HELPERS (OFFLINE / DEMO MODE)
// -------------------------------------------------------------
async function hashPassphrase(passphrase: string): Promise<string> {
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const encoded = new TextEncoder().encode(passphrase);
    const hashBuffer = await crypto.subtle.digest("SHA-256", encoded);
    return Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  let h = 2166136261;
  for (let i = 0; i < passphrase.length; i++) {
    h ^= passphrase.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `fnv_${(h >>> 0).toString(16)}`;
}

export async function registerLocalAccount(params: {
  email: string;
  password: string;
  displayName: string;
  phoneNumber?: string;
}): Promise<LocalSessionUser> {
  const email = params.email.trim().toLowerCase();
  const accounts = safeGetLocalStorage<StoredLocalAccount[]>(LOCAL_ACCOUNTS_KEY, []);
  if (accounts.some((a) => a.email.toLowerCase() === email)) {
    throw new Error("An account with this email or phone already exists.");
  }

  const uid = "local-" + email.replace(/[^a-zA-Z0-9]/g, "") + "-" + Math.random().toString(36).slice(2, 6);
  const passwordHash = await hashPassphrase(params.password);
  const newAccount: StoredLocalAccount = {
    uid,
    email,
    displayName: params.displayName.trim(),
    phoneNumber: params.phoneNumber || "",
    photoURL: "preset:preset_cyan_core",
    passwordHash,
    created_at: new Date().toISOString(),
    isAdmin: isAdminEmail(email),
  };

  localStorage.setItem(LOCAL_ACCOUNTS_KEY, JSON.stringify([...accounts, newAccount]));

  return {
    uid: newAccount.uid,
    email: newAccount.email,
    displayName: newAccount.displayName,
    photoURL: newAccount.photoURL,
    phoneNumber: newAccount.phoneNumber,
  };
}

export async function authenticateLocalAccount(emailInput: string, password: string): Promise<LocalSessionUser> {
  const email = emailInput.trim().toLowerCase();
  const accounts = safeGetLocalStorage<StoredLocalAccount[]>(LOCAL_ACCOUNTS_KEY, []);
  const account = accounts.find((a) => a.email.toLowerCase() === email);
  if (!account) {
    throw new Error("No account found for those credentials. Please check your email/phone or create an account.");
  }
  const passwordHash = await hashPassphrase(password);
  if (account.passwordHash !== passwordHash) {
    throw new Error("Incorrect password. Please try again.");
  }
  return {
    uid: account.uid,
    email: account.email,
    displayName: account.displayName,
    photoURL: account.photoURL,
    phoneNumber: account.phoneNumber,
  };
}

// -------------------------------------------------------------
// DEMO SEED GENERATOR (EXPLICIT SAMPLE PREVIEW FOR MARYE AGEGN)
// -------------------------------------------------------------
function isoAtLocalHour(daysAgo: number, hour: number, minute: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, 0, 0);
  const now = new Date();
  if (daysAgo === 0 && d.getTime() > now.getTime()) {
    return new Date(
      Math.max(
        now.getTime() - 45 * 60000,
        new Date(now.getFullYear(), now.getMonth(), now.getDate(), 7, 30).getTime()
      )
    ).toISOString();
  }
  return d.toISOString();
}

export function ensureDemoSeedData(uid = "demo-marye"): void {
  const keys = getUserScopeKeys(uid);
  if (localStorage.getItem(keys.profile)) return;

  const demoProfile: MetabolicProfile = {
    name: "Marye Agegn",
    dob: "1996-05-14",
    biological_sex: "male",
    height_cm: 175,
    weight_kg: 72.4,
    activity_tier: 1.55,
    clinical_goal: "moderate_deficit",
    onboarded: true,
    isAdmin: false,
  };

  const last7Keys = getLastNDaysKeys(7);
  const demoWeights: WeightLog[] = [73.0, 72.9, 72.8, 72.7, 72.6, 72.5, 72.4].map((w, idx) => ({
    id: `w-demo-${idx + 1}`,
    date: last7Keys[idx],
    weight_kg: w,
  }));

  const demoHydration: HydrationLog[] = [
    { id: "h-demo-1", timestamp: isoAtLocalHour(0, 8, 15), volume_ml: 350 },
    { id: "h-demo-2", timestamp: isoAtLocalHour(0, 10, 45), volume_ml: 500 },
    { id: "h-demo-3", timestamp: isoAtLocalHour(1, 9, 0), volume_ml: 500 },
    { id: "h-demo-4", timestamp: isoAtLocalHour(1, 14, 20), volume_ml: 1000 },
    { id: "h-demo-5", timestamp: isoAtLocalHour(1, 18, 30), volume_ml: 750 },
    { id: "h-demo-6", timestamp: isoAtLocalHour(2, 10, 0), volume_ml: 1000 },
    { id: "h-demo-7", timestamp: isoAtLocalHour(2, 16, 0), volume_ml: 1250 },
    { id: "h-demo-8", timestamp: isoAtLocalHour(3, 11, 0), volume_ml: 1800 },
    { id: "h-demo-9", timestamp: isoAtLocalHour(4, 12, 0), volume_ml: 2400 },
    { id: "h-demo-10", timestamp: isoAtLocalHour(5, 13, 0), volume_ml: 2100 },
    { id: "h-demo-11", timestamp: isoAtLocalHour(6, 15, 0), volume_ml: 2500 },
  ];

  const demoNutrition: NutritionLog[] = [
    {
      id: "n-demo-1",
      timestamp: isoAtLocalHour(0, 8, 0),
      standardized_food_item: "Whole Eggs (2 Large, Scrambled)",
      serving_mass_grams: 100,
      energy_kilocalories: 148,
      protein_grams: 12.6,
      carbohydrate_grams: 0.7,
      lipid_fats_grams: 9.9,
      sodium_mg: 142,
      potassium_mg: 138,
      dietary_fiber_g: 0,
    },
    {
      id: "n-demo-2",
      timestamp: isoAtLocalHour(0, 8, 10),
      standardized_food_item: "Hass Avocado (Half)",
      serving_mass_grams: 75,
      energy_kilocalories: 120,
      protein_grams: 1.5,
      carbohydrate_grams: 6.4,
      lipid_fats_grams: 11.0,
      sodium_mg: 5,
      potassium_mg: 364,
      dietary_fiber_g: 5.0,
    },
    {
      id: "n-demo-3",
      timestamp: isoAtLocalHour(0, 12, 30),
      standardized_food_item: "Cooked Chicken Breast",
      serving_mass_grams: 150,
      energy_kilocalories: 248,
      protein_grams: 46.5,
      carbohydrate_grams: 0,
      lipid_fats_grams: 5.4,
      sodium_mg: 111,
      potassium_mg: 384,
      dietary_fiber_g: 0,
    },
    {
      id: "n-demo-4",
      timestamp: isoAtLocalHour(0, 12, 35),
      standardized_food_item: "Cooked Brown Rice",
      serving_mass_grams: 150,
      energy_kilocalories: 185,
      protein_grams: 4.1,
      carbohydrate_grams: 38.4,
      lipid_fats_grams: 1.5,
      sodium_mg: 6,
      potassium_mg: 129,
      dietary_fiber_g: 2.4,
    },
  ];

  localStorage.setItem(keys.profile, JSON.stringify(demoProfile));
  localStorage.setItem(keys.weight, JSON.stringify(demoWeights));
  localStorage.setItem(keys.hydration, JSON.stringify(demoHydration));
  localStorage.setItem(keys.nutrition, JSON.stringify(demoNutrition));
}

function buildStarterProfile(sessionUser: LocalSessionUser | null): MetabolicProfile {
  return {
    name: sessionUser?.displayName || "New User",
    dob: "1995-01-01",
    biological_sex: "female",
    height_cm: 170,
    weight_kg: 70,
    activity_tier: 1.375,
    clinical_goal: "maintenance",
    onboarded: false,
    isAdmin: isAdminEmail(sessionUser?.email),
  };
}

// -------------------------------------------------------------
// METABOLIC PROFILE DATABASE METHODS
// -------------------------------------------------------------
export async function fetchProfile(): Promise<MetabolicProfile> {
  const sessionUser = getActiveSessionUser();
  const uid = sessionUser?.uid || "anonymous";
  const keys = getUserScopeKeys(uid);

  if (sessionUser?.isDemo) {
    ensureDemoSeedData(uid);
  }

  if (supabase && activeSupabaseUser) {
    try {
      const { data, error } = await supabase
        .from("users")
        .select("*")
        .eq("uid", activeSupabaseUser.id)
        .maybeSingle();

      if (!error && data) {
        const prof = data.metabolic_profile as Partial<MetabolicProfile> | null;
        const resolvedIsAdmin = isAdminEmail(activeSupabaseUser.email) || Boolean(data.is_admin);
        if (prof) {
          const hydrated: MetabolicProfile = {
            name: prof.name || data.display_name || sessionUser?.displayName || "User",
            dob: prof.dob || "1995-01-01",
            biological_sex: prof.biological_sex || "female",
            height_cm: Number(prof.height_cm) || 170,
            weight_kg: Number(prof.weight_kg) || 70,
            activity_tier: (Number(prof.activity_tier) as MetabolicProfile["activity_tier"]) || 1.375,
            clinical_goal: prof.clinical_goal || "maintenance",
            onboarded: Boolean(data.onboarded ?? true),
            isAdmin: resolvedIsAdmin,
          };
          localStorage.setItem(keys.profile, JSON.stringify(hydrated));
          return hydrated;
        }
        return {
          ...buildStarterProfile(sessionUser),
          isAdmin: resolvedIsAdmin,
        };
      }
    } catch (e) {
      console.warn("Supabase profile fetch failed, using local cache:", e);
    }
  }

  const starter = buildStarterProfile(sessionUser);
  const localProf = safeGetLocalStorage<MetabolicProfile>(keys.profile, starter);
  return {
    ...localProf,
    isAdmin: isAdminEmail(sessionUser?.email) || Boolean(localProf.isAdmin),
  };
}

export async function storeProfile(profile: MetabolicProfile, syncWeightLog = true): Promise<void> {
  const sessionUser = getActiveSessionUser();
  const uid = sessionUser?.uid || "anonymous";
  const keys = getUserScopeKeys(uid);

  const previousProfile = safeGetLocalStorage<MetabolicProfile | null>(keys.profile, null);
  const profileToStore: MetabolicProfile = { ...profile, onboarded: true };
  localStorage.setItem(keys.profile, JSON.stringify(profileToStore));

  if (syncWeightLog) {
    const todayStr = getLocalDateKey();
    const existingWeights = safeGetLocalStorage<WeightLog[]>(keys.weight, []);
    const todayWeight = existingWeights.find((w) => w.date === todayStr);
    if (!todayWeight || previousProfile?.weight_kg !== profile.weight_kg) {
      await addWeightEntry(todayStr, profile.weight_kg);
    }
  }

  if (supabase && activeSupabaseUser) {
    try {
      const { error } = await supabase.from("users").upsert(
        {
          uid: activeSupabaseUser.id,
          email: activeSupabaseUser.email || "",
          display_name: profile.name || sessionUser?.displayName || "User",
          photo_url: sessionUser?.photoURL || "",
          onboarded: true,
          updated_at: new Date().toISOString(),
          metabolic_profile: {
            name: profile.name,
            dob: profile.dob,
            biological_sex: profile.biological_sex,
            height_cm: profile.height_cm,
            weight_kg: profile.weight_kg,
            activity_tier: profile.activity_tier,
            clinical_goal: profile.clinical_goal,
          },
        },
        { onConflict: "uid" }
      );
      if (error) console.warn("Supabase profile save warning:", error.message);
    } catch (e) {
      console.warn("Supabase profile save failed:", e);
    }
  }
}

// -------------------------------------------------------------
// NUTRITION LOGS DATABASE METHODS
// -------------------------------------------------------------
export async function fetchNutritionLogs(): Promise<NutritionLog[]> {
  const sessionUser = getActiveSessionUser();
  const uid = sessionUser?.uid || "anonymous";
  const keys = getUserScopeKeys(uid);

  if (supabase && activeSupabaseUser) {
    try {
      const { data, error } = await supabase
        .from("nutrition_logs")
        .select("*")
        .eq("uid", activeSupabaseUser.id)
        .order("timestamp", { ascending: false });

      if (!error && data) {
        const output: NutritionLog[] = data.map((item) => ({
          id: String(item.id),
          timestamp: String(item.timestamp),
          standardized_food_item: String(item.standardized_food_item),
          serving_mass_grams: Number(item.serving_mass_grams),
          energy_kilocalories: Number(item.energy_kilocalories),
          protein_grams: Number(item.protein_grams),
          carbohydrate_grams: Number(item.carbohydrate_grams),
          lipid_fats_grams: Number(item.lipid_fats_grams),
          sodium_mg: Number(item.sodium_mg),
          potassium_mg: Number(item.potassium_mg),
          dietary_fiber_g: Number(item.dietary_fiber_g),
        }));
        localStorage.setItem(keys.nutrition, JSON.stringify(output));
        return output;
      }
    } catch (e) {
      console.warn("Supabase nutrition fetch failed, using local cache:", e);
    }
  }

  return safeGetLocalStorage<NutritionLog[]>(keys.nutrition, []).sort((a, b) =>
    b.timestamp.localeCompare(a.timestamp)
  );
}

export async function addNutritionEntry(item: Omit<NutritionLog, "id">): Promise<NutritionLog> {
  const sessionUser = getActiveSessionUser();
  const uid = sessionUser?.uid || "anonymous";
  const keys = getUserScopeKeys(uid);

  if (supabase && activeSupabaseUser) {
    try {
      const { data, error } = await supabase
        .from("nutrition_logs")
        .insert({ ...item, uid: activeSupabaseUser.id })
        .select("*")
        .single();
      if (!error && data) {
        const created: NutritionLog = { ...item, id: String(data.id) };
        const cached = safeGetLocalStorage<NutritionLog[]>(keys.nutrition, []);
        localStorage.setItem(keys.nutrition, JSON.stringify([created, ...cached]));
        return created;
      }
    } catch (e) {
      console.warn("Supabase nutrition insert failed, saving locally:", e);
    }
  }

  const newId = "n-" + Math.random().toString(36).substring(2, 11);
  const newLog: NutritionLog = { ...item, id: newId };
  const current = safeGetLocalStorage<NutritionLog[]>(keys.nutrition, []);
  localStorage.setItem(keys.nutrition, JSON.stringify([newLog, ...current]));
  return newLog;
}

export async function deleteNutritionEntry(id: string): Promise<void> {
  const sessionUser = getActiveSessionUser();
  const uid = sessionUser?.uid || "anonymous";
  const keys = getUserScopeKeys(uid);

  if (supabase && activeSupabaseUser && !id.startsWith("n-")) {
    try {
      await supabase.from("nutrition_logs").delete().eq("id", id);
    } catch (e) {
      console.warn("Supabase nutrition delete failed:", e);
    }
  }

  const current = safeGetLocalStorage<NutritionLog[]>(keys.nutrition, []);
  localStorage.setItem(keys.nutrition, JSON.stringify(current.filter((x) => x.id !== id)));
}

export async function updateNutritionEntry(id: string, updatedLog: NutritionLog): Promise<void> {
  const sessionUser = getActiveSessionUser();
  const uid = sessionUser?.uid || "anonymous";
  const keys = getUserScopeKeys(uid);

  if (supabase && activeSupabaseUser && !id.startsWith("n-")) {
    try {
      await supabase
        .from("nutrition_logs")
        .update({
          standardized_food_item: updatedLog.standardized_food_item,
          serving_mass_grams: updatedLog.serving_mass_grams,
          energy_kilocalories: updatedLog.energy_kilocalories,
          protein_grams: updatedLog.protein_grams,
          carbohydrate_grams: updatedLog.carbohydrate_grams,
          lipid_fats_grams: updatedLog.lipid_fats_grams,
          sodium_mg: updatedLog.sodium_mg,
          potassium_mg: updatedLog.potassium_mg,
          dietary_fiber_g: updatedLog.dietary_fiber_g,
          timestamp: updatedLog.timestamp,
        })
        .eq("id", id);
    } catch (e) {
      console.warn("Supabase nutrition update failed:", e);
    }
  }

  const current = safeGetLocalStorage<NutritionLog[]>(keys.nutrition, []);
  localStorage.setItem(
    keys.nutrition,
    JSON.stringify(current.map((x) => (x.id === id ? updatedLog : x)))
  );
}

// -------------------------------------------------------------
// HYDRATION DB METHODS
// -------------------------------------------------------------
export async function fetchHydrationLogs(): Promise<HydrationLog[]> {
  const sessionUser = getActiveSessionUser();
  const uid = sessionUser?.uid || "anonymous";
  const keys = getUserScopeKeys(uid);

  if (supabase && activeSupabaseUser) {
    try {
      const { data, error } = await supabase
        .from("hydration_logs")
        .select("*")
        .eq("uid", activeSupabaseUser.id)
        .order("timestamp", { ascending: false });

      if (!error && data) {
        const output: HydrationLog[] = data.map((item) => ({
          id: String(item.id),
          timestamp: String(item.timestamp),
          volume_ml: Number(item.volume_ml),
        }));
        localStorage.setItem(keys.hydration, JSON.stringify(output));
        return output;
      }
    } catch (e) {
      console.warn("Supabase hydration fetch failed, using local cache:", e);
    }
  }

  return safeGetLocalStorage<HydrationLog[]>(keys.hydration, []).sort((a, b) =>
    b.timestamp.localeCompare(a.timestamp)
  );
}

export async function addHydrationEntry(volumeMl: number): Promise<HydrationLog> {
  const sessionUser = getActiveSessionUser();
  const uid = sessionUser?.uid || "anonymous";
  const keys = getUserScopeKeys(uid);
  const nowStr = new Date().toISOString();

  if (supabase && activeSupabaseUser) {
    try {
      const { data, error } = await supabase
        .from("hydration_logs")
        .insert({ timestamp: nowStr, volume_ml: volumeMl, uid: activeSupabaseUser.id })
        .select("*")
        .single();
      if (!error && data) {
        const created: HydrationLog = { id: String(data.id), timestamp: nowStr, volume_ml: volumeMl };
        const cached = safeGetLocalStorage<HydrationLog[]>(keys.hydration, []);
        localStorage.setItem(keys.hydration, JSON.stringify([created, ...cached]));
        return created;
      }
    } catch (e) {
      console.warn("Supabase hydration insert failed, saving locally:", e);
    }
  }

  const newId = "h-" + Math.random().toString(36).substring(2, 11);
  const newLog: HydrationLog = { id: newId, timestamp: nowStr, volume_ml: volumeMl };
  const current = safeGetLocalStorage<HydrationLog[]>(keys.hydration, []);
  localStorage.setItem(keys.hydration, JSON.stringify([newLog, ...current]));
  return newLog;
}

export async function deleteHydrationEntry(id: string): Promise<void> {
  const sessionUser = getActiveSessionUser();
  const uid = sessionUser?.uid || "anonymous";
  const keys = getUserScopeKeys(uid);

  if (supabase && activeSupabaseUser && !id.startsWith("h-")) {
    try {
      await supabase.from("hydration_logs").delete().eq("id", id);
    } catch (e) {
      console.warn("Supabase hydration delete failed:", e);
    }
  }

  const current = safeGetLocalStorage<HydrationLog[]>(keys.hydration, []);
  localStorage.setItem(keys.hydration, JSON.stringify(current.filter((x) => x.id !== id)));
}

export async function updateHydrationEntry(
  id: string,
  volumeMl: number,
  timestamp: string
): Promise<void> {
  const sessionUser = getActiveSessionUser();
  const uid = sessionUser?.uid || "anonymous";
  const keys = getUserScopeKeys(uid);

  if (supabase && activeSupabaseUser && !id.startsWith("h-")) {
    try {
      await supabase
        .from("hydration_logs")
        .update({ volume_ml: volumeMl, timestamp })
        .eq("id", id);
    } catch (e) {
      console.warn("Supabase hydration update failed:", e);
    }
  }

  const current = safeGetLocalStorage<HydrationLog[]>(keys.hydration, []);
  localStorage.setItem(
    keys.hydration,
    JSON.stringify(current.map((x) => (x.id === id ? { ...x, volume_ml: volumeMl, timestamp } : x)))
  );
}

// -------------------------------------------------------------
// WEIGHT DB METHODS
// -------------------------------------------------------------
export async function fetchWeightLogs(): Promise<WeightLog[]> {
  const sessionUser = getActiveSessionUser();
  const uid = sessionUser?.uid || "anonymous";
  const keys = getUserScopeKeys(uid);

  if (supabase && activeSupabaseUser) {
    try {
      const { data, error } = await supabase
        .from("weight_logs")
        .select("*")
        .eq("uid", activeSupabaseUser.id)
        .order("date", { ascending: true });

      if (!error && data) {
        const output: WeightLog[] = data.map((item) => ({
          id: String(item.id),
          date: String(item.date),
          weight_kg: Number(item.weight_kg),
        }));
        localStorage.setItem(keys.weight, JSON.stringify(output));
        return output;
      }
    } catch (e) {
      console.warn("Supabase weight fetch failed, using local cache:", e);
    }
  }

  return safeGetLocalStorage<WeightLog[]>(keys.weight, []).sort((a, b) =>
    a.date.localeCompare(b.date)
  );
}

export async function addWeightEntry(dateStr: string, weightKg: number): Promise<WeightLog> {
  const sessionUser = getActiveSessionUser();
  const uid = sessionUser?.uid || "anonymous";
  const keys = getUserScopeKeys(uid);

  if (supabase && activeSupabaseUser) {
    try {
      const { data, error } = await supabase
        .from("weight_logs")
        .upsert(
          {
            uid: activeSupabaseUser.id,
            date: dateStr,
            weight_kg: weightKg,
            timestamp: new Date().toISOString(),
          },
          { onConflict: "uid,date" }
        )
        .select("*")
        .single();

      if (!error && data) {
        const created: WeightLog = { id: String(data.id), date: dateStr, weight_kg: weightKg };
        const current = safeGetLocalStorage<WeightLog[]>(keys.weight, []);
        const filtered = current.filter((x) => x.date !== dateStr && x.id !== created.id);
        localStorage.setItem(
          keys.weight,
          JSON.stringify([...filtered, created].sort((a, b) => a.date.localeCompare(b.date)))
        );
        return created;
      }
    } catch (e) {
      console.warn("Supabase weight insert failed, saving locally:", e);
    }
  }

  const current = safeGetLocalStorage<WeightLog[]>(keys.weight, []);
  const existing = current.find((x) => x.date === dateStr);
  const newLog: WeightLog = {
    id: existing?.id || "w-" + Math.random().toString(36).substring(2, 11),
    date: dateStr,
    weight_kg: weightKg,
  };
  const filtered = current.filter((x) => x.date !== dateStr);
  const updated = [...filtered, newLog].sort((a, b) => a.date.localeCompare(b.date));
  localStorage.setItem(keys.weight, JSON.stringify(updated));
  return newLog;
}

export async function deleteWeightEntry(id: string): Promise<void> {
  const sessionUser = getActiveSessionUser();
  const uid = sessionUser?.uid || "anonymous";
  const keys = getUserScopeKeys(uid);

  if (supabase && activeSupabaseUser && !id.startsWith("w-")) {
    try {
      await supabase.from("weight_logs").delete().eq("id", id);
    } catch (e) {
      console.warn("Supabase weight delete failed:", e);
    }
  }

  const current = safeGetLocalStorage<WeightLog[]>(keys.weight, []);
  localStorage.setItem(keys.weight, JSON.stringify(current.filter((x) => x.id !== id)));
}

export async function updateWeightEntry(
  id: string,
  weightKg: number,
  dateStr: string
): Promise<void> {
  const sessionUser = getActiveSessionUser();
  const uid = sessionUser?.uid || "anonymous";
  const keys = getUserScopeKeys(uid);

  if (supabase && activeSupabaseUser && !id.startsWith("w-")) {
    try {
      await supabase
        .from("weight_logs")
        .update({ weight_kg: weightKg, date: dateStr })
        .eq("id", id);
    } catch (e) {
      console.warn("Supabase weight update failed:", e);
    }
  }

  const current = safeGetLocalStorage<WeightLog[]>(keys.weight, []);
  const updated = current
    .map((x) => (x.id === id ? { ...x, weight_kg: weightKg, date: dateStr } : x))
    .sort((a, b) => a.date.localeCompare(b.date));
  localStorage.setItem(keys.weight, JSON.stringify(updated));
}

// -------------------------------------------------------------
// ISSUES & FEEDBACK TICKETS DATABASE METHODS
// -------------------------------------------------------------
function mapIssueRow(id: string, item: Record<string, any>): ComplaintIssue {
  return {
    id,
    uid: String(item.uid || ""),
    name: String(item.name || "User"),
    email: String(item.email || ""),
    category: (item.category || "Other") as ComplaintIssue["category"],
    severity: (item.severity || "Low") as ComplaintIssue["severity"],
    title: String(item.title || "Untitled"),
    description: String(item.description || ""),
    status: (item.status || "New") as ComplaintIssue["status"],
    created_at: String(item.created_at || new Date().toISOString()),
    admin_notes: String(item.admin_notes || ""),
  };
}

export async function fetchIssues(): Promise<ComplaintIssue[]> {
  const sessionUser = getActiveSessionUser();

  if (supabase && activeSupabaseUser) {
    try {
      const { data, error } = await supabase
        .from("issues")
        .select("*")
        .eq("uid", activeSupabaseUser.id)
        .order("created_at", { ascending: false });
      if (!error && data) {
        return data.map((row) => mapIssueRow(String(row.id), row));
      }
    } catch (e) {
      console.warn("Supabase issues fetch failed, using local storage:", e);
    }
  }

  const localIssues = safeGetLocalStorage<ComplaintIssue[]>(LOCAL_ISSUES_KEY, []);
  return localIssues
    .filter((x) => !sessionUser || x.uid === sessionUser.uid)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export async function addIssueEntry(
  item: Omit<ComplaintIssue, "id" | "uid" | "created_at" | "status" | "admin_notes">
): Promise<ComplaintIssue> {
  const sessionUser = getActiveSessionUser();
  const nowStr = new Date().toISOString();

  const issueObj = {
    uid: sessionUser?.uid || "unauthenticated",
    name: item.name || sessionUser?.displayName || "User",
    email: item.email || sessionUser?.email || "user@metabolic.tech",
    category: item.category,
    severity: item.severity,
    title: item.title,
    description: item.description,
    status: "New" as const,
    created_at: nowStr,
    admin_notes: "",
  };

  if (supabase && activeSupabaseUser) {
    try {
      const { data, error } = await supabase
        .from("issues")
        .insert({ ...issueObj, uid: activeSupabaseUser.id })
        .select("*")
        .single();
      if (!error && data) {
        return mapIssueRow(String(data.id), data);
      }
    } catch (e) {
      console.warn("Supabase issue insert failed, saving locally:", e);
    }
  }

  const newId = "iss-" + Math.random().toString(36).substring(2, 11);
  const newIssue: ComplaintIssue = { ...issueObj, id: newId };
  const current = safeGetLocalStorage<ComplaintIssue[]>(LOCAL_ISSUES_KEY, []);
  localStorage.setItem(LOCAL_ISSUES_KEY, JSON.stringify([newIssue, ...current]));
  return newIssue;
}

export async function adminFetchAllUsers(): Promise<UserAccount[]> {
  if (supabase && activeSupabaseUser) {
    const { data, error } = await supabase.from("users").select("*");
    if (!error && data) {
      return data.map((item) => ({
        uid: String(item.uid),
        email: String(item.email || ""),
        displayName: String(item.display_name || "Unknown User"),
        photoURL: String(item.photo_url || ""),
        created_at: String(item.created_at || ""),
        onboarded: Boolean(item.onboarded),
        isAdmin: Boolean(item.is_admin || isAdminEmail(item.email)),
        metabolic_profile: (item.metabolic_profile as MetabolicProfile) || undefined,
      }));
    }
  }

  const accounts = safeGetLocalStorage<StoredLocalAccount[]>(LOCAL_ACCOUNTS_KEY, []);
  const sessionUser = getActiveSessionUser();
  const mapped: UserAccount[] = accounts.map((acc) => {
    const prof = safeGetLocalStorage<MetabolicProfile | null>(getUserScopeKeys(acc.uid).profile, null);
    return {
      uid: acc.uid,
      email: acc.email,
      displayName: acc.displayName,
      photoURL: acc.photoURL || "",
      created_at: acc.created_at,
      onboarded: Boolean(prof?.onboarded),
      isAdmin: acc.isAdmin || isAdminEmail(acc.email),
      metabolic_profile: prof || undefined,
    };
  });

  if (sessionUser && !mapped.some((u) => u.uid === sessionUser.uid)) {
    const prof = safeGetLocalStorage<MetabolicProfile | null>(
      getUserScopeKeys(sessionUser.uid).profile,
      null
    );
    mapped.unshift({
      uid: sessionUser.uid,
      email: sessionUser.email,
      displayName: sessionUser.displayName,
      photoURL: sessionUser.photoURL || "",
      created_at: new Date().toISOString(),
      onboarded: Boolean(prof?.onboarded),
      isAdmin: isAdminEmail(sessionUser.email) || Boolean(prof?.isAdmin),
      metabolic_profile: prof || undefined,
    });
  }

  return mapped;
}

export async function adminFetchAllIssues(): Promise<ComplaintIssue[]> {
  if (supabase && activeSupabaseUser) {
    const { data, error } = await supabase
      .from("issues")
      .select("*")
      .order("created_at", { ascending: false });
    if (!error && data) {
      return data.map((row) => mapIssueRow(String(row.id), row));
    }
  }

  return safeGetLocalStorage<ComplaintIssue[]>(LOCAL_ISSUES_KEY, []).sort((a, b) =>
    b.created_at.localeCompare(a.created_at)
  );
}

export async function adminUpdateIssue(
  issueId: string,
  status: "New" | "Investigating" | "Resolved",
  adminNotes: string
): Promise<void> {
  if (supabase && activeSupabaseUser && !issueId.startsWith("iss-")) {
    await supabase
      .from("issues")
      .update({ status, admin_notes: adminNotes })
      .eq("id", issueId);
    return;
  }

  const current = safeGetLocalStorage<ComplaintIssue[]>(LOCAL_ISSUES_KEY, []);
  const updated = current.map((x) =>
    x.id === issueId ? { ...x, status, admin_notes: adminNotes } : x
  );
  localStorage.setItem(LOCAL_ISSUES_KEY, JSON.stringify(updated));
}

export async function adminSetUserRole(userId: string, isAdmin: boolean): Promise<void> {
  if (supabase && activeSupabaseUser) {
    await supabase.from("users").update({ is_admin: isAdmin }).eq("uid", userId);
    return;
  }

  const accounts = safeGetLocalStorage<StoredLocalAccount[]>(LOCAL_ACCOUNTS_KEY, []);
  const updated = accounts.map((a) => (a.uid === userId ? { ...a, isAdmin } : a));
  localStorage.setItem(LOCAL_ACCOUNTS_KEY, JSON.stringify(updated));
}

export async function adminDeleteUser(userId: string): Promise<void> {
  if (supabase && activeSupabaseUser) {
    await supabase.from("users").delete().eq("uid", userId);
    return;
  }

  const accounts = safeGetLocalStorage<StoredLocalAccount[]>(LOCAL_ACCOUNTS_KEY, []);
  localStorage.setItem(LOCAL_ACCOUNTS_KEY, JSON.stringify(accounts.filter((a) => a.uid !== userId)));
}

export async function adminDeleteIssue(issueId: string): Promise<void> {
  if (supabase && activeSupabaseUser && !issueId.startsWith("iss-")) {
    await supabase.from("issues").delete().eq("id", issueId);
    return;
  }

  const current = safeGetLocalStorage<ComplaintIssue[]>(LOCAL_ISSUES_KEY, []);
  localStorage.setItem(LOCAL_ISSUES_KEY, JSON.stringify(current.filter((x) => x.id !== issueId)));
}

export async function exportAllUserTelemetry() {
  const [profile, nutritionLogs, hydrationLogs, weightLogs] = await Promise.all([
    fetchProfile(),
    fetchNutritionLogs(),
    fetchHydrationLogs(),
    fetchWeightLogs(),
  ]);
  return {
    exportedAt: new Date().toISOString(),
    storageMode: getStorageMode(),
    profile,
    nutritionLogs,
    hydrationLogs,
    weightLogs,
  };
}
