import React, { useState, useEffect } from "react";
import { MetabolicProfile, BiologicalSex, METActivityTier, ClinicalGoal } from "../types";
import { computeMetabolicState } from "../lib/metabolic";
import { getLocalDateKey } from "../lib/dates";
import { Activity, AlertTriangle, Check, HelpCircle, RefreshCw } from "lucide-react";

interface OnboardingFormProps {
  initialProfile: MetabolicProfile;
  onSave: (profile: MetabolicProfile) => void;
  uxMode?: "simple" | "expert";
}

export default function OnboardingForm({ initialProfile, onSave, uxMode = "simple" }: OnboardingFormProps) {
  const [profile, setProfile] = useState<MetabolicProfile>(initialProfile);
  const [isSaved, setIsSaved] = useState(false);

  const calculations = computeMetabolicState(profile);

  useEffect(() => {
    setProfile(initialProfile);
  }, [initialProfile]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...profile,
      height_cm: Math.max(100, Math.min(250, Number(profile.height_cm) || 170)),
      weight_kg: Math.max(25, Math.min(350, Number(profile.weight_kg) || 70)),
    });
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 3000);
  };

  const updateField = <K extends keyof MetabolicProfile>(field: K, value: MetabolicProfile[K]) => {
    setProfile((prev) => ({ ...prev, [field]: value }));
  };

  const isSimple = uxMode === "simple";
  const todayKey = getLocalDateKey();

  const bmiBadgeColor =
    calculations.bmiCategory === "Normal"
      ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
      : calculations.bmiCategory === "Underweight"
        ? "bg-blue-500/15 text-blue-400 border-blue-500/30"
        : "bg-amber-500/15 text-amber-400 border-amber-500/30";

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl" id="profile-metabolic-calculator">
      <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-6">
        <div>
          <h2 className="text-xl font-bold text-slate-100 tracking-tight flex items-center gap-2">
            <Activity className="h-5 w-5 text-emerald-400" />
            {isSimple ? "Your Personal Health Profile" : "Metabolic & Clinical Metrology Profile"}
          </h2>
          <p className="text-sm text-slate-400 mt-0.5">
            {isSimple
              ? "Set your body measurements, activity level, and goal to calculate daily calorie, macro, and water targets."
              : "Calibrate Mifflin-St Jeor BMR, MET activity multipliers, BMI-adjusted protein targets, and fluid volume baselines."}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Form Inputs */}
        <div className="lg:col-span-7 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                {isSimple ? "Your Name" : "Subject Name"}
              </label>
              <input
                type="text"
                required
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2 text-slate-100 placeholder-slate-600 focus:outline-none focus:border-emerald-500 font-sans"
                value={profile.name}
                onChange={(e) => updateField("name", e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                Date of Birth
              </label>
              <input
                type="date"
                required
                max={todayKey}
                min="1915-01-01"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2 text-slate-100 focus:outline-none focus:border-emerald-500 font-mono"
                value={profile.dob}
                onChange={(e) => updateField("dob", e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                Biological Sex
              </label>
              <select
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2 text-slate-100 focus:outline-none focus:border-emerald-500 font-sans"
                value={profile.biological_sex}
                onChange={(e) => updateField("biological_sex", e.target.value as BiologicalSex)}
              >
                <option value="female">Female</option>
                <option value="male">Male</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                {isSimple ? "Height (cm)" : "Subject Height (cm)"}
              </label>
              <input
                type="number"
                min="100"
                max="250"
                step="0.5"
                required
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2 text-slate-100 focus:outline-none focus:border-emerald-500 font-mono"
                value={profile.height_cm || ""}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  updateField("height_cm", Number.isFinite(val) ? val : 0);
                }}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                {isSimple ? "Weight (kg)" : "Subject Weight (kg)"}
              </label>
              <input
                type="number"
                min="25"
                max="350"
                step="0.1"
                required
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2 text-slate-100 focus:outline-none focus:border-emerald-500 font-mono"
                value={profile.weight_kg || ""}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  updateField("weight_kg", Number.isFinite(val) ? val : 0);
                }}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              {isSimple ? "Daily Activity Level" : "MET Activity Multiplier Tier"}
              <span
                className="text-slate-500 hover:text-slate-300 cursor-help"
                title="Select how active you are during an average week."
              >
                <HelpCircle className="h-3.5 w-3.5" />
              </span>
            </label>
            <select
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2 text-slate-100 focus:outline-none focus:border-emerald-500 font-sans"
              value={profile.activity_tier}
              onChange={(e) => updateField("activity_tier", parseFloat(e.target.value) as METActivityTier)}
            >
              <option value="1.2">
                {isSimple
                  ? "Sedentary - Desk work with little regular exercise"
                  : "Sedentary (1.20) – Minimal structured exercise"}
              </option>
              <option value="1.375">
                {isSimple
                  ? "Lightly Active - Walking or light exercise 1-2 days/week"
                  : "Lightly Active (1.375) – Light movement / exercise 1-2d/wk"}
              </option>
              <option value="1.55">
                {isSimple
                  ? "Moderately Active - Exercise 3-5 days/week"
                  : "Moderately Active (1.55) – Moderate training 3-5d/wk"}
              </option>
              <option value="1.725">
                {isSimple
                  ? "Highly Active - Intense workouts or physical job 6-7 days/week"
                  : "Very Active (1.725) – High daily training volume 6-7d/wk"}
              </option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
              {isSimple ? "Your Goal" : "Clinical & Metabolic Goal"}
            </label>
            <select
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2 text-slate-100 focus:outline-none focus:border-emerald-500 font-sans"
              value={profile.clinical_goal}
              onChange={(e) => updateField("clinical_goal", e.target.value as ClinicalGoal)}
            >
              <option value="aggressive_deficit">
                {isSimple
                  ? "Fast Weight Loss (-500 kcal/day below maintenance)"
                  : "Aggressive Deficit (TDEE -500 kcal | ~0.45 kg/wk loss)"}
              </option>
              <option value="moderate_deficit">
                {isSimple
                  ? "Steady Weight Loss (-300 kcal/day below maintenance)"
                  : "Moderate Deficit (TDEE -300 kcal | ~0.27 kg/wk loss)"}
              </option>
              <option value="maintenance">
                {isSimple
                  ? "Maintain Weight (Eat at maintenance)"
                  : "Metabolic Maintenance (TDEE | Weight Equilibrium)"}
              </option>
              <option value="clean_bulk">
                {isSimple
                  ? "Steady Muscle Gain (+250 kcal/day above maintenance)"
                  : "Clean Bulk (TDEE +250 kcal | ~0.23 kg/wk lean gain)"}
              </option>
              <option value="aggressive_surplus">
                {isSimple
                  ? "Fast Weight Gain (+500 kcal/day above maintenance)"
                  : "Aggressive Surplus (TDEE +500 kcal | ~0.45 kg/wk gain)"}
              </option>
            </select>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              className="w-full bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 text-slate-950 font-bold py-2.5 px-4 rounded-lg transition-all duration-150 flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/20 cursor-pointer"
            >
              {isSaved ? (
                <>
                  <Check className="h-5 w-5" />
                  {isSimple ? "Profile Saved!" : "Baselines Updated"}
                </>
              ) : (
                <>
                  <RefreshCw className="h-4 w-4" />
                  {isSimple ? "Save Settings" : "Recalculate & Save Baselines"}
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right Column: Calculated Baseline Output */}
        <div className="lg:col-span-5 bg-slate-950 border border-slate-850 rounded-xl p-5 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
            <h3 className="text-sm font-bold uppercase tracking-widest text-slate-300 flex items-center gap-2">
              <Activity className="h-4 w-4 text-emerald-400" />
              {isSimple ? "Your Daily Baselines" : "Computed Baselines"}
            </h3>
            <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${bmiBadgeColor}`}>
              BMI {calculations.bmi} ({calculations.bmiCategory})
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-slate-900/60 p-3 rounded-lg border border-slate-850">
              <span className="block text-[10px] uppercase tracking-wider text-slate-500">
                {isSimple ? "Your Age" : "Calculated Age"}
              </span>
              <span className="text-xl font-bold text-slate-100 font-mono">
                {calculations.age} <span className="text-xs font-normal text-slate-400">yr</span>
              </span>
            </div>

            <div className="bg-slate-900/60 p-3 rounded-lg border border-slate-850">
              <span
                className="block text-[10px] uppercase tracking-wider text-slate-500"
                title="Calories burned daily completely at rest."
              >
                {isSimple ? "Resting Burn (BMR)" : "Mifflin-St Jeor BMR"}
              </span>
              <span className="text-xl font-bold text-slate-100 font-mono">
                {calculations.bmr} <span className="text-xs font-normal text-slate-400">kcal</span>
              </span>
            </div>

            <div className="bg-slate-900/60 p-3 rounded-lg border border-slate-850">
              <span className="block text-[10px] uppercase tracking-wider text-slate-500">
                {isSimple ? "Est. Weekly Pace" : "Projected Mass Delta"}
              </span>
              <span className="text-lg font-bold text-slate-200 font-mono">
                {calculations.estimatedWeeklyWeightChangeKg > 0 ? "+" : ""}
                {calculations.estimatedWeeklyWeightChangeKg}{" "}
                <span className="text-xs font-normal text-slate-500">kg/wk</span>
              </span>
            </div>

            <div className="bg-slate-900/60 p-3 rounded-lg border border-slate-850">
              <span
                className="block text-[10px] uppercase tracking-wider text-slate-500"
                title="Estimated total daily energy expenditure including activity."
              >
                {isSimple ? "Active Burn (TDEE)" : "Maintenance TDEE"}
              </span>
              <span className="text-[19px] font-bold text-emerald-400 font-mono">
                {calculations.tdee} <span className="text-xs font-normal text-slate-400">kcal</span>
              </span>
            </div>
          </div>

          {calculations.safetyFloorApplied && (
            <div className="bg-amber-950/30 border border-amber-800/50 rounded-lg p-2.5 flex items-start gap-2 text-[11px] text-amber-300">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-400" />
              <span>
                Clinical minimum floor applied ({profile.biological_sex === "male" ? "1500" : "1200"} kcal/day) to protect resting metabolism and micronutrient adequacy.
              </span>
            </div>
          )}

          <div className="border-t border-slate-800 pt-4 space-y-3">
            <div className="flex justify-between items-baseline">
              <span className="text-xs text-slate-400">
                {isSimple ? "Your Daily Calorie Target" : "Target Energy Intake"}
              </span>
              <span className="text-xl font-black text-emerald-400 font-mono">
                {calculations.targetKcal} <span className="text-xs font-bold text-slate-400">kcal/day</span>
              </span>
            </div>

            <div className="space-y-2 pt-2">
              <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                {isSimple ? "Your Macronutrient Goals" : "Macronutrient Target Partitioning"}
              </h4>

              <div className="space-y-2 font-mono text-xs text-slate-300">
                <div className="flex justify-between items-center bg-slate-900/40 p-2 rounded border border-slate-850">
                  <span className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-red-400" />
                    {isSimple
                      ? `Protein (~${calculations.proteinFactorUsed}g/kg)`
                      : `Protein (${calculations.proteinFactorUsed}g/kg eff.)`}
                  </span>
                  <span className="font-bold text-slate-100">
                    {calculations.proteinGrams}g{" "}
                    <span className="text-slate-500">({calculations.proteinKcal} kcal)</span>
                  </span>
                </div>

                <div className="flex justify-between items-center bg-slate-900/40 p-2 rounded border border-slate-850">
                  <span className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-yellow-500" />
                    {isSimple ? "Fats (25% of calories)" : "Fats (25% Energy Allocation)"}
                  </span>
                  <span className="font-bold text-slate-100">
                    {calculations.fatGrams}g{" "}
                    <span className="text-slate-500">({calculations.fatKcal} kcal)</span>
                  </span>
                </div>

                <div className="flex justify-between items-center bg-slate-900/40 p-2 rounded border border-slate-850">
                  <span className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-blue-400" />
                    {isSimple ? "Carbs (Remaining energy)" : "Carbohydrates (Balance)"}
                  </span>
                  <span className="font-bold text-slate-100">
                    {calculations.carbGrams}g{" "}
                    <span className="text-slate-500">({calculations.carbKcal} kcal)</span>
                  </span>
                </div>
              </div>
            </div>

            <div className="border-t border-slate-800 pt-3 space-y-1.5">
              <div className="flex justify-between items-center">
                <span className="text-xs text-slate-400">
                  {isSimple ? "Daily Water Goal" : "Target Fluid Volume"}
                </span>
                <span className="text-sm font-bold text-blue-400 font-mono">
                  {(calculations.hydrationTargetMl / 1000).toFixed(2)} L{" "}
                  <span className="text-slate-500">({calculations.hydrationTargetMl} mL)</span>
                </span>
              </div>
              <div className="flex justify-between items-center text-[11px]">
                <span className="text-slate-500">Fiber / Potassium Targets</span>
                <span className="font-mono text-slate-300">
                  {calculations.fiberTargetGrams}g fiber · {calculations.potassiumTargetMg} mg K
                </span>
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
