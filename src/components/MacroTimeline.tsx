import React, { useState } from "react";
import { NutritionLog, MetabolicProfile } from "../types";
import { computeMetabolicState } from "../lib/metabolic";
import { getStartOfLocalDaysAgo } from "../lib/dates";
import { Calendar, Trash2, ShieldAlert, ShieldCheck, Check, Edit2, X, Plus } from "lucide-react";

interface MacroTimelineProps {
  nutritionLogs: NutritionLog[];
  profile: MetabolicProfile;
  onDeleteLog: (id: string) => void;
  onUpdateLog: (id: string, updatedLog: NutritionLog) => void;
  onAddLog: (log: Omit<NutritionLog, "id">) => void;
  uxMode?: "simple" | "expert";
}

type IntervalType = "daily" | "weekly" | "monthly";

export default function MacroTimeline({
  nutritionLogs,
  profile,
  onDeleteLog,
  onUpdateLog,
  onAddLog,
  uxMode = "simple",
}: MacroTimelineProps) {
  const [activeInterval, setActiveInterval] = useState<IntervalType>("daily");

  const [showManualAdd, setShowManualAdd] = useState(false);
  const [manualName, setManualName] = useState("");
  const [manualMass, setManualMass] = useState("100");
  const [manualCalories, setManualCalories] = useState("150");
  const [manualProtein, setManualProtein] = useState("10");
  const [manualCarbs, setManualCarbs] = useState("15");
  const [manualFats, setManualFats] = useState("3");
  const [manualSodium, setManualSodium] = useState("50");
  const [manualPotassium, setManualPotassium] = useState("150");
  const [manualFiber, setManualFiber] = useState("2");

  const [editingMealId, setEditingMealId] = useState<string | null>(null);
  const [editMealName, setEditMealName] = useState("");
  const [editMealMass, setEditMealMass] = useState("");
  const [editMealCalories, setEditMealCalories] = useState("");
  const [editMealProtein, setEditMealProtein] = useState("");
  const [editMealCarbs, setEditMealCarbs] = useState("");
  const [editMealFats, setEditMealFats] = useState("");
  const [editMealSodium, setEditMealSodium] = useState("");
  const [editMealPotassium, setEditMealPotassium] = useState("");
  const [editMealFiber, setEditMealFiber] = useState("");
  const [editMealTimestamp, setEditMealTimestamp] = useState("");

  const isSimple = uxMode === "simple";

  const handleStartEditMeal = (log: NutritionLog) => {
    setEditingMealId(log.id);
    setEditMealName(log.standardized_food_item);
    setEditMealMass(log.serving_mass_grams.toString());
    setEditMealCalories(log.energy_kilocalories.toString());
    setEditMealProtein(log.protein_grams.toString());
    setEditMealCarbs(log.carbohydrate_grams.toString());
    setEditMealFats(log.lipid_fats_grams.toString());
    setEditMealSodium(log.sodium_mg.toString());
    setEditMealPotassium(log.potassium_mg.toString());
    setEditMealFiber(log.dietary_fiber_g.toString());
    setEditMealTimestamp(log.timestamp);
  };

  const handleSaveEditMeal = (id: string) => {
    if (!editMealName.trim()) return;
    const nonNeg = (v: string) => {
      const n = parseFloat(v);
      return Number.isFinite(n) && n >= 0 ? n : 0;
    };

    onUpdateLog(id, {
      id,
      timestamp: editMealTimestamp,
      standardized_food_item: editMealName.trim(),
      serving_mass_grams: nonNeg(editMealMass),
      energy_kilocalories: nonNeg(editMealCalories),
      protein_grams: nonNeg(editMealProtein),
      carbohydrate_grams: nonNeg(editMealCarbs),
      lipid_fats_grams: nonNeg(editMealFats),
      sodium_mg: nonNeg(editMealSodium),
      potassium_mg: nonNeg(editMealPotassium),
      dietary_fiber_g: nonNeg(editMealFiber),
    });

    setEditingMealId(null);
  };

  const handleAddManualMeal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualName.trim()) return;
    const nonNeg = (v: string) => {
      const n = parseFloat(v);
      return Number.isFinite(n) && n >= 0 ? n : 0;
    };

    onAddLog({
      timestamp: new Date().toISOString(),
      standardized_food_item: manualName.trim(),
      serving_mass_grams: nonNeg(manualMass),
      energy_kilocalories: nonNeg(manualCalories),
      protein_grams: nonNeg(manualProtein),
      carbohydrate_grams: nonNeg(manualCarbs),
      lipid_fats_grams: nonNeg(manualFats),
      sodium_mg: nonNeg(manualSodium),
      potassium_mg: nonNeg(manualPotassium),
      dietary_fiber_g: nonNeg(manualFiber),
    });

    setManualName("");
    setManualMass("100");
    setManualCalories("150");
    setManualProtein("10");
    setManualCarbs("15");
    setManualFats("3");
    setManualSodium("50");
    setManualPotassium("150");
    setManualFiber("2");
    setShowManualAdd(false);
  };

  const config = computeMetabolicState(profile);

  // Inclusive local-day windows: 1 day (0 days ago), 7 days (6 days ago), 30 days (29 days ago)
  const startOfInterval =
    activeInterval === "daily"
      ? getStartOfLocalDaysAgo(0)
      : activeInterval === "weekly"
        ? getStartOfLocalDaysAgo(6)
        : getStartOfLocalDaysAgo(29);

  const filteredLogs = nutritionLogs.filter((log) => {
    const logDate = new Date(log.timestamp);
    return !isNaN(logDate.getTime()) && logDate >= startOfInterval;
  });

  const round1 = (n: number) => Math.round(n * 10) / 10;
  const totalCalories = Math.round(
    filteredLogs.reduce((sum, item) => sum + item.energy_kilocalories, 0)
  );
  const totalProtein = round1(
    filteredLogs.reduce((sum, item) => sum + item.protein_grams, 0)
  );
  const totalCarbs = round1(
    filteredLogs.reduce((sum, item) => sum + item.carbohydrate_grams, 0)
  );
  const totalFats = round1(
    filteredLogs.reduce((sum, item) => sum + item.lipid_fats_grams, 0)
  );
  const totalSodium = Math.round(
    filteredLogs.reduce((sum, item) => sum + item.sodium_mg, 0)
  );
  const totalPotassium = Math.round(
    filteredLogs.reduce((sum, item) => sum + item.potassium_mg, 0)
  );
  const totalFiber = round1(
    filteredLogs.reduce((sum, item) => sum + item.dietary_fiber_g, 0)
  );

  const modifier = activeInterval === "daily" ? 1 : activeInterval === "weekly" ? 7 : 30;
  const targetCals = config.targetKcal * modifier;
  const targetProtein = config.proteinGrams * modifier;
  const targetFats = config.fatGrams * modifier;
  const targetCarbs = config.carbGrams * modifier;
  const targetPotassium = config.potassiumTargetMg * modifier;
  const targetFiber = config.fiberTargetGrams * modifier;
  const maxSodiumThreshold = config.sodiumLimitMg * modifier;

  // Clinical alert thresholds (avoid false alarms for 1g above target)
  const isSodiumAlert = totalSodium > maxSodiumThreshold;
  const isCalsAlert = totalCalories > targetCals * 1.1;
  const isProteinExcessAlert = totalProtein > Math.max(targetProtein * 1.35, profile.weight_kg * 3.0 * modifier);
  const isFatsLimitAlert = totalFats > targetFats * 1.15;

  const fatsCaloriesTracked = totalFats * 9;
  const minCaloriesForRatioCheck = activeInterval === "daily" ? 500 : 1200;
  const isFatsRatioAlert =
    totalCalories >= minCaloriesForRatioCheck && fatsCaloriesTracked > totalCalories * 0.4;

  const hasAnyAlert =
    isSodiumAlert || isCalsAlert || isProteinExcessAlert || isFatsLimitAlert || isFatsRatioAlert;

  return (
    <div
      className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6"
      id="predictive-macro-dashboard"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-xl font-bold text-slate-100 tracking-tight flex items-center gap-2">
            <Calendar className="h-5 w-5 text-emerald-400" />
            {isSimple ? "Nutrition Summary & Food Log" : "Macro Grid & Micronutrient Safety"}
          </h2>
          <p className="text-sm text-slate-400 mt-0.5">
            {isSimple
              ? "Compare your logged meals against your daily, weekly, and monthly goals."
              : "Cross-reference macronutrient totals and electrolyte thresholds against Mifflin-St Jeor targets."}
          </p>
        </div>

        <div className="bg-slate-950 p-1 rounded-lg border border-slate-800 flex self-start sm:self-center">
          {(["daily", "weekly", "monthly"] as IntervalType[]).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveInterval(tab)}
              className={`px-4 py-1.5 rounded-md text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                activeInterval === tab
                  ? "bg-slate-800 text-emerald-400 font-extrabold shadow-sm"
                  : "text-slate-400 hover:text-slate-100"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Safety Alert Banner */}
      {hasAnyAlert ? (
        <div className="p-4 bg-amber-950/40 border border-amber-900/60 rounded-xl space-y-2">
          <div className="flex items-center gap-2 text-amber-400">
            <ShieldAlert className="h-5 w-5" />
            <h3 className="text-xs font-black uppercase tracking-wider">
              {isSimple ? "Nutrition Threshold Notices" : "Nutritional Threshold Alerts"}
            </h3>
          </div>
          <div className="text-xs text-slate-300 space-y-1.5 pl-7">
            {isCalsAlert && (
              <p>
                <strong className="text-amber-300">Calorie Surplus:</strong> Tracked intake is{" "}
                <span className="font-mono">{totalCalories - targetCals} kcal</span> above your{" "}
                {activeInterval} target ({targetCals} kcal).
              </p>
            )}
            {isProteinExcessAlert && (
              <p>
                <strong className="text-amber-300">High Protein Load:</strong> Intake ({totalProtein}g) is well above your{" "}
                {Math.round(targetProtein)}g target ceiling. Ensure adequate hydration.
              </p>
            )}
            {isFatsLimitAlert && (
              <p>
                <strong className="text-amber-300">Fat Target Exceeded:</strong> Logged fats ({totalFats}g) exceed your{" "}
                {Math.round(targetFats)}g target by{" "}
                <span className="font-mono">{Math.round(totalFats - targetFats)}g</span>.
              </p>
            )}
            {isFatsRatioAlert && !isFatsLimitAlert && (
              <p>
                <strong className="text-amber-300">High Fat Share:</strong> Fats account for{" "}
                <span className="font-mono">
                  {Math.round((fatsCaloriesTracked / Math.max(1, totalCalories)) * 100)}%
                </span>{" "}
                of logged calories (target allocation is 25%).
              </p>
            )}
            {isSodiumAlert && (
              <p>
                <strong className="text-amber-300">Sodium Limit Exceeded:</strong> Logged{" "}
                <span className="font-mono">{totalSodium} mg</span> vs. the{" "}
                <strong className="text-white">{maxSodiumThreshold} mg</strong> recommended limit.
              </p>
            )}
          </div>
        </div>
      ) : (
        <div className="p-3 bg-emerald-950/20 border border-emerald-900/30 rounded-xl flex items-center gap-2.5 text-xs text-slate-300">
          <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>
            All tracked calories, macros, and sodium levels are within your {activeInterval} guidelines.
          </span>
        </div>
      )}

      {/* Main Aggregated Macro Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Caloric balance */}
        <div
          className={`p-4 rounded-xl border stat-card-accent-border transition ${
            isCalsAlert ? "bg-amber-950/20 border-amber-800" : "bg-slate-950 border-slate-850"
          }`}
        >
          <div className="flex justify-between items-start">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
              Energy Balance
            </span>
            <span
              className={`text-[10px] font-bold rounded px-1.5 py-0.5 font-mono ${
                isCalsAlert ? "bg-amber-900/60 text-amber-300" : "bg-blue-900/30 text-blue-400"
              }`}
            >
              {Math.round((totalCalories / Math.max(1, targetCals)) * 100)}%
            </span>
          </div>
          <div className="mt-2 text-2xl font-black font-mono text-slate-100 flex items-baseline gap-1">
            {totalCalories}{" "}
            <span className="text-xs font-normal text-slate-500">/ {targetCals} kcal</span>
          </div>
          <div className="mt-3 w-full bg-slate-900 h-1.5 rounded overflow-hidden">
            <div
              className={`h-full transition-all duration-500 ${
                isCalsAlert ? "bg-amber-500" : "bg-blue-500"
              }`}
              style={{
                width: `${Math.min(100, (totalCalories / Math.max(1, targetCals)) * 100)}%`,
              }}
            />
          </div>
        </div>

        {/* Protein */}
        <div
          className={`p-4 rounded-xl border transition ${
            isProteinExcessAlert ? "bg-amber-950/20 border-amber-800" : "border-slate-850 bg-slate-950"
          } stat-card-accent-border`}
        >
          <div className="flex justify-between items-start">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
              Protein Target
              {isProteinExcessAlert && <ShieldAlert className="h-3.5 w-3.5 text-amber-500" />}
            </span>
            <span
              className={`text-[10px] font-bold rounded px-1.5 py-0.5 font-mono ${
                isProteinExcessAlert
                  ? "bg-amber-900/60 text-amber-300"
                  : "bg-blue-900/20 text-blue-400"
              }`}
            >
              {Math.round((totalProtein / Math.max(1, targetProtein)) * 100)}%
            </span>
          </div>
          <div className="mt-2 text-2xl font-black font-mono text-slate-100 flex items-baseline gap-1">
            {totalProtein}g{" "}
            <span className="text-xs font-normal text-slate-500">
              / {Math.round(targetProtein)}g
            </span>
          </div>
          <div className="mt-3 w-full bg-slate-900 h-1.5 rounded overflow-hidden">
            <div
              className={`h-full transition-all duration-500 ${
                isProteinExcessAlert ? "bg-amber-500" : "bg-blue-500"
              }`}
              style={{
                width: `${Math.min(100, (totalProtein / Math.max(1, targetProtein)) * 100)}%`,
              }}
            />
          </div>
        </div>

        {/* Carbohydrates */}
        <div className="p-4 rounded-xl border border-slate-850 bg-slate-950 stat-card-amber-border">
          <div className="flex justify-between items-start">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
              Carbohydrates
            </span>
            <span className="text-[10px] font-bold rounded px-1.5 py-0.5 bg-amber-950 text-amber-400 font-mono">
              {Math.round((totalCarbs / Math.max(1, targetCarbs)) * 100)}%
            </span>
          </div>
          <div className="mt-2 text-2xl font-black font-mono text-slate-100 flex items-baseline gap-1">
            {totalCarbs}g{" "}
            <span className="text-xs font-normal text-slate-500">
              / {Math.round(targetCarbs)}g
            </span>
          </div>
          <div className="mt-3 w-full bg-slate-900 h-1.5 rounded overflow-hidden">
            <div
              className="h-full bg-amber-500 transition-all duration-500"
              style={{
                width: `${Math.min(100, (totalCarbs / Math.max(1, targetCarbs)) * 100)}%`,
              }}
            />
          </div>
        </div>

        {/* Fats */}
        <div
          className={`p-4 rounded-xl border transition ${
            isFatsLimitAlert || isFatsRatioAlert
              ? "bg-amber-950/20 border-amber-800"
              : "border-slate-850 bg-slate-950"
          } stat-card-green-border`}
        >
          <div className="flex justify-between items-start">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
              Lipid Fats
              {(isFatsLimitAlert || isFatsRatioAlert) && (
                <ShieldAlert className="h-3.5 w-3.5 text-amber-500" />
              )}
            </span>
            <span
              className={`text-[10px] font-bold rounded px-1.5 py-0.5 font-mono ${
                isFatsLimitAlert || isFatsRatioAlert
                  ? "bg-amber-900/60 text-amber-300"
                  : "bg-emerald-950/50 text-blue-400"
              }`}
            >
              {Math.round((totalFats / Math.max(1, targetFats)) * 100)}%
            </span>
          </div>
          <div className="mt-2 text-2xl font-black font-mono text-slate-100 flex items-baseline gap-1">
            {totalFats}g{" "}
            <span className="text-xs font-normal text-slate-500">/ {Math.round(targetFats)}g</span>
          </div>
          <div className="mt-3 w-full bg-slate-900 h-1.5 rounded overflow-hidden">
            <div
              className={`h-full transition-all duration-500 ${
                isFatsLimitAlert || isFatsRatioAlert ? "bg-amber-500" : "bg-blue-500"
              }`}
              style={{
                width: `${Math.min(100, (totalFats / Math.max(1, targetFats)) * 100)}%`,
              }}
            />
          </div>
        </div>
      </div>

      {/* Minerals and Fiber Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-slate-850 pt-5">
        <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-850 flex items-center justify-between">
          <div>
            <span className="block text-[9px] uppercase tracking-wider text-slate-500">
              Sodium (Limit {maxSodiumThreshold} mg)
            </span>
            <span
              className={`text-base font-extrabold font-mono mt-0.5 block ${
                isSodiumAlert ? "text-amber-400" : "text-slate-200"
              }`}
            >
              {totalSodium} mg
            </span>
          </div>
          <div
            className={`text-[10px] font-bold px-2.5 py-1 rounded-md ${
              isSodiumAlert
                ? "bg-amber-950/60 text-amber-300 border border-amber-900"
                : "bg-slate-900 text-emerald-400"
            }`}
          >
            {isSodiumAlert ? "HIGH" : "WITHIN LIMIT"}
          </div>
        </div>

        <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-850 flex items-center justify-between">
          <div>
            <span className="block text-[9px] uppercase tracking-wider text-slate-500">
              Potassium (Target {targetPotassium} mg)
            </span>
            <span className="text-base font-extrabold text-slate-200 font-mono mt-0.5 block">
              {totalPotassium} mg
            </span>
          </div>
          <div
            className={`text-[10px] font-bold px-2.5 py-1 rounded-md ${
              totalPotassium >= targetPotassium
                ? "bg-emerald-950/60 text-emerald-400"
                : "bg-slate-900 text-slate-400"
            }`}
          >
            {Math.round((totalPotassium / Math.max(1, targetPotassium)) * 100)}%
          </div>
        </div>

        <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-850 flex items-center justify-between">
          <div>
            <span className="block text-[9px] uppercase tracking-wider text-slate-500">
              Dietary Fiber (Target {targetFiber}g)
            </span>
            <span className="text-base font-extrabold text-slate-200 font-mono mt-0.5 block">
              {totalFiber} g
            </span>
          </div>
          <div
            className={`text-[10px] font-bold px-2.5 py-1 rounded-md ${
              totalFiber >= targetFiber
                ? "bg-emerald-950/60 text-emerald-400"
                : "bg-slate-900 text-slate-400"
            }`}
          >
            {Math.round((totalFiber / Math.max(1, targetFiber)) * 100)}%
          </div>
        </div>
      </div>

      {/* Nutrition Ledger */}
      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
            Logged Meals ({filteredLogs.length} {filteredLogs.length === 1 ? "entry" : "entries"})
          </h3>
          <button
            type="button"
            onClick={() => setShowManualAdd(!showManualAdd)}
            className="text-xs bg-slate-950 border border-slate-800 hover:border-emerald-500 rounded px-2.5 py-1 text-slate-200 transition-all font-semibold flex items-center gap-1 cursor-pointer"
          >
            {showManualAdd ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
            {showManualAdd ? "Cancel" : "Log Food Manually"}
          </button>
        </div>

        {showManualAdd && (
          <form
            onSubmit={handleAddManualMeal}
            className="bg-slate-950 border border-slate-850 p-4 rounded-xl space-y-3 animate-fadeIn my-2.5"
          >
            <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
              Add Manual Nutrition Entry
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
              <div className="md:col-span-2">
                <label className="block text-[10px] text-slate-500 uppercase font-black tracking-wider mb-1">
                  Food Item *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Grilled Salmon Fillet"
                  className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 focus:outline-none focus:border-emerald-500 font-sans text-slate-100 placeholder-slate-600"
                  value={manualName}
                  onChange={(e) => setManualName(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500 uppercase font-black tracking-wider mb-1">
                  Serving Mass (g) *
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 focus:outline-none focus:border-emerald-500 font-mono text-slate-100"
                  value={manualMass}
                  onChange={(e) => setManualMass(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500 uppercase font-black tracking-wider mb-1">
                  Energy (kcal) *
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 focus:outline-none focus:border-emerald-500 font-mono text-slate-100"
                  value={manualCalories}
                  onChange={(e) => setManualCalories(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 md:grid-cols-6 gap-3 text-xs">
              <div>
                <label className="block text-[10px] text-slate-500 uppercase tracking-widest mb-1">
                  Protein (g)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.1"
                  className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 focus:outline-none focus:border-emerald-500 font-mono text-slate-100"
                  value={manualProtein}
                  onChange={(e) => setManualProtein(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500 uppercase tracking-widest mb-1">
                  Carbs (g)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.1"
                  className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 focus:outline-none focus:border-emerald-500 font-mono text-slate-100"
                  value={manualCarbs}
                  onChange={(e) => setManualCarbs(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500 uppercase tracking-widest mb-1">
                  Fats (g)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.1"
                  className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 focus:outline-none focus:border-emerald-500 font-mono text-slate-100"
                  value={manualFats}
                  onChange={(e) => setManualFats(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500 uppercase tracking-widest mb-1">
                  Sodium (mg)
                </label>
                <input
                  type="number"
                  min="0"
                  className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 focus:outline-none focus:border-emerald-500 font-mono text-slate-100"
                  value={manualSodium}
                  onChange={(e) => setManualSodium(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500 uppercase tracking-widest mb-1">
                  Potassium (mg)
                </label>
                <input
                  type="number"
                  min="0"
                  className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 focus:outline-none focus:border-emerald-500 font-mono text-slate-100"
                  value={manualPotassium}
                  onChange={(e) => setManualPotassium(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500 uppercase tracking-widest mb-1">
                  Fiber (g)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.1"
                  className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 focus:outline-none focus:border-emerald-500 font-mono text-slate-100"
                  value={manualFiber}
                  onChange={(e) => setManualFiber(e.target.value)}
                />
              </div>
            </div>

            <div className="flex justify-end pt-1.5 font-sans">
              <button
                type="submit"
                className="bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 hover:text-emerald-300 font-bold px-4 py-2 rounded-lg text-xs tracking-wider uppercase flex items-center gap-1.5 transition active:scale-95 cursor-pointer"
              >
                <Plus className="h-4 w-4" /> Save Entry
              </button>
            </div>
          </form>
        )}

        {filteredLogs.length === 0 ? (
          <div className="bg-slate-950 border border-slate-850 rounded-xl p-6 text-center text-slate-500 text-xs">
            No meals logged for this interval yet. Use the meal parser above or add an entry manually.
          </div>
        ) : (
          <div className="overflow-x-auto border border-slate-800 rounded-lg bg-slate-950 max-h-[420px] overflow-y-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900 text-slate-400 uppercase tracking-widest text-[9px] border-b border-slate-800">
                <tr>
                  <th className="p-3">Logged Date/Time</th>
                  <th className="p-3">Food Item</th>
                  <th className="p-3 text-right">Mass</th>
                  <th className="p-3 text-right">Energy</th>
                  <th className="p-3 text-right">Macros (P / C / F)</th>
                  <th className="p-3 text-right">Minerals (Na / K)</th>
                  <th className="p-3 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-850 text-slate-300">
                {filteredLogs.map((log) =>
                  editingMealId === log.id ? (
                    <tr key={log.id} className="bg-slate-900/60 font-sans">
                      <td colSpan={7} className="p-4 border-y border-emerald-500/20">
                        <div className="space-y-4">
                          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                            <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                              <Edit2 className="h-4 w-4" /> Edit Food Entry
                            </span>
                            <span className="text-[10px] text-slate-500 font-mono">
                              {new Date(log.timestamp).toLocaleDateString([], {
                                month: "short",
                                day: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
                            <div className="md:col-span-2">
                              <label className="block text-[9px] text-slate-500 uppercase font-black tracking-wider mb-1">
                                Food Item *
                              </label>
                              <input
                                type="text"
                                required
                                className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-slate-100 focus:outline-none focus:border-emerald-500"
                                value={editMealName}
                                onChange={(e) => setEditMealName(e.target.value)}
                              />
                            </div>
                            <div>
                              <label className="block text-[9px] text-slate-500 uppercase font-black tracking-wider mb-1">
                                Mass (g) *
                              </label>
                              <input
                                type="number"
                                min="0"
                                required
                                className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 focus:outline-none focus:border-emerald-500 font-mono text-slate-100"
                                value={editMealMass}
                                onChange={(e) => setEditMealMass(e.target.value)}
                              />
                            </div>
                            <div>
                              <label className="block text-[9px] text-slate-500 uppercase font-black tracking-wider mb-1">
                                Energy (kcal) *
                              </label>
                              <input
                                type="number"
                                min="0"
                                required
                                className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 focus:outline-none focus:border-emerald-500 font-mono text-slate-100"
                                value={editMealCalories}
                                onChange={(e) => setEditMealCalories(e.target.value)}
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-3 md:grid-cols-6 gap-3 text-xs">
                            <div>
                              <label className="block text-[9px] text-slate-500 uppercase font-bold mb-1">
                                Protein (g)
                              </label>
                              <input
                                type="number"
                                min="0"
                                step="0.1"
                                className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1 focus:outline-none focus:border-emerald-500 font-mono text-slate-100"
                                value={editMealProtein}
                                onChange={(e) => setEditMealProtein(e.target.value)}
                              />
                            </div>
                            <div>
                              <label className="block text-[9px] text-slate-500 uppercase font-bold mb-1">
                                Carbs (g)
                              </label>
                              <input
                                type="number"
                                min="0"
                                step="0.1"
                                className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1 focus:outline-none focus:border-emerald-500 font-mono text-slate-100"
                                value={editMealCarbs}
                                onChange={(e) => setEditMealCarbs(e.target.value)}
                              />
                            </div>
                            <div>
                              <label className="block text-[9px] text-slate-500 uppercase font-bold mb-1">
                                Fats (g)
                              </label>
                              <input
                                type="number"
                                min="0"
                                step="0.1"
                                className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1 focus:outline-none focus:border-emerald-500 font-mono text-slate-100"
                                value={editMealFats}
                                onChange={(e) => setEditMealFats(e.target.value)}
                              />
                            </div>
                            <div>
                              <label className="block text-[9px] text-slate-500 uppercase font-bold mb-1">
                                Sodium (mg)
                              </label>
                              <input
                                type="number"
                                min="0"
                                className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1 focus:outline-none focus:border-emerald-500 font-mono text-slate-100"
                                value={editMealSodium}
                                onChange={(e) => setEditMealSodium(e.target.value)}
                              />
                            </div>
                            <div>
                              <label className="block text-[9px] text-slate-500 uppercase font-bold mb-1">
                                Potassium (mg)
                              </label>
                              <input
                                type="number"
                                min="0"
                                className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1 focus:outline-none focus:border-emerald-500 font-mono text-slate-100"
                                value={editMealPotassium}
                                onChange={(e) => setEditMealPotassium(e.target.value)}
                              />
                            </div>
                            <div>
                              <label className="block text-[9px] text-slate-500 uppercase font-bold mb-1">
                                Fiber (g)
                              </label>
                              <input
                                type="number"
                                min="0"
                                step="0.1"
                                className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1 focus:outline-none focus:border-emerald-500 font-mono text-slate-100"
                                value={editMealFiber}
                                onChange={(e) => setEditMealFiber(e.target.value)}
                              />
                            </div>
                          </div>

                          <div className="flex justify-end gap-2 text-xs">
                            <button
                              type="button"
                              onClick={() => handleSaveEditMeal(log.id)}
                              className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold px-3 py-1.5 rounded-lg flex items-center gap-1 cursor-pointer transition active:scale-95"
                            >
                              <Check className="h-3.5 w-3.5" /> Save Changes
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingMealId(null)}
                              className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-slate-400 hover:text-slate-300 font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <X className="h-3.5 w-3.5" /> Cancel
                            </button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    <tr key={log.id} className="hover:bg-slate-900/30">
                      <td className="p-3 font-mono text-slate-400">
                        {new Date(log.timestamp).toLocaleDateString([], {
                          month: "short",
                          day: "numeric",
                        })}{" "}
                        at{" "}
                        {new Date(log.timestamp).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </td>
                      <td className="p-3 font-semibold text-slate-200">
                        {log.standardized_food_item}
                      </td>
                      <td className="p-3 text-right font-mono">{log.serving_mass_grams}g</td>
                      <td className="p-3 text-right font-extrabold text-emerald-400 font-mono">
                        {log.energy_kilocalories} kcal
                      </td>
                      <td className="p-3 text-right font-mono text-slate-400">
                        <span className="text-red-400">{log.protein_grams}g</span> /{" "}
                        <span className="text-blue-400">{log.carbohydrate_grams}g</span> /{" "}
                        <span className="text-yellow-500">{log.lipid_fats_grams}g</span>
                      </td>
                      <td className="p-3 text-right font-mono text-slate-500">
                        {log.sodium_mg}mg / {log.potassium_mg}mg
                      </td>
                      <td className="p-3 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleStartEditMeal(log)}
                            className="text-slate-500 hover:text-emerald-400 p-1 rounded hover:bg-slate-900 transition cursor-pointer"
                            title="Edit meal"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteLog(log.id)}
                            className="text-slate-500 hover:text-red-400 p-1 rounded hover:bg-slate-900 transition cursor-pointer"
                            title="Delete entry"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
