import React, { useState } from "react";
import { NutritionLog, HydrationLog, MetabolicProfile, HealthAnalysisResult } from "../types";
import { MetabolicCalculations } from "../lib/metabolic";
import { isSameLocalDay, getLocalDateKey } from "../lib/dates";
import { analyzeHealthLocally } from "../lib/nutritionFallback";
import {
  Brain,
  Sparkles,
  Shield,
  Compass,
  ChevronRight,
  Activity,
  Smile,
  AlertCircle,
  RefreshCw,
  Smartphone,
  Laptop,
} from "lucide-react";

interface MetabolicAnalyzerProps {
  nutritionLogs: NutritionLog[];
  hydrationLogs: HydrationLog[];
  profile: MetabolicProfile;
  stateCalcs: MetabolicCalculations;
  uxMode?: "simple" | "expert";
  userId?: string;
}

interface AnalyzerViewState extends HealthAnalysisResult {
  timestamp: string;
  consumedKcal: number;
  consumedWater: number;
  steps: number;
  screenTime: number;
  deviceType: string;
}

export default function MetabolicAnalyzer({
  nutritionLogs,
  hydrationLogs,
  profile,
  stateCalcs,
  uxMode = "simple",
  userId = "anonymous",
}: MetabolicAnalyzerProps) {
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<AnalyzerViewState | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);

  const isSimple = uxMode === "simple";

  const handleAnalyze = async () => {
    setAnalyzing(true);
    setErrorText(null);
    try {
      const safeUid = userId.replace(/[^a-zA-Z0-9_-]/g, "_");
      let steps = 0;
      let screenTime = 0;
      try {
        const sm = localStorage.getItem(`acuity_metrics_${safeUid}`);
        if (sm) {
          const parsed = JSON.parse(sm);
          if (parsed.dateKey === getLocalDateKey()) {
            if (parsed.steps !== undefined) steps = Number(parsed.steps) || 0;
            if (parsed.screenTimeHours !== undefined) screenTime = Number(parsed.screenTimeHours) || 0;
          }
        }
      } catch {
        // Fallback to 0
      }

      let deviceType = "desktop";
      if (typeof window !== "undefined" && window.navigator) {
        const ua = window.navigator.userAgent.toLowerCase();
        deviceType = /iphone|ipad|ipod|android|webos|blackberry|iemobile|opera mini/i.test(ua)
          ? "mobile"
          : "desktop";
      }

      const savedAlarmActive = localStorage.getItem("alarmActive") !== "false";
      const wakingHourStart = parseInt(localStorage.getItem("wakingHourStart") || "8", 10);
      const wakingHourEnd = parseInt(localStorage.getItem("wakingHourEnd") || "22", 10);
      const reminderIntervalMins = parseInt(localStorage.getItem("reminderIntervalMins") || "120", 10);

      let minsSinceLastDrink = 0;
      if (hydrationLogs.length > 0) {
        const sorted = [...hydrationLogs].sort(
          (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
        );
        const lastDrink = new Date(sorted[0].timestamp);
        minsSinceLastDrink = Math.max(0, Math.floor((Date.now() - lastDrink.getTime()) / 60000));
      } else {
        const wakingTime = new Date();
        wakingTime.setHours(wakingHourStart, 0, 0, 0);
        minsSinceLastDrink = Math.max(0, Math.floor((Date.now() - wakingTime.getTime()) / 60000));
      }

      const todayNutrition = nutritionLogs.filter((log) => isSameLocalDay(log.timestamp));
      const todayHydration = hydrationLogs.filter((log) => isSameLocalDay(log.timestamp));

      const requestPayload = {
        profile,
        stateCalcs,
        nutritionLogs: todayNutrition,
        hydrationLogs: todayHydration,
        steps,
        screenTime,
        deviceType,
        minutesSinceLastDrink: minsSinceLastDrink,
        alarmActive: savedAlarmActive,
        isSimple,
        localTimeStr: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        localHour: new Date().getHours(),
        wakingHourStart,
        wakingHourEnd,
        reminderIntervalMins,
      };

      let result: HealthAnalysisResult;

      try {
        const response = await fetch("/api/health-analyzer", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(requestPayload),
        });

        if (!response.ok) {
          throw new Error(`Server error (${response.status})`);
        }
        result = await response.json();
      } catch {
        result = analyzeHealthLocally(requestPayload);
      }

      setAnalysisResult({
        ...result,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        consumedKcal: Math.round(
          todayNutrition.reduce((sum, item) => sum + item.energy_kilocalories, 0)
        ),
        consumedWater: Math.round(
          todayHydration.reduce((sum, item) => sum + item.volume_ml, 0)
        ),
        steps,
        screenTime,
        deviceType,
      });
    } catch (err: any) {
      console.error(err);
      setErrorText(err?.message || "Failed to generate health analysis. Please try again.");
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div
      className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6"
      id="metabolic-expert-ai-analyzer"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-xl font-bold text-slate-100 tracking-tight flex items-center gap-2">
            <Brain className="h-5 w-5 text-emerald-400" />
            {isSimple ? "Smart Health Advisor" : "Precision Metabolic & Circadian Analyzer"}
          </h2>
          <p className="text-sm text-slate-400 mt-0.5">
            {isSimple
              ? "Evaluate how your meals, water intake, steps, and screen time align with your daily goals."
              : "Real-time assessment of caloric balance, macro distribution, hydration intervals, and NEAT activity."}
          </p>
        </div>
      </div>

      {/* Action Panel */}
      <div className="bg-slate-950 border border-slate-850 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1 max-w-xl">
          <h3 className="text-xs font-bold text-slate-300 uppercase tracking-widest font-mono flex items-center gap-1">
            <Compass className="h-4 w-4 text-emerald-400" />
            {isSimple ? "Daily Health Check" : "Metabolic State Audit"}
          </h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            {isSimple
              ? "Analyzes today's logged meals, water intake, hydration timer gap, steps, and screen time to give you tailored next steps."
              : "Correlates today's local nutrition intake, osmoregulatory reminder cadence, step expenditure, and screen exposure."}
          </p>
        </div>
        <button
          type="button"
          onClick={handleAnalyze}
          disabled={analyzing}
          className="bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 text-slate-950 font-bold py-3 px-6 rounded-lg transition-all duration-150 flex items-center justify-center gap-2 hover:shadow-lg hover:shadow-emerald-950/20 cursor-pointer shrink-0 disabled:opacity-60"
        >
          {analyzing ? (
            <>
              <RefreshCw className="h-4 w-4 animate-spin" />
              {isSimple ? "Analyzing..." : "Running Audit..."}
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              {isSimple ? "Analyze My Day" : "Run Metabolic Audit"}
            </>
          )}
        </button>
      </div>

      {errorText && (
        <div className="bg-red-950/40 border border-red-900/60 p-4 rounded-xl flex items-center gap-2 text-xs text-red-300">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorText}</span>
        </div>
      )}

      {analysisResult ? (
        <div className="space-y-6 animate-fadeIn">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Score */}
            <div className="p-5 rounded-xl border border-slate-850 bg-slate-950 text-center flex flex-col justify-center items-center">
              <span className="block text-[9px] font-bold text-slate-500 uppercase tracking-widest font-mono mb-2">
                {isSimple ? "Daily Alignment Score" : "Metabolic Coherence Score"}
              </span>
              <div className="relative flex items-center justify-center h-24 w-24 rounded-full border-4 border-slate-900 border-t-emerald-400">
                <span className="text-3xl font-black font-mono text-slate-100">
                  {analysisResult.score}%
                </span>
              </div>
              <span className="text-[10px] bg-emerald-950/40 border border-emerald-900/30 text-emerald-400 font-bold mt-4 px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                {analysisResult.statusLabel}
              </span>
            </div>

            {/* Sensed Inputs */}
            <div className="p-5 rounded-xl border border-slate-850 bg-slate-950 space-y-3 flex flex-col justify-between">
              <div>
                <span className="block text-[9px] font-bold text-slate-500 uppercase tracking-widest font-mono mb-2.5">
                  {isSimple ? "Today's Snapshot" : "Evaluated State Inputs"}
                </span>
                <div className="space-y-2 text-xs font-mono">
                  <div className="flex justify-between border-b border-slate-900 pb-1.5">
                    <span className="text-slate-400">Device:</span>
                    <span className="text-slate-200 capitalize flex items-center gap-1 font-sans font-bold">
                      {analysisResult.deviceType === "mobile" ? (
                        <Smartphone className="h-3 w-3 text-emerald-400" />
                      ) : (
                        <Laptop className="h-3 w-3 text-blue-400" />
                      )}
                      {analysisResult.deviceType}
                    </span>
                  </div>
                  <div className="flex justify-between border-b border-slate-900 pb-1.5">
                    <span className="text-slate-400">Calories Logged:</span>
                    <span className="text-slate-200 font-bold">
                      {analysisResult.consumedKcal} / {stateCalcs.targetKcal} kcal
                    </span>
                  </div>
                  <div className="flex justify-between border-b border-slate-900 pb-1.5">
                    <span className="text-slate-400">Water Logged:</span>
                    <span className="text-slate-200 font-bold">
                      {analysisResult.consumedWater} / {stateCalcs.hydrationTargetMl} mL
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Steps / Screen:</span>
                    <span className="text-slate-200 font-bold">
                      {analysisResult.steps.toLocaleString()} / {analysisResult.screenTime.toFixed(1)}h
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Hydration Alarm Check */}
            <div className="p-5 rounded-xl border border-slate-850 bg-slate-950 flex flex-col justify-between">
              <div>
                <span className="block text-[9px] font-bold text-slate-500 uppercase tracking-widest font-mono">
                  {isSimple ? "Hydration Reminder Check" : "Osmoregulation Cadence"}
                </span>
                <p className="text-xs text-slate-300 mt-3 leading-relaxed">
                  {analysisResult.alarmAnalysis}
                </p>
              </div>
            </div>
          </div>

          {/* Insight Summary */}
          <div className="bg-slate-950 border border-slate-850 p-5 rounded-xl">
            <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono mb-1.5 flex items-center gap-1">
              <Activity className="h-3.5 w-3.5 text-emerald-400" />
              {isSimple ? "Daily Summary" : "Thermodynamic Evaluation"}
            </h4>
            <p className="text-sm font-sans text-slate-300 leading-relaxed">
              {analysisResult.thermodynamicInsight}
            </p>
          </div>

          {/* Recommendations and Day Plan */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-slate-950 border border-slate-850 rounded-xl p-5 space-y-4">
              <h3 className="text-xs font-bold text-slate-200 flex items-center gap-2 uppercase tracking-widest font-mono">
                {isSimple ? (
                  <>
                    <Smile className="h-4 w-4 text-emerald-400" />
                    Actionable Recommendations
                  </>
                ) : (
                  <>
                    <Shield className="h-4 w-4 text-emerald-400" />
                    Clinical Interventions
                  </>
                )}
              </h3>

              <ul className="space-y-3 font-sans">
                {analysisResult.recommendations?.map((rec: string, i: number) => (
                  <li
                    key={i}
                    className="flex items-start gap-2.5 text-xs text-slate-300 bg-slate-900/50 p-3 rounded-lg border border-slate-850/60 leading-relaxed"
                  >
                    <ChevronRight className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{rec}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-slate-950 border border-slate-850 rounded-xl p-5 space-y-4">
              <h3 className="text-xs font-bold text-slate-200 flex items-center gap-2 uppercase tracking-widest font-mono">
                <Compass className="h-4 w-4 text-emerald-400" />
                {isSimple ? "Daily Schedule Plan" : "Chronobiological Routine"}
              </h3>

              <div className="space-y-3">
                {analysisResult.expertPlanning?.map((item, i) => (
                  <div
                    key={i}
                    className="flex flex-col gap-1 bg-slate-900/50 p-3 rounded-lg border border-slate-850/60"
                  >
                    <span className="text-[10px] font-bold text-emerald-400 font-mono uppercase tracking-wider">
                      {item.timeOfDay}
                    </span>
                    <p className="text-xs text-slate-300 leading-normal">{item.plan}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <p className="text-[10px] text-slate-500 font-mono text-center pt-2 select-none">
            Analysis updated at {analysisResult.timestamp}
          </p>
        </div>
      ) : (
        <div className="bg-slate-950 border border-slate-850/60 rounded-xl p-10 text-center text-slate-500">
          <Activity className="h-8 w-8 mx-auto text-slate-700 mb-3" />
          <p className="text-xs font-mono max-w-sm mx-auto leading-relaxed">
            Click &ldquo;{isSimple ? "Analyze My Day" : "Run Metabolic Audit"}&rdquo; to evaluate today&apos;s meals, hydration pace, steps, and screen time.
          </p>
        </div>
      )}
    </div>
  );
}
