import React from "react";
import { NutritionLog, HydrationLog, ClinicalGoal } from "../types";
import { MetabolicCalculations } from "../lib/metabolic";
import { isSameLocalDay } from "../lib/dates";
import { Flame, Target, Droplet, Zap, Sparkles, Award } from "lucide-react";

interface DailyGoalSummaryProps {
  nutritionLogs: NutritionLog[];
  hydrationLogs: HydrationLog[];
  stateCalcs: MetabolicCalculations;
  clinicalGoal: ClinicalGoal;
  uxMode?: "simple" | "expert";
}

export default function DailyGoalSummary({
  nutritionLogs,
  hydrationLogs,
  stateCalcs,
  clinicalGoal,
  uxMode = "simple",
}: DailyGoalSummaryProps) {
  const todayNutrition = nutritionLogs.filter((log) => isSameLocalDay(log.timestamp));
  const todayHydration = hydrationLogs.filter((log) => isSameLocalDay(log.timestamp));

  const consumedCalories = Math.round(
    todayNutrition.reduce((sum, item) => sum + item.energy_kilocalories, 0)
  );
  const consumedProtein = todayNutrition.reduce((sum, item) => sum + item.protein_grams, 0);
  const consumedCarbs = todayNutrition.reduce((sum, item) => sum + item.carbohydrate_grams, 0);
  const consumedFats = todayNutrition.reduce((sum, item) => sum + item.lipid_fats_grams, 0);
  const consumedHydration = Math.round(
    todayHydration.reduce((sum, item) => sum + item.volume_ml, 0)
  );

  const goalCalories = stateCalcs.targetKcal;
  const goalProtein = stateCalcs.proteinGrams;
  const goalCarbs = stateCalcs.carbGrams;
  const goalFats = stateCalcs.fatGrams;
  const goalHydration = stateCalcs.hydrationTargetMl;

  const getPercent = (value: number, target: number) =>
    target > 0 ? Math.min(100, Math.round((value / target) * 100)) : 0;

  const caloriesPercent = getPercent(consumedCalories, goalCalories);
  const proteinPercent = getPercent(consumedProtein, goalProtein);
  const carbsPercent = getPercent(consumedCarbs, goalCarbs);
  const fatsPercent = getPercent(consumedFats, goalFats);
  const hydrationPercent = getPercent(consumedHydration, goalHydration);

  const rawTargetPct = goalCalories > 0 ? Math.round((consumedCalories / goalCalories) * 100) : 0;
  const isSimple = uxMode === "simple";

  const formatClinicalGoal = (goal: ClinicalGoal) => {
    switch (goal) {
      case "aggressive_deficit":
        return isSimple ? "Fast Fat Loss Plan" : "Aggressive Caloric Deficit";
      case "moderate_deficit":
        return isSimple ? "Steady Fat Loss Plan" : "Moderate Caloric Deficit";
      case "clean_bulk":
        return isSimple ? "Steady Muscle Gain Plan" : "Clean Metabolic Bulk";
      case "aggressive_surplus":
        return isSimple ? "Fast Weight Gain Plan" : "Aggressive Caloric Surplus";
      default:
        return isSimple ? "Maintain Current Weight" : "Weight Maintenance Baseline";
    }
  };

  const caloriesRemaining = goalCalories - consumedCalories;
  const hydrationRemaining = goalHydration - consumedHydration;

  const isOverCalorieCeiling = consumedCalories > goalCalories * 1.1;
  const isNearTarget = consumedCalories >= goalCalories * 0.85 && !isOverCalorieCeiling;

  const renderCalorieStatusText = () => {
    if (caloriesRemaining > 50) {
      return <span>{caloriesRemaining} kcal remaining</span>;
    }
    if (caloriesRemaining >= -Math.round(goalCalories * 0.1)) {
      return <span className="text-emerald-400 font-bold">On Target!</span>;
    }
    return (
      <span className="text-amber-400 font-bold">
        {Math.abs(caloriesRemaining)} kcal over target
      </span>
    );
  };

  const renderMacroStatus = (consumed: number, goal: number) => {
    const diff = goal - consumed;
    if (diff > 2) {
      return <span>{diff.toFixed(1)}g remaining</span>;
    }
    if (diff >= -goal * 0.15) {
      return <span className="text-emerald-400 font-bold">Target Met</span>;
    }
    return <span className="text-amber-400 font-bold">{Math.abs(diff).toFixed(1)}g over</span>;
  };

  return (
    <div
      className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6"
      id="metabolic-daily-summary"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-xl font-bold text-slate-100 tracking-tight flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-emerald-400" />
            {isSimple ? "Your Progress Today" : "Daily Goal Summary"}
          </h2>
          <p className="text-sm text-slate-400 mt-0.5">
            {isSimple
              ? "See how your daily food, water, and calorie targets are adding up."
              : "Real-time status overview of today's caloric, macronutrient, and fluid targets."}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] bg-emerald-950 text-emerald-400 font-mono font-bold px-2.5 py-1 rounded border border-emerald-500/30 uppercase tracking-wider">
            {formatClinicalGoal(clinicalGoal)}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Panel: Target Energy Gauge */}
        <div
          className="lg:col-span-4 p-5 rounded-xl border border-slate-850 bg-slate-950 flex flex-col items-center justify-center text-center space-y-4 relative overflow-hidden"
          id="calibration-radial-gauge"
        >
          <div className="absolute top-3 left-3 flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            <span className="text-[8px] font-mono font-bold text-slate-500 uppercase tracking-widest">
              {isSimple ? "Daily Calorie Pace" : "Target Energy Progress"}
            </span>
          </div>

          <div className="relative flex items-center justify-center mt-3">
            <svg className="w-36 h-36 transform -rotate-90">
              <circle
                cx="72"
                cy="72"
                r="50"
                className="stroke-slate-900"
                strokeWidth="10"
                fill="transparent"
              />
              <circle
                cx="72"
                cy="72"
                r="50"
                className={`${
                  isOverCalorieCeiling
                    ? "stroke-amber-400"
                    : isNearTarget
                      ? "stroke-emerald-400"
                      : "stroke-blue-400"
                } transition-all duration-500 ease-out`}
                strokeWidth="10"
                strokeDasharray={314.16}
                strokeDashoffset={314.16 - (caloriesPercent / 100) * 314.16}
                strokeLinecap="round"
                fill="transparent"
              />
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-2xl font-black text-slate-100 font-mono tracking-tight leading-none">
                {consumedCalories}
              </span>
              <span className="text-[10px] text-slate-400 font-medium tracking-wide mt-0.5">
                of {goalCalories} kcal
              </span>
              <span
                className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-full border mt-1.5 leading-none ${
                  isOverCalorieCeiling
                    ? "bg-amber-950/60 text-amber-400 border-amber-900/40"
                    : isNearTarget
                      ? "bg-emerald-950/60 text-emerald-400 border-emerald-900/40"
                      : "bg-blue-950/60 text-blue-400 border-blue-900/40"
                }`}
              >
                {rawTargetPct}%
              </span>
            </div>
          </div>

          <div className="space-y-1 select-none">
            <h3 className="text-xs font-bold text-slate-200">
              {isSimple ? "Food Intake vs. Your Goal" : "Intake vs. Prescribed Target"}
            </h3>
            <p className="text-[11px] text-slate-400 font-sans leading-normal max-w-xs mx-auto">
              {isOverCalorieCeiling ? (
                <span className="text-amber-400 font-semibold">
                  Above target: {consumedCalories - goalCalories} kcal over your {goalCalories} kcal goal (TDEE: {stateCalcs.tdee} kcal).
                </span>
              ) : isNearTarget ? (
                <span className="text-emerald-400 font-semibold">
                  Right on target: intake closely matches your {goalCalories} kcal daily plan (TDEE: {stateCalcs.tdee} kcal).
                </span>
              ) : (
                <span className="text-slate-400">
                  {goalCalories - consumedCalories} kcal remaining toward your {goalCalories} kcal goal (TDEE: {stateCalcs.tdee} kcal).
                </span>
              )}
            </p>
          </div>
        </div>

        {/* Right Panel: Detailed Metric Cards */}
        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
          {/* Calories */}
          <div className="p-4 rounded-xl border border-slate-850 bg-slate-950 relative overflow-hidden flex flex-col justify-between min-h-[140px] stat-card-accent-border">
            <div className="flex justify-between items-start">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1">
                <Flame className="h-3.5 w-3.5 text-orange-400" /> {isSimple ? "Calories" : "Energy (kcal)"}
              </span>
              <span className="text-[10px] font-mono font-bold text-slate-400">{caloriesPercent}%</span>
            </div>
            <div className="my-2">
              <div className="text-2xl font-black font-mono text-slate-100">
                {consumedCalories}{" "}
                <span className="text-[10px] font-normal text-slate-500">/ {goalCalories} kcal</span>
              </div>
              <div className="text-[10px] text-slate-400 mt-1 font-medium">{renderCalorieStatusText()}</div>
            </div>
            <div className="w-full bg-slate-900 h-1.5 rounded overflow-hidden">
              <div
                className="h-full bg-orange-400 transition-all duration-500"
                style={{ width: `${caloriesPercent}%` }}
              />
            </div>
          </div>

          {/* Protein */}
          <div className="p-4 rounded-xl border border-slate-850 bg-slate-950 relative overflow-hidden flex flex-col justify-between min-h-[140px] stat-card-accent-border">
            <div className="flex justify-between items-start">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1">
                <Zap className="h-3.5 w-3.5 text-blue-400" /> {isSimple ? "Protein" : "Protein (g)"}
              </span>
              <span className="text-[10px] font-mono font-bold text-slate-400">{proteinPercent}%</span>
            </div>
            <div className="my-2">
              <div className="text-2xl font-black font-mono text-slate-100">
                {consumedProtein.toFixed(1)}{" "}
                <span className="text-[10px] font-normal text-slate-500">/ {goalProtein}g</span>
              </div>
              <div className="text-[10px] text-slate-400 mt-1 font-medium">
                {goalProtein - consumedProtein > 2 ? (
                  <span>{(goalProtein - consumedProtein).toFixed(1)}g remaining</span>
                ) : (
                  <span className="text-emerald-400 font-bold">Target Met!</span>
                )}
              </div>
            </div>
            <div className="w-full bg-slate-900 h-1.5 rounded overflow-hidden">
              <div
                className="h-full bg-blue-400 transition-all duration-500"
                style={{ width: `${proteinPercent}%` }}
              />
            </div>
          </div>

          {/* Carbohydrates */}
          <div className="p-4 rounded-xl border border-slate-850 bg-slate-950 relative overflow-hidden flex flex-col justify-between min-h-[140px] stat-card-accent-border">
            <div className="flex justify-between items-start">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1">
                <Target className="h-3.5 w-3.5 text-indigo-400" /> {isSimple ? "Carbs" : "Carbohydrate (g)"}
              </span>
              <span className="text-[10px] font-mono font-bold text-slate-400">{carbsPercent}%</span>
            </div>
            <div className="my-2">
              <div className="text-2xl font-black font-mono text-slate-100">
                {consumedCarbs.toFixed(1)}{" "}
                <span className="text-[10px] font-normal text-slate-500">/ {goalCarbs}g</span>
              </div>
              <div className="text-[10px] text-slate-400 mt-1 font-medium">
                {renderMacroStatus(consumedCarbs, goalCarbs)}
              </div>
            </div>
            <div className="w-full bg-slate-900 h-1.5 rounded overflow-hidden">
              <div
                className="h-full bg-indigo-400 transition-all duration-500"
                style={{ width: `${carbsPercent}%` }}
              />
            </div>
          </div>

          {/* Fats */}
          <div className="p-4 rounded-xl border border-slate-850 bg-slate-950 relative overflow-hidden flex flex-col justify-between min-h-[140px] stat-card-accent-border">
            <div className="flex justify-between items-start">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1">
                <Award className="h-3.5 w-3.5 text-yellow-400" /> {isSimple ? "Fats" : "Lipids (g)"}
              </span>
              <span className="text-[10px] font-mono font-bold text-slate-400">{fatsPercent}%</span>
            </div>
            <div className="my-2">
              <div className="text-2xl font-black font-mono text-slate-100">
                {consumedFats.toFixed(1)}{" "}
                <span className="text-[10px] font-normal text-slate-500">/ {goalFats}g</span>
              </div>
              <div className="text-[10px] text-slate-400 mt-1 font-medium">
                {renderMacroStatus(consumedFats, goalFats)}
              </div>
            </div>
            <div className="w-full bg-slate-900 h-1.5 rounded overflow-hidden">
              <div
                className="h-full bg-yellow-400 transition-all duration-500"
                style={{ width: `${fatsPercent}%` }}
              />
            </div>
          </div>

          {/* Fluid Intake */}
          <div className="p-4 rounded-xl border border-slate-850 bg-slate-950 relative overflow-hidden flex flex-col justify-between min-h-[140px] stat-card-accent-border">
            <div className="flex justify-between items-start">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1">
                <Droplet className="h-3.5 w-3.5 text-blue-400" /> {isSimple ? "Water" : "Hydration"}
              </span>
              <span className="text-[10px] font-mono font-bold text-slate-400">{hydrationPercent}%</span>
            </div>
            <div className="my-2">
              <div className="text-2xl font-black font-mono text-slate-100">
                {(consumedHydration / 1000).toFixed(2)}{" "}
                <span className="text-[10px] font-normal text-slate-500">
                  / {(goalHydration / 1000).toFixed(2)} L
                </span>
              </div>
              <div className="text-[10px] text-slate-400 mt-1 font-medium">
                {hydrationRemaining > 0 ? (
                  <span>{(hydrationRemaining / 1000).toFixed(2)} L remaining</span>
                ) : (
                  <span className="text-emerald-400 font-bold">Goal Achieved!</span>
                )}
              </div>
            </div>
            <div className="w-full bg-slate-900 h-1.5 rounded overflow-hidden">
              <div
                className="h-full bg-blue-500 transition-all duration-500"
                style={{ width: `${hydrationPercent}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
