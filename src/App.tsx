import React, { useState, useEffect, useCallback } from "react";
import OnboardingForm from "./components/OnboardingForm";
import DailyGoalSummary from "./components/DailyGoalSummary";
import NutritionParser from "./components/NutritionParser";
import WaterCup from "./components/WaterCup";
import MacroTimeline from "./components/MacroTimeline";
import WeightChart from "./components/WeightChart";
import HydrationChart from "./components/HydrationChart";
import AcuityTracker from "./components/AcuityTracker";
import MetabolicAnalyzer from "./components/MetabolicAnalyzer";
import AuthScreen from "./components/AuthScreen";
import AdminConsole from "./components/AdminConsole";

import type { User as SupabaseUser } from "@supabase/supabase-js";
import { supabase, isSupabaseConfigured } from "./lib/supabase";

import {
  fetchProfile,
  storeProfile,
  fetchNutritionLogs,
  addNutritionEntry,
  deleteNutritionEntry,
  fetchHydrationLogs,
  addHydrationEntry,
  deleteHydrationEntry,
  fetchWeightLogs,
  addWeightEntry,
  deleteWeightEntry,
  updateNutritionEntry,
  updateHydrationEntry,
  updateWeightEntry,
  setActiveSupabaseSession,
  LocalSessionUser,
} from "./lib/storage";

import { MetabolicProfile, NutritionLog, HydrationLog, WeightLog } from "./types";
import { computeMetabolicState } from "./lib/metabolic";
import {
  Activity,
  Sun,
  Moon,
  LayoutDashboard,
  Utensils,
  Droplet,
  TrendingUp,
  Brain,
  Settings,
  LogOut,
  Shield,
  Sliders,
  X,
} from "lucide-react";

const HOLOGRAM_PRESETS = [
  {
    id: "preset_cyan_core",
    name: "Cyan Core",
    color: "from-cyan-500 to-blue-600",
    glyph: "◈",
  },
  {
    id: "preset_emerald_helix",
    name: "Emerald Helix",
    color: "from-emerald-400 to-teal-600",
    glyph: "🧬",
  },
  {
    id: "preset_amber_quantum",
    name: "Amber Node",
    color: "from-amber-400 to-orange-600",
    glyph: "⚛",
  },
  {
    id: "preset_magenta_shield",
    name: "Magenta Matrix",
    color: "from-fuchsia-500 to-rose-600",
    glyph: "🛡",
  },
];

type AppTab = "dashboard" | "nutrition" | "hydration" | "weight" | "analyzer" | "profile" | "admin";

export default function App() {
  const [supabaseUser, setSupabaseUser] = useState<SupabaseUser | null>(null);
  const [localSessionUser, setLocalSessionUser] = useState<LocalSessionUser | null>(() => {
    try {
      const saved = localStorage.getItem("sandbox_user_session");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [authInitialized, setAuthInitialized] = useState(false);

  const activeUser = supabaseUser
    ? {
        uid: supabaseUser.id,
        email: supabaseUser.email || "",
        displayName:
          (supabaseUser.user_metadata as Record<string, string | undefined>)?.full_name ||
          (supabaseUser.user_metadata as Record<string, string | undefined>)?.display_name ||
          supabaseUser.email ||
          "User",
        photoURL:
          (supabaseUser.user_metadata as Record<string, string | undefined>)?.avatar_url ||
          "preset:preset_cyan_core",
        isDemo: false,
      }
    : localSessionUser;

  const [profile, setProfile] = useState<MetabolicProfile | null>(null);
  const [nutritionLogs, setNutritionLogs] = useState<NutritionLog[]>([]);
  const [hydrationLogs, setHydrationLogs] = useState<HydrationLog[]>([]);
  const [weightLogs, setWeightLogs] = useState<WeightLog[]>([]);
  const [isInitialLoading, setIsInitialLoading] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);

  const [activeTab, setActiveTab] = useState<AppTab>("dashboard");
  const [dbRefreshCount, setDbRefreshCount] = useState(0);

  const [theme, setTheme] = useState<"dark" | "light">(() => {
    const saved = localStorage.getItem("theme");
    return saved === "light" ? "light" : "dark";
  });

  const [uxMode, setUxMode] = useState<"simple" | "expert">(() => {
    const saved = localStorage.getItem("uxMode");
    return saved === "expert" ? "expert" : "simple";
  });

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthInitialized(true);
      return;
    }

    supabase.auth
      .getSession()
      .then(({ data }) => {
        const user = data.session?.user ?? null;
        setActiveSupabaseSession(user);
        setSupabaseUser(user);
        if (user) {
          localStorage.removeItem("sandbox_user_session");
          setLocalSessionUser(null);
        }
        setAuthInitialized(true);
        setDbRefreshCount((c) => c + 1);
      })
      .catch(() => setAuthInitialized(true));

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const user = session?.user ?? null;
      setActiveSupabaseSession(user);
      setSupabaseUser(user);
      if (user) {
        localStorage.removeItem("sandbox_user_session");
        setLocalSessionUser(null);
      }
      setAuthInitialized(true);
      setDbRefreshCount((c) => c + 1);
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    localStorage.setItem("uxMode", uxMode);
  }, [uxMode]);

  useEffect(() => {
    if (theme === "light") {
      document.documentElement.classList.add("light");
    } else {
      document.documentElement.classList.remove("light");
    }
    localStorage.setItem("theme", theme);
  }, [theme]);

  const loadAllData = useCallback(async (showSpinner: boolean) => {
    if (showSpinner) setIsInitialLoading(true);
    try {
      const [prof, nutrition, hydration, weight] = await Promise.all([
        fetchProfile(),
        fetchNutritionLogs(),
        fetchHydrationLogs(),
        fetchWeightLogs(),
      ]);
      setProfile(prof);
      setNutritionLogs(nutrition);
      setHydrationLogs(hydration);
      setWeightLogs(weight);
    } catch (e) {
      console.error("Failed to load user data:", e);
    } finally {
      setIsInitialLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authInitialized && !localSessionUser) return;
    if (!activeUser) return;
    loadAllData(profile === null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dbRefreshCount, activeUser?.uid, authInitialized]);

  const syncProfileWeightToLatestLog = async (updatedLogs: WeightLog[]) => {
    if (!profile || updatedLogs.length === 0) return;
    const sorted = [...updatedLogs].sort((a, b) => a.date.localeCompare(b.date));
    const latestWeight = sorted[sorted.length - 1].weight_kg;
    if (latestWeight !== profile.weight_kg) {
      const nextProfile: MetabolicProfile = { ...profile, weight_kg: latestWeight };
      setProfile(nextProfile);
      await storeProfile(nextProfile, false);
    }
  };

  const handleProfileSave = async (updatedProfile: MetabolicProfile) => {
    const savedProfile: MetabolicProfile = { ...updatedProfile, onboarded: true };
    setProfile(savedProfile);
    await storeProfile(savedProfile, true);
    const weight = await fetchWeightLogs();
    setWeightLogs(weight);
  };

  const handleCommitLogs = async (newLogs: Omit<NutritionLog, "id">[]) => {
    const created: NutritionLog[] = [];
    for (const log of newLogs) {
      created.push(await addNutritionEntry(log));
    }
    setNutritionLogs((prev) =>
      [...created, ...prev].sort((a, b) => b.timestamp.localeCompare(a.timestamp))
    );
  };

  const handleAddSingleNutritionLog = async (log: Omit<NutritionLog, "id">) => {
    const created = await addNutritionEntry(log);
    setNutritionLogs((prev) =>
      [created, ...prev].sort((a, b) => b.timestamp.localeCompare(a.timestamp))
    );
  };

  const handleDeleteNutritionLog = async (id: string) => {
    setNutritionLogs((prev) => prev.filter((x) => x.id !== id));
    await deleteNutritionEntry(id);
  };

  const handleUpdateNutritionLog = async (id: string, updatedLog: NutritionLog) => {
    setNutritionLogs((prev) => prev.map((x) => (x.id === id ? updatedLog : x)));
    await updateNutritionEntry(id, updatedLog);
  };

  const handleLogHydration = async (volumeMl: number) => {
    const created = await addHydrationEntry(volumeMl);
    setHydrationLogs((prev) =>
      [created, ...prev].sort((a, b) => b.timestamp.localeCompare(a.timestamp))
    );
  };

  const handleUpdateHydrationLog = async (id: string, volumeMl: number, timestamp: string) => {
    setHydrationLogs((prev) =>
      prev
        .map((x) => (x.id === id ? { ...x, volume_ml: volumeMl, timestamp } : x))
        .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
    );
    await updateHydrationEntry(id, volumeMl, timestamp);
  };

  const handleDeleteHydrationLog = async (id: string) => {
    setHydrationLogs((prev) => prev.filter((x) => x.id !== id));
    await deleteHydrationEntry(id);
  };

  const handleAddWeightLog = async (dateStr: string, weightKg: number) => {
    const created = await addWeightEntry(dateStr, weightKg);
    const updated = [...weightLogs.filter((x) => x.date !== dateStr && x.id !== created.id), created].sort(
      (a, b) => a.date.localeCompare(b.date)
    );
    setWeightLogs(updated);
    await syncProfileWeightToLatestLog(updated);
  };

  const handleUpdateWeightLog = async (id: string, weightKg: number, dateStr: string) => {
    const updated = weightLogs
      .map((x) => (x.id === id ? { ...x, weight_kg: weightKg, date: dateStr } : x))
      .sort((a, b) => a.date.localeCompare(b.date));
    setWeightLogs(updated);
    await updateWeightEntry(id, weightKg, dateStr);
    await syncProfileWeightToLatestLog(updated);
  };

  const handleDeleteWeightLog = async (id: string) => {
    const updated = weightLogs.filter((x) => x.id !== id);
    setWeightLogs(updated);
    await deleteWeightEntry(id);
    await syncProfileWeightToLatestLog(updated);
  };

  const handleSignOut = async () => {
    try {
      if (supabase && supabaseUser) {
        await supabase.auth.signOut();
      }
    } catch (e) {
      console.warn("Sign-out warning:", e);
    } finally {
      setActiveSupabaseSession(null);
      setSupabaseUser(null);
      localStorage.removeItem("sandbox_user_session");
      setLocalSessionUser(null);
      setProfile(null);
      setNutritionLogs([]);
      setHydrationLogs([]);
      setWeightLogs([]);
      setActiveTab("dashboard");
      setBannerDismissed(false);
      setIsInitialLoading(false);
    }
  };

  const handleLocalSessionStart = (sessionUser: LocalSessionUser) => {
    localStorage.setItem("sandbox_user_session", JSON.stringify(sessionUser));
    setLocalSessionUser(sessionUser);
    setProfile(null);
    setBannerDismissed(false);
    setDbRefreshCount((c) => c + 1);
  };

  if (!authInitialized && !localSessionUser) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center space-y-4 font-sans text-slate-300">
        <Activity className="h-10 w-10 text-emerald-400 animate-spin" />
        <div className="text-center">
          <p className="text-sm font-semibold text-slate-100 uppercase tracking-widest">
            METABOLIC TECH
          </p>
          <p className="text-xs text-slate-500 mt-1">Loading...</p>
        </div>
      </div>
    );
  }

  if (!activeUser) {
    return (
      <AuthScreen
        onAuthSuccess={() => setDbRefreshCount((c) => c + 1)}
        onLocalSessionStart={handleLocalSessionStart}
      />
    );
  }

  if (isInitialLoading || !profile) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center space-y-4 font-sans text-slate-300">
        <Activity className="h-10 w-10 text-emerald-400 animate-spin" />
        <div className="text-center">
          <p className="text-sm font-semibold text-slate-100 uppercase tracking-widest">
            METABOLIC TECH
          </p>
          <p className="text-xs text-slate-400 mt-1">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  const stateCalcs = computeMetabolicState(profile);

  const renderAvatar = () => {
    const photo = activeUser?.photoURL;
    if (!photo) {
      return (
        <div className="h-9 w-9 rounded-full bg-slate-800 border border-slate-700 text-slate-300 flex items-center justify-center text-xs font-black uppercase font-mono">
          {activeUser?.displayName ? activeUser.displayName.substring(0, 2) : "US"}
        </div>
      );
    }

    if (photo.startsWith("preset:")) {
      const presetId = photo.substring(7);
      const preset = HOLOGRAM_PRESETS.find((p) => p.id === presetId) || HOLOGRAM_PRESETS[0];
      return (
        <div
          title={preset.name}
          className={`h-9 w-9 rounded-full bg-gradient-to-br ${preset.color} flex items-center justify-center text-xs text-white border border-slate-700 font-extrabold shadow`}
        >
          {preset.glyph}
        </div>
      );
    }

    return (
      <img
        src={photo}
        alt="Profile avatar"
        className="h-9 w-9 rounded-full object-cover border border-slate-700 shadow"
        referrerPolicy="no-referrer"
      />
    );
  };

  return (
    <div className="min-h-screen bg-slate-950 font-sans text-slate-200 antialiased selection:bg-emerald-500 selection:text-slate-950 flex flex-col">
      {/* Header */}
      <header className="border-b border-slate-900 bg-slate-950/90 sticky top-0 z-50 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-emerald-500/10 p-2 rounded-xl border border-emerald-500/20">
              <Activity className="h-6 w-6 text-emerald-400" />
            </div>
            <div>
              <span className="text-sm font-black text-slate-100 tracking-tight uppercase block">
                METABOLIC TECH
              </span>
              <span className="text-[10px] text-slate-500 font-mono tracking-widest uppercase block">
                Nutrition, Hydration &amp; Metabolic Analytics
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <div className="hidden lg:flex items-center gap-6 text-xs border-r border-slate-900 pr-4">
              <div className="text-right">
                <span className="block text-[9px] text-slate-500 uppercase tracking-wider font-mono">
                  User
                </span>
                <span className="font-extrabold text-slate-200">
                  {profile.name || activeUser.displayName}
                </span>
              </div>
              <div className="text-right font-mono">
                <span className="block text-[9px] text-slate-500 uppercase tracking-wider">
                  Target / BMR
                </span>
                <span className="font-black text-emerald-400">
                  {stateCalcs.targetKcal}{" "}
                  <span className="text-slate-500 font-normal">/ {stateCalcs.bmr} kcal</span>
                </span>
              </div>
            </div>

            <div
              className="flex bg-slate-900 border border-slate-800 p-0.5 rounded-lg text-xs font-semibold relative select-none shrink-0"
              id="ux-mode-pill"
            >
              <button
                type="button"
                onClick={() => setUxMode("simple")}
                className={`px-3 py-1.5 rounded-md transition duration-150 cursor-pointer ${
                  uxMode === "simple"
                    ? "bg-emerald-500 text-slate-950 font-bold shadow-md shadow-emerald-500/20"
                    : "text-slate-400 hover:text-slate-200"
                }`}
                title="Everyday friendly labels and guidance"
              >
                Simple
              </button>
              <button
                type="button"
                onClick={() => setUxMode("expert")}
                className={`px-3 py-1.5 rounded-md transition duration-150 cursor-pointer ${
                  uxMode === "expert"
                    ? "bg-emerald-500 text-slate-950 font-bold shadow-md shadow-emerald-500/20"
                    : "text-slate-400 hover:text-slate-200"
                }`}
                title="Clinical nutrition and metabolic terminology"
              >
                Expert
              </button>
            </div>

            <button
              type="button"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="p-2 rounded-lg border border-slate-800 bg-slate-900 hover:bg-slate-850 transition duration-200 focus:outline-none flex items-center justify-center cursor-pointer text-slate-400 hover:text-slate-200 shrink-0"
              title={theme === "dark" ? "Switch to Light Theme" : "Switch to Dark Theme"}
              id="theme-toggler"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-blue-500" />
              )}
            </button>

            <div className="flex items-center gap-2 border-l border-slate-900 pl-3.5 shrink-0">
              {renderAvatar()}
              <button
                type="button"
                onClick={handleSignOut}
                className="p-2 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/10 border border-transparent hover:border-red-500/20 cursor-pointer transition"
                title="Sign Out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Navigation Tabs */}
      <nav className="bg-slate-950/95 border-b border-slate-900 sticky top-16 z-40 shadow-sm backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex space-x-1.5 py-2.5 overflow-x-auto items-center">
            <button
              type="button"
              onClick={() => setActiveTab("dashboard")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition duration-150 whitespace-nowrap cursor-pointer ${
                activeTab === "dashboard"
                  ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 shadow-sm"
                  : "text-slate-400 hover:text-slate-200 border border-transparent hover:bg-slate-900"
              }`}
            >
              <LayoutDashboard className="h-3.5 w-3.5" />
              {uxMode === "simple" ? "Dashboard" : "Overview"}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("analyzer")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition duration-150 whitespace-nowrap cursor-pointer ${
                activeTab === "analyzer"
                  ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 shadow-sm"
                  : "text-slate-400 hover:text-slate-200 border border-transparent hover:bg-slate-900"
              }`}
            >
              <Brain className="h-3.5 w-3.5" />
              {uxMode === "simple" ? "Advisor" : "Analyzer"}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("nutrition")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition duration-150 whitespace-nowrap cursor-pointer ${
                activeTab === "nutrition"
                  ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 shadow-sm"
                  : "text-slate-400 hover:text-slate-200 border border-transparent hover:bg-slate-900"
              }`}
            >
              <Utensils className="h-3.5 w-3.5" />
              {uxMode === "simple" ? "Food" : "Nutrition"}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("hydration")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition duration-150 whitespace-nowrap cursor-pointer ${
                activeTab === "hydration"
                  ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 shadow-sm"
                  : "text-slate-400 hover:text-slate-200 border border-transparent hover:bg-slate-900"
              }`}
            >
              <Droplet className="h-3.5 w-3.5" />
              {uxMode === "simple" ? "Water" : "Hydration"}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("weight")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition duration-150 whitespace-nowrap cursor-pointer ${
                activeTab === "weight"
                  ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 shadow-sm"
                  : "text-slate-400 hover:text-slate-200 border border-transparent hover:bg-slate-900"
              }`}
            >
              <TrendingUp className="h-3.5 w-3.5" />
              {uxMode === "simple" ? "Weight" : "Body Mass"}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("profile")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition duration-150 whitespace-nowrap cursor-pointer ${
                activeTab === "profile"
                  ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 shadow-sm"
                  : "text-slate-400 hover:text-slate-200 border border-transparent hover:bg-slate-900"
              }`}
            >
              <Settings className="h-3.5 w-3.5" />
              {uxMode === "simple" ? "Goals" : "Profile"}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("admin")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition duration-150 whitespace-nowrap cursor-pointer ${
                activeTab === "admin"
                  ? "bg-indigo-500/10 text-indigo-400 border border-indigo-500/25 shadow-sm"
                  : "text-slate-400 hover:text-slate-200 border border-transparent hover:bg-slate-900"
              }`}
            >
              <Shield className="h-3.5 w-3.5 text-indigo-400" />
              {profile.isAdmin
                ? uxMode === "simple"
                  ? "Admin"
                  : "Console"
                : uxMode === "simple"
                  ? "Support"
                  : "Help & Export"}
            </button>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1">
        {!profile.onboarded && !bannerDismissed && activeTab !== "profile" && (
          <div className="mb-6 bg-emerald-500/10 border border-emerald-500/25 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Sliders className="h-5 w-5 text-emerald-400 shrink-0" />
              <div>
                <p className="text-xs font-bold text-slate-100">
                  Personalize your height, weight, age, and fitness goal
                </p>
                <p className="text-[11px] text-slate-400">
                  Current targets use starter defaults (70 kg, 170 cm). Set your measurements so BMR, macros, and water goals match you.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab("profile")}
                className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer transition"
              >
                Set My Goals
              </button>
              <button
                type="button"
                onClick={() => setBannerDismissed(true)}
                className="p-1.5 text-slate-400 hover:text-slate-200 cursor-pointer"
                aria-label="Dismiss setup banner"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        <div className="space-y-8 animate-fadeIn">
          {activeTab === "dashboard" && (
            <>
              <DailyGoalSummary
                nutritionLogs={nutritionLogs}
                hydrationLogs={hydrationLogs}
                stateCalcs={stateCalcs}
                clinicalGoal={profile.clinical_goal}
                uxMode={uxMode}
              />

              <AcuityTracker
                uxMode={uxMode}
                userId={activeUser.uid}
                weightKg={profile.weight_kg}
              />
            </>
          )}

          {activeTab === "analyzer" && (
            <MetabolicAnalyzer
              nutritionLogs={nutritionLogs}
              hydrationLogs={hydrationLogs}
              profile={profile}
              stateCalcs={stateCalcs}
              uxMode={uxMode}
              userId={activeUser.uid}
            />
          )}

          {activeTab === "nutrition" && (
            <>
              <NutritionParser onCommitLogs={handleCommitLogs} uxMode={uxMode} />

              <MacroTimeline
                nutritionLogs={nutritionLogs}
                profile={profile}
                onDeleteLog={handleDeleteNutritionLog}
                onUpdateLog={handleUpdateNutritionLog}
                onAddLog={handleAddSingleNutritionLog}
                uxMode={uxMode}
              />
            </>
          )}

          {activeTab === "hydration" && (
            <>
              <WaterCup
                hydrationLogs={hydrationLogs}
                targetVolumeMl={stateCalcs.hydrationTargetMl}
                onLogHydration={handleLogHydration}
                onDeleteHydration={handleDeleteHydrationLog}
                onUpdateHydration={handleUpdateHydrationLog}
                uxMode={uxMode}
              />

              <HydrationChart
                hydrationLogs={hydrationLogs}
                targetVolumeMl={stateCalcs.hydrationTargetMl}
                uxMode={uxMode}
              />
            </>
          )}

          {activeTab === "weight" && (
            <WeightChart
              weightLogs={weightLogs}
              onAddWeight={handleAddWeightLog}
              onDeleteWeight={handleDeleteWeightLog}
              onUpdateWeight={handleUpdateWeightLog}
              uxMode={uxMode}
              heightCm={profile.height_cm}
            />
          )}

          {activeTab === "profile" && (
            <OnboardingForm initialProfile={profile} onSave={handleProfileSave} uxMode={uxMode} />
          )}

          {activeTab === "admin" && (
            <AdminConsole
              currentUserProfile={profile}
              onRefreshTelemetry={() => setDbRefreshCount((c) => c + 1)}
              uxMode={uxMode}
              activeUserUid={activeUser.uid}
              activeUserEmail={activeUser.email}
            />
          )}
        </div>
      </main>

      <footer className="border-t border-slate-900 bg-slate-950/60 py-5 text-center text-[10px] text-slate-500 font-mono">
        <p className="uppercase tracking-widest leading-relaxed">
          Metabolic Tech · Nutrition, Hydration &amp; Health Analytics
        </p>
      </footer>
    </div>
  );
}
