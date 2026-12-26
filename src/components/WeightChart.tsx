import React, { useState } from "react";
import { WeightLog } from "../types";
import { getLocalDateKey, parseLocalDateKey } from "../lib/dates";
import { Scale, Plus, Calendar, AlertCircle, Info, Trash2, Edit2, Check, X } from "lucide-react";

interface WeightChartProps {
  weightLogs: WeightLog[];
  onAddWeight: (dateStr: string, weightKg: number) => void;
  onDeleteWeight: (id: string) => void;
  onUpdateWeight: (id: string, weightKg: number, dateStr: string) => void;
  uxMode?: "simple" | "expert";
  heightCm?: number;
}

export default function WeightChart({
  weightLogs,
  onAddWeight,
  onDeleteWeight,
  onUpdateWeight,
  uxMode = "simple",
  heightCm = 170,
}: WeightChartProps) {
  const todayKey = getLocalDateKey();
  const [newWeight, setNewWeight] = useState("");
  const [newDate, setNewDate] = useState(todayKey);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDate, setEditDate] = useState("");
  const [editWeight, setEditWeight] = useState("");

  const isSimple = uxMode === "simple";

  const handleStartEdit = (log: WeightLog) => {
    setEditingId(log.id);
    setEditDate(log.date);
    setEditWeight(log.weight_kg.toString());
  };

  const handleSaveEdit = (id: string) => {
    const val = parseFloat(editWeight);
    if (isNaN(val) || val < 25 || val > 350 || !editDate) return;
    onUpdateWeight(id, val, editDate);
    setEditingId(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(newWeight);
    if (isNaN(parsed) || parsed < 25 || parsed > 350) return;

    onAddWeight(newDate, parsed);
    setNewWeight("");
    setSuccessMsg(`Weight recorded for ${newDate}`);
    setTimeout(() => setSuccessMsg(null), 3500);
  };

  const sortedLogs = [...weightLogs].sort((a, b) => a.date.localeCompare(b.date));

  const weights = sortedLogs.map((log) => log.weight_kg);
  const minWeight = weights.length > 0 ? Math.min(...weights) - 1.5 : 60;
  const maxWeight = weights.length > 0 ? Math.max(...weights) + 1.5 : 80;
  const rangeY = Math.max(1, maxWeight - minWeight);

  const width = 500;
  const height = 200;
  const paddingX = 40;
  const paddingY = 25;
  const chartWidth = width - paddingX * 2;
  const chartHeight = height - paddingY * 2;

  // Space points proportionally by actual calendar days
  const firstMs = sortedLogs.length > 0 ? parseLocalDateKey(sortedLogs[0].date).getTime() : 0;
  const lastMs =
    sortedLogs.length > 1
      ? parseLocalDateKey(sortedLogs[sortedLogs.length - 1].date).getTime()
      : firstMs;
  const spanMs = Math.max(1, lastMs - firstMs);

  const points = sortedLogs.map((log, index) => {
    const logMs = parseLocalDateKey(log.date).getTime();
    const xRatio = sortedLogs.length <= 1 ? 0.5 : spanMs > 0 ? (logMs - firstMs) / spanMs : index / (sortedLogs.length - 1);
    const x = paddingX + xRatio * chartWidth;
    const y = height - paddingY - ((log.weight_kg - minWeight) / rangeY) * chartHeight;
    return { x, y, log };
  });

  let linePath = "";
  let areaPath = "";

  if (points.length > 0) {
    if (points.length === 1) {
      linePath = `M ${paddingX} ${points[0].y} L ${width - paddingX} ${points[0].y}`;
    } else {
      linePath = points.reduce((path, p, i) => {
        return i === 0 ? `M ${p.x} ${p.y}` : `${path} L ${p.x} ${p.y}`;
      }, "");
      areaPath = `${linePath} L ${points[points.length - 1].x} ${height - paddingY} L ${points[0].x} ${height - paddingY} Z`;
    }
  }

  // Compute total delta, weekly rate, and current BMI
  const latestWeight = sortedLogs.length > 0 ? sortedLogs[sortedLogs.length - 1].weight_kg : null;
  const totalDelta =
    sortedLogs.length > 1
      ? sortedLogs[sortedLogs.length - 1].weight_kg - sortedLogs[0].weight_kg
      : 0;
  const daysSpan = spanMs / (1000 * 60 * 60 * 24);
  const weeklyRate =
    sortedLogs.length > 1 && daysSpan >= 2 ? (totalDelta / daysSpan) * 7 : null;
  const heightM = Math.max(1, heightCm / 100);
  const currentBmi = latestWeight ? (latestWeight / (heightM * heightM)).toFixed(1) : null;

  return (
    <div
      className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6"
      id="physicochemical-weight-forecaster"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-xl font-bold text-slate-100 tracking-tight flex items-center gap-2">
            <Scale className="h-5 w-5 text-emerald-400" />
            {isSimple ? "Body Weight Tracker" : "Body Weight Trend Trajectory"}
          </h2>
          <p className="text-sm text-slate-400 mt-0.5">
            {isSimple
              ? "Log your morning weight to see progress over time. Your latest weight automatically updates your calorie goals."
              : "Time-series mass measurements synchronized with Mifflin-St Jeor metabolic calculations."}
          </p>
        </div>

        {latestWeight !== null && (
          <div className="flex items-center gap-3 font-mono text-xs bg-slate-950 border border-slate-850 px-3 py-2 rounded-xl">
            <div>
              <span className="block text-[9px] text-slate-500 uppercase">Latest</span>
              <span className="font-bold text-slate-100">{latestWeight.toFixed(1)} kg</span>
            </div>
            {currentBmi && (
              <div className="border-l border-slate-800 pl-3">
                <span className="block text-[9px] text-slate-500 uppercase">BMI</span>
                <span className="font-bold text-emerald-400">{currentBmi}</span>
              </div>
            )}
            {weeklyRate !== null && (
              <div className="border-l border-slate-800 pl-3">
                <span className="block text-[9px] text-slate-500 uppercase">Rate</span>
                <span className="font-bold text-blue-400">
                  {weeklyRate > 0 ? "+" : ""}
                  {weeklyRate.toFixed(2)} kg/wk
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Form & History */}
        <div className="lg:col-span-5 space-y-5">
          <form onSubmit={handleSubmit} className="bg-slate-950 border border-slate-850 p-4 rounded-xl space-y-4">
            <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
              <Scale className="h-4 w-4 text-emerald-400" />
              Log Weight Measurement
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] text-slate-500 uppercase tracking-wider mb-1.5">
                  Date
                </label>
                <input
                  type="date"
                  required
                  max={todayKey}
                  className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-slate-100 font-mono focus:outline-none focus:border-emerald-500"
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-[10px] text-slate-500 uppercase tracking-wider mb-1.5">
                  Weight (kg)
                </label>
                <input
                  type="number"
                  step="0.05"
                  min="25"
                  max="350"
                  placeholder="e.g., 68.5"
                  required
                  className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-slate-100 font-mono focus:outline-none focus:border-emerald-500"
                  value={newWeight}
                  onChange={(e) => setNewWeight(e.target.value)}
                />
              </div>
            </div>

            {successMsg && (
              <p className="text-xs text-emerald-400 font-medium select-none bg-emerald-950/20 border border-emerald-900/60 p-2 rounded">
                ✓ {successMsg}
              </p>
            )}

            <button
              type="submit"
              className="w-full bg-emerald-500 hover:bg-emerald-600 font-bold py-2 px-3 rounded-lg text-xs uppercase tracking-wider text-slate-950 flex items-center justify-center gap-1.5 transition-all cursor-pointer"
            >
              <Plus className="h-4 w-4" /> Save Measurement
            </button>
          </form>

          <div className="bg-slate-950 border border-slate-850 rounded-xl p-4">
            <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-3">
              Measurement History
            </h3>
            <div className="max-h-48 overflow-y-auto space-y-1.5 text-xs">
              {sortedLogs.length === 0 ? (
                <p className="text-slate-500 text-center py-4">No weight measurements logged yet.</p>
              ) : (
                [...sortedLogs].reverse().map((log) =>
                  editingId === log.id ? (
                    <div
                      key={log.id}
                      className="flex flex-col gap-2 bg-slate-900 border border-emerald-500/40 p-2.5 rounded animate-fadeIn my-1"
                    >
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[8px] text-slate-500 uppercase font-bold mb-0.5">
                            Date
                          </label>
                          <input
                            type="date"
                            required
                            max={todayKey}
                            className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1 text-[11px] text-slate-100 font-mono focus:outline-none focus:border-emerald-500"
                            value={editDate}
                            onChange={(e) => setEditDate(e.target.value)}
                          />
                        </div>
                        <div>
                          <label className="block text-[8px] text-slate-500 uppercase font-bold mb-0.5">
                            Weight (kg)
                          </label>
                          <input
                            type="number"
                            step="0.05"
                            min="25"
                            max="350"
                            required
                            className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1 text-[11px] text-slate-100 font-mono focus:outline-none focus:border-emerald-500"
                            value={editWeight}
                            onChange={(e) => setEditWeight(e.target.value)}
                          />
                        </div>
                      </div>
                      <div className="flex justify-end gap-2.5 pt-1">
                        <button
                          type="button"
                          onClick={() => handleSaveEdit(log.id)}
                          className="text-emerald-400 hover:text-emerald-300 p-1 flex items-center gap-1 text-[10px] font-black uppercase tracking-wider cursor-pointer"
                        >
                          <Check className="h-3 w-3" /> Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="text-slate-400 hover:text-slate-300 p-1 flex items-center gap-1 text-[10px] uppercase font-bold tracking-wider cursor-pointer"
                        >
                          <X className="h-3 w-3" /> Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div
                      key={log.id}
                      className="flex justify-between items-center bg-slate-900/40 border border-slate-850 p-2 rounded hover:bg-slate-900/80 transition"
                    >
                      <span className="font-mono text-slate-400 flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-slate-500" />
                        {log.date}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="font-black text-slate-200 font-mono">
                          {log.weight_kg.toFixed(2)} kg
                        </span>
                        <button
                          type="button"
                          onClick={() => handleStartEdit(log)}
                          className="text-slate-500 hover:text-emerald-400 p-1 rounded transition cursor-pointer"
                          title="Edit measurement"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteWeight(log.id)}
                          className="text-slate-500 hover:text-red-400 p-1 rounded transition cursor-pointer"
                          title="Delete entry"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  )
                )
              )}
            </div>
          </div>
        </div>

        {/* Right: SVG Trajectory Plot */}
        <div className="lg:col-span-7 bg-slate-950 border border-slate-850 rounded-xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-slate-850 pb-2.5 mb-4">
            <span className="text-[10px] font-bold text-slate-300 uppercase tracking-widest flex items-center gap-1">
              <Scale className="h-3.5 w-3.5 text-emerald-400" /> Trajectory Plot (kg / date)
            </span>
            <span className="text-[10px] text-slate-400 font-mono">
              Net Delta:{" "}
              {sortedLogs.length > 1
                ? `${totalDelta > 0 ? "+" : ""}${totalDelta.toFixed(2)} kg`
                : "0.00 kg"}
            </span>
          </div>

          {sortedLogs.length === 0 ? (
            <div className="h-48 flex flex-col items-center justify-center text-slate-500 border border-dashed border-slate-850 rounded-lg p-6">
              <AlertCircle className="h-7 w-7 text-slate-600 mb-2" />
              <p className="text-xs">Log at least one weight measurement to display the trend chart.</p>
            </div>
          ) : (
            <div className="relative">
              <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto text-slate-400">
                {Array.from({ length: 5 }).map((_, i) => {
                  const yVal = paddingY + (i / 4) * chartHeight;
                  const weightVal = maxWeight - (i / 4) * rangeY;
                  return (
                    <g key={i} className="opacity-35 select-none font-mono text-[9px]">
                      <line
                        x1={paddingX}
                        y1={yVal}
                        x2={width - paddingX}
                        y2={yVal}
                        stroke="#1e293b"
                        strokeDasharray="4"
                        strokeWidth="1"
                      />
                      <text x={paddingX - 10} y={yVal + 3} textAnchor="end" fill="#94a3b8">
                        {weightVal.toFixed(1)}
                      </text>
                    </g>
                  );
                })}

                {areaPath && (
                  <path d={areaPath} fill="url(#weightGradient)" className="opacity-15" />
                )}

                {linePath && (
                  <path
                    d={linePath}
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="drop-shadow-[0_2px_8px_rgba(16,185,129,0.2)]"
                  />
                )}

                {points.map((pt, i) => (
                  <g key={i} className="group cursor-help transition select-none">
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r="5.5"
                      fill="#020617"
                      stroke="#10b981"
                      strokeWidth="3.5"
                    />
                    <text
                      x={pt.x}
                      y={pt.y - 10}
                      textAnchor="middle"
                      fill="#f1f5f9"
                      className="text-[9px] font-bold font-mono opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                    >
                      {pt.log.weight_kg.toFixed(1)} kg ({pt.log.date.substring(5)})
                    </text>
                  </g>
                ))}

                {points.length > 1 && (
                  <g className="font-mono text-[8px] fill-slate-500 opacity-80 select-none">
                    <text x={points[0].x} y={height - 5} textAnchor="start">
                      {points[0].log.date.substring(5)}
                    </text>
                    <text x={points[points.length - 1].x} y={height - 5} textAnchor="end">
                      {points[points.length - 1].log.date.substring(5)}
                    </text>
                  </g>
                )}

                <defs>
                  <linearGradient id="weightGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" />
                    <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
                  </linearGradient>
                </defs>
              </svg>
            </div>
          )}

          <div className="bg-slate-900/60 p-3.5 rounded-lg border border-slate-850 mt-4 flex gap-2.5 text-xs text-slate-400">
            <Info className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>
              Weigh yourself under consistent conditions (e.g., morning before eating) and watch the multi-day trend rather than single-day water fluctuations.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
