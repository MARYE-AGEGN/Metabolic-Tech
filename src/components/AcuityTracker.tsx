import React, { useState, useEffect } from "react";
import { ActivityHistoryEntry, ActivityMetrics } from "../types";
import { formatShortLocalDate, getLocalDateKey } from "../lib/dates";
import { Smartphone, Flame, Hourglass, Plus, Award, BarChart2, Laptop, Play, Pause } from "lucide-react";

interface AcuityTrackerProps {
  uxMode?: "simple" | "expert";
  userId?: string;
  weightKg?: number;
}

function getScopedKeys(userId: string) {
  const safe = userId.replace(/[^a-zA-Z0-9_-]/g, "_");
  return {
    metrics: `acuity_metrics_${safe}`,
    history: `acuity_history_${safe}`,
    autoTrack: `acuity_autotrack_${safe}`,
  };
}

function loadInitialMetrics(metricsKey: string, historyKey: string, deviceType: "mobile" | "desktop"): ActivityMetrics {
  const todayKey = getLocalDateKey();
  const saved = localStorage.getItem(metricsKey);
  if (saved) {
    try {
      const parsed = JSON.parse(saved) as Partial<ActivityMetrics>;
      if (parsed.dateKey && parsed.dateKey !== todayKey) {
        // Archive previous day automatically on calendar rollover
        const existingHist = localStorage.getItem(historyKey);
        const hist: ActivityHistoryEntry[] = existingHist ? JSON.parse(existingHist) : [];
        const prevEntry: ActivityHistoryEntry = {
          dateKey: parsed.dateKey,
          dateLabel: formatShortLocalDate(parsed.dateKey),
          steps: Number(parsed.steps) || 0,
          screenTime: Number((Number(parsed.screenTimeHours) || 0).toFixed(2)),
          device: deviceType,
        };
        const merged = [prevEntry, ...hist.filter((h) => h.dateKey !== parsed.dateKey)].slice(0, 14);
        localStorage.setItem(historyKey, JSON.stringify(merged));

        return {
          dateKey: todayKey,
          steps: 0,
          stepsGoal: Number(parsed.stepsGoal) || 10000,
          screenTimeHours: 0,
          screenTimeLimit: Number(parsed.screenTimeLimit) || 5.0,
        };
      }
      return {
        dateKey: todayKey,
        steps: Number(parsed.steps) || 0,
        stepsGoal: Number(parsed.stepsGoal) || 10000,
        screenTimeHours: Number(parsed.screenTimeHours) || 0,
        screenTimeLimit: Number(parsed.screenTimeLimit) || 5.0,
      };
    } catch {
      // Fallback to clean day
    }
  }
  return {
    dateKey: todayKey,
    steps: 0,
    stepsGoal: 10000,
    screenTimeHours: 0,
    screenTimeLimit: 5.0,
  };
}

export default function AcuityTracker({
  uxMode = "simple",
  userId = "anonymous",
  weightKg = 70,
}: AcuityTrackerProps) {
  const [deviceType] = useState<"mobile" | "desktop">(() => {
    if (typeof window !== "undefined" && window.navigator) {
      const ua = window.navigator.userAgent.toLowerCase();
      return /iphone|ipad|ipod|android|webos|blackberry|iemobile|opera mini/i.test(ua)
        ? "mobile"
        : "desktop";
    }
    return "desktop";
  });

  const keys = getScopedKeys(userId);
  const [metrics, setMetrics] = useState<ActivityMetrics>(() =>
    loadInitialMetrics(keys.metrics, keys.history, deviceType)
  );
  const [history, setHistory] = useState<ActivityHistoryEntry[]>(() => {
    const saved = localStorage.getItem(keys.history);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return [];
      }
    }
    return [];
  });

  const [autoTrackScreen, setAutoTrackScreen] = useState<boolean>(() => {
    return localStorage.getItem(keys.autoTrack) === "true";
  });

  const [stepsInput, setStepsInput] = useState("");
  const [screenTimeInput, setScreenTimeInput] = useState("");
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  // Reload state when userId switches
  useEffect(() => {
    const nextKeys = getScopedKeys(userId);
    setMetrics(loadInitialMetrics(nextKeys.metrics, nextKeys.history, deviceType));
    try {
      const savedHist = localStorage.getItem(nextKeys.history);
      setHistory(savedHist ? JSON.parse(savedHist) : []);
    } catch {
      setHistory([]);
    }
    setAutoTrackScreen(localStorage.getItem(nextKeys.autoTrack) === "true");
  }, [userId, deviceType]);

  useEffect(() => {
    localStorage.setItem(keys.metrics, JSON.stringify(metrics));
  }, [metrics, keys.metrics]);

  useEffect(() => {
    localStorage.setItem(keys.history, JSON.stringify(history));
  }, [history, keys.history]);

  useEffect(() => {
    localStorage.setItem(keys.autoTrack, autoTrackScreen.toString());
  }, [autoTrackScreen, keys.autoTrack]);

  // Opt-in live active-tab screen time timer (increments every 60s while page is visible, with midnight rollover)
  useEffect(() => {
    if (!autoTrackScreen) return;
    const timer = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") {
        const todayKey = getLocalDateKey();
        setMetrics((prev) => {
          if (prev.dateKey !== todayKey) {
            setHistory((hist) => {
              const prevEntry: ActivityHistoryEntry = {
                dateKey: prev.dateKey,
                dateLabel: formatShortLocalDate(prev.dateKey),
                steps: prev.steps,
                screenTime: Number(prev.screenTimeHours.toFixed(2)),
                device: deviceType,
              };
              return [prevEntry, ...hist.filter((h) => h.dateKey !== prev.dateKey)].slice(0, 14);
            });
            return {
              ...prev,
              dateKey: todayKey,
              steps: 0,
              screenTimeHours: Number((1 / 60).toFixed(2)),
            };
          }
          return {
            ...prev,
            screenTimeHours: Math.min(24, Number((prev.screenTimeHours + 1 / 60).toFixed(2))),
          };
        });
      }
    }, 60000);
    return () => clearInterval(timer);
  }, [autoTrackScreen, deviceType]);

  const handleUpdateGoals = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedSteps = stepsInput !== "" ? parseInt(stepsInput, 10) : metrics.steps;
    const parsedScreen = screenTimeInput !== "" ? parseFloat(screenTimeInput) : metrics.screenTimeHours;

    setMetrics((prev) => ({
      ...prev,
      dateKey: getLocalDateKey(),
      steps: Number.isFinite(parsedSteps) && parsedSteps >= 0 ? parsedSteps : prev.steps,
      screenTimeHours:
        Number.isFinite(parsedScreen) && parsedScreen >= 0
          ? Math.min(24, Number(parsedScreen.toFixed(2)))
          : prev.screenTimeHours,
    }));

    setStepsInput("");
    setScreenTimeInput("");
    setSavedNotice("Today's activity values updated.");
    setTimeout(() => setSavedNotice(null), 2500);
  };

  const handleSaveToHistory = () => {
    const todayKey = getLocalDateKey();
    const entry: ActivityHistoryEntry = {
      dateKey: todayKey,
      dateLabel: formatShortLocalDate(todayKey),
      steps: metrics.steps,
      screenTime: Number(metrics.screenTimeHours.toFixed(2)),
      device: deviceType,
    };
    setHistory((prev) => [entry, ...prev.filter((item) => item.dateKey !== todayKey)].slice(0, 14));
    setSavedNotice(`Saved snapshot for ${entry.dateLabel}.`);
    setTimeout(() => setSavedNotice(null), 2500);
  };

  const isSimple = uxMode === "simple";

  // Weight-adjusted walking energy burn: ~0.00055 kcal per step per kg body weight
  const calorieBurnFromSteps = Math.round(metrics.steps * Math.max(30, weightKg) * 0.00055);
  const stepsPercentage =
    metrics.stepsGoal > 0 ? Math.min(100, Math.round((metrics.steps / metrics.stepsGoal) * 100)) : 0;
  const screenPercentage =
    metrics.screenTimeLimit > 0
      ? Math.min(100, Math.round((metrics.screenTimeHours / metrics.screenTimeLimit) * 100))
      : 0;
  const isScreenLimitExceeded = metrics.screenTimeHours > metrics.screenTimeLimit;

  return (
    <div
      className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6"
      id="device-smart-sensing-tracker"
    >
      {/* Header & Device Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-xl font-bold text-slate-100 tracking-tight flex items-center gap-2">
            <Smartphone className="h-5 w-5 text-emerald-400" />
            {isSimple ? "Daily Activity & Screen Time" : "Activity & Device Telemetry"}
          </h2>
          <p className="text-sm text-slate-400 mt-0.5">
            {isSimple
              ? "Log your steps and screen time for today. Values reset automatically at midnight."
              : "Monitor NEAT step expenditure and screen exposure with automatic daily rollover."}
          </p>
        </div>

        <div className="flex items-center gap-2 bg-slate-950 border border-slate-850 px-3 py-1.5 rounded-lg self-start sm:self-center">
          {deviceType === "mobile" ? (
            <>
              <Smartphone className="h-4 w-4 text-emerald-400" />
              <div className="text-left">
                <span className="block text-[8px] text-slate-500 font-mono uppercase tracking-widest leading-none">
                  Detected Device
                </span>
                <span className="text-xs font-bold text-emerald-400 font-sans">Mobile Browser</span>
              </div>
            </>
          ) : (
            <>
              <Laptop className="h-4 w-4 text-blue-400" />
              <div className="text-left">
                <span className="block text-[8px] text-slate-500 font-mono uppercase tracking-widest leading-none">
                  Detected Device
                </span>
                <span className="text-xs font-bold text-blue-400 font-sans">Desktop Browser</span>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Progress Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Steps */}
        <div className="p-5 rounded-xl border border-slate-850 bg-slate-950 flex flex-col justify-between space-y-4">
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-emerald-500/10 rounded-lg border border-emerald-500/20">
                <Flame className="h-5 w-5 text-emerald-400" />
              </div>
              <div>
                <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest font-mono">
                  Today's Movement
                </span>
                <h3 className="text-lg font-black text-slate-100">
                  {isSimple ? "Daily Steps" : "Step Expenditure"}
                </h3>
              </div>
            </div>
            <span className="text-sm font-black font-mono text-emerald-400">{stepsPercentage}%</span>
          </div>

          <div className="space-y-1">
            <div className="text-3xl font-black font-mono text-slate-100 flex items-baseline gap-1">
              {metrics.steps.toLocaleString()}
              <span className="text-xs font-normal text-slate-500">
                / {metrics.stepsGoal.toLocaleString()} steps
              </span>
            </div>
            <p className="text-xs text-slate-400">
              {isSimple
                ? `Estimated walking burn: ~${calorieBurnFromSteps} kcal (based on ${weightKg} kg body weight).`
                : `Weight-scaled NEAT estimate: ~${calorieBurnFromSteps} kcal at ${weightKg} kg.`}
            </p>
          </div>

          <div className="space-y-2">
            <div className="w-full bg-slate-900 h-2 rounded overflow-hidden">
              <div
                className="h-full bg-emerald-500 transition-all duration-500"
                style={{ width: `${stepsPercentage}%` }}
              />
            </div>
            {stepsPercentage >= 100 && (
              <span className="text-[10px] text-emerald-400 font-bold flex items-center gap-1">
                <Award className="h-3.5 w-3.5" /> Daily Step Goal Reached!
              </span>
            )}
          </div>
        </div>

        {/* Screen Time */}
        <div className="p-5 rounded-xl border border-slate-850 bg-slate-950 flex flex-col justify-between space-y-4">
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-indigo-500/10 rounded-lg border border-indigo-500/20">
                <Hourglass className="h-5 w-5 text-indigo-400" />
              </div>
              <div>
                <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest font-mono">
                  Screen Exposure
                </span>
                <h3 className="text-lg font-black text-slate-100">
                  {isSimple ? "Screen Time Today" : "Digital Exposure"}
                </h3>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setAutoTrackScreen((v) => !v)}
                className={`text-[10px] font-mono px-2 py-1 rounded border flex items-center gap-1 cursor-pointer transition ${
                  autoTrackScreen
                    ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-400"
                    : "bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200"
                }`}
                title="Automatically count active minutes while this tab is visible"
              >
                {autoTrackScreen ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                {autoTrackScreen ? "Timer On" : "Auto-Timer"}
              </button>
              <span
                className={`text-sm font-black font-mono ${
                  isScreenLimitExceeded ? "text-red-400" : "text-indigo-400"
                }`}
              >
                {screenPercentage}%
              </span>
            </div>
          </div>

          <div className="space-y-1">
            <div className="text-3xl font-black font-mono text-slate-100 flex items-baseline gap-1">
              {metrics.screenTimeHours.toFixed(1)}
              <span className="text-xs font-normal text-slate-500">
                / {metrics.screenTimeLimit.toFixed(1)} hrs limit
              </span>
            </div>
            <p className="text-xs text-slate-400">
              {isScreenLimitExceeded ? (
                <span className="text-red-400 font-bold">
                  Screen time exceeded your limit by{" "}
                  {(metrics.screenTimeHours - metrics.screenTimeLimit).toFixed(1)} hrs.
                </span>
              ) : (
                <span>
                  {(metrics.screenTimeLimit - metrics.screenTimeHours).toFixed(1)} hours remaining
                  within your daily limit.
                </span>
              )}
            </p>
          </div>

          <div className="space-y-2">
            <div className="w-full bg-slate-900 h-2 rounded overflow-hidden">
              <div
                className={`h-full transition-all duration-500 ${
                  isScreenLimitExceeded ? "bg-red-500" : "bg-indigo-400"
                }`}
                style={{ width: `${screenPercentage}%` }}
              />
            </div>
            {isScreenLimitExceeded && (
              <span className="text-[10px] text-red-400 font-bold uppercase tracking-wide">
                Consider a 15-minute screen break
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Log Form & Quick Adders */}
      <div className="bg-slate-950 border border-slate-850 p-4 rounded-xl">
        <form onSubmit={handleUpdateGoals} className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
              {isSimple ? "Set Today's Steps" : "Steps Count"}
            </label>
            <div className="relative">
              <input
                type="number"
                min="0"
                max="100000"
                placeholder={metrics.steps.toString()}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 pr-12 text-slate-100 text-xs font-mono"
                value={stepsInput}
                onChange={(e) => setStepsInput(e.target.value)}
              />
              <span className="absolute right-3 top-2.5 text-[9px] text-slate-500 tracking-wider">
                steps
              </span>
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
              {isSimple ? "Set Screen Time (hrs)" : "Screen Hours"}
            </label>
            <div className="relative">
              <input
                type="number"
                min="0"
                max="24"
                step="0.1"
                placeholder={metrics.screenTimeHours.toFixed(1)}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 pr-12 text-slate-100 text-xs font-mono"
                value={screenTimeInput}
                onChange={(e) => setScreenTimeInput(e.target.value)}
              />
              <span className="absolute right-3 top-2.5 text-[9px] text-slate-500 tracking-wider">
                hours
              </span>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold py-2 rounded-lg text-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="h-4 w-4" /> Update
            </button>
            <button
              type="button"
              onClick={handleSaveToHistory}
              className="bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold py-2 px-3 rounded-lg text-xs transition cursor-pointer"
              title="Save today's metrics into history"
            >
              Save Snapshot
            </button>
          </div>
        </form>

        {savedNotice && (
          <p className="text-[11px] text-emerald-400 font-medium mt-2">{savedNotice}</p>
        )}

        <div className="flex flex-wrap items-center gap-2.5 mt-4 pt-3 border-t border-slate-900 text-[10px]">
          <span className="text-slate-500 font-mono uppercase tracking-widest">Quick Add:</span>
          <button
            type="button"
            onClick={() => {
              const todayKey = getLocalDateKey();
              setMetrics((p) =>
                p.dateKey !== todayKey
                  ? { ...p, dateKey: todayKey, steps: 1000, screenTimeHours: 0 }
                  : { ...p, steps: p.steps + 1000 }
              );
            }}
            className="bg-slate-900 border border-slate-800 hover:border-emerald-500 text-slate-300 font-mono px-2.5 py-1 rounded transition cursor-pointer"
          >
            +1,000 steps
          </button>
          <button
            type="button"
            onClick={() => {
              const todayKey = getLocalDateKey();
              setMetrics((p) =>
                p.dateKey !== todayKey
                  ? { ...p, dateKey: todayKey, steps: 2500, screenTimeHours: 0 }
                  : { ...p, steps: p.steps + 2500 }
              );
            }}
            className="bg-slate-900 border border-slate-800 hover:border-emerald-500 text-slate-300 font-mono px-2.5 py-1 rounded transition cursor-pointer"
          >
            +2,500 steps (20m walk)
          </button>
          <button
            type="button"
            onClick={() => {
              const todayKey = getLocalDateKey();
              setMetrics((p) =>
                p.dateKey !== todayKey
                  ? { ...p, dateKey: todayKey, steps: 0, screenTimeHours: 0.5 }
                  : {
                      ...p,
                      screenTimeHours: Math.min(24, Number((p.screenTimeHours + 0.5).toFixed(2))),
                    }
              );
            }}
            className="bg-slate-900 border border-slate-800 hover:border-indigo-500 text-slate-300 font-mono px-2.5 py-1 rounded transition cursor-pointer"
          >
            +0.5h screen
          </button>
        </div>
      </div>

      {/* History Feed */}
      <div>
        <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
          <BarChart2 className="h-4 w-4 text-emerald-400" />
          {isSimple ? "Recent Activity Snapshots" : "Daily Activity History"}
        </h4>
        {history.length === 0 ? (
          <div className="bg-slate-950 border border-slate-850/60 p-4 rounded-xl text-xs text-slate-500 text-center">
            No saved daily snapshots yet. Click &ldquo;Save Snapshot&rdquo; or let days roll over automatically.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {history.slice(0, 6).map((item) => (
              <div
                key={item.dateKey}
                className="bg-slate-950 border border-slate-850/60 p-3 rounded-xl flex items-center justify-between"
              >
                <div>
                  <span className="block text-[9px] text-slate-500 font-mono uppercase tracking-wide">
                    {item.dateLabel} ({item.dateKey})
                  </span>
                  <span className="block text-sm font-bold text-slate-200">
                    {item.steps.toLocaleString()} steps
                  </span>
                  <span className="block text-xs text-slate-400">
                    {item.screenTime.toFixed(1)} hrs screen time
                  </span>
                </div>
                <div className="text-slate-600">
                  {item.device === "mobile" ? (
                    <Smartphone className="h-5 w-5" />
                  ) : (
                    <Laptop className="h-5 w-5" />
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
