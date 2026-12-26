import React from "react";
import { HydrationLog } from "../types";
import { formatShortLocalDate, getLastNDaysKeys, getLocalDateKey, isSameLocalDay, parseLocalDateKey } from "../lib/dates";
import { Droplet, Info, Award, Calendar, BarChart2 } from "lucide-react";

interface HydrationChartProps {
  hydrationLogs: HydrationLog[];
  targetVolumeMl: number;
  uxMode?: "simple" | "expert";
}

export default function HydrationChart({
  hydrationLogs,
  targetVolumeMl,
  uxMode = "simple",
}: HydrationChartProps) {
  const isSimple = uxMode === "simple";
  const todayKey = getLocalDateKey();
  const last7Days = getLastNDaysKeys(7);

  const dailyVolumes = last7Days.map((dateStr) => {
    const refDate = parseLocalDateKey(dateStr);
    const totalMl = Math.round(
      hydrationLogs
        .filter((log) => isSameLocalDay(log.timestamp, refDate))
        .reduce((sum, item) => sum + item.volume_ml, 0)
    );

    return {
      date: dateStr,
      displayDate: formatShortLocalDate(dateStr),
      volume: totalMl,
      isToday: dateStr === todayKey,
    };
  });

  const maxVolume = Math.max(...dailyVolumes.map((d) => d.volume), targetVolumeMl, 500);
  const rangeY = maxVolume || 1;

  const averageVolume = Math.round(
    dailyVolumes.reduce((sum, d) => sum + d.volume, 0) / dailyVolumes.length
  );

  const daysMetTarget = dailyVolumes.filter((d) => d.volume >= targetVolumeMl).length;

  const width = 500;
  const height = 200;
  const paddingX = 45;
  const paddingY = 25;
  const chartWidth = width - paddingX * 2;
  const chartHeight = height - paddingY * 2;

  const points = dailyVolumes.map((d, index) => {
    const x = paddingX + (index / 6) * chartWidth;
    const y = height - paddingY - (d.volume / rangeY) * chartHeight;
    return { x, y, d };
  });

  const linePath = points.reduce((path, p, i) => {
    return i === 0 ? `M ${p.x} ${p.y}` : `${path} L ${p.x} ${p.y}`;
  }, "");

  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x} ${height - paddingY} L ${points[0].x} ${height - paddingY} Z`
      : "";

  const targetY = height - paddingY - (targetVolumeMl / rangeY) * chartHeight;

  return (
    <div
      className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6"
      id="hydration-weekly-trajectory"
    >
      <div className="flex items-center justify-between border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-xl font-bold text-slate-100 tracking-tight flex items-center gap-2">
            <Droplet className="h-5 w-5 text-blue-400" />
            {isSimple ? "Weekly Water Summary" : "Weekly Hydration Consistency"}
          </h2>
          <p className="text-sm text-slate-400 mt-0.5">
            {isSimple
              ? "Compare your last 7 days of drinking water against your daily goal."
              : "7-day local fluid intake trend compared against your prescribed hydration threshold."}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Summary Metrics */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-slate-950 border border-slate-850 rounded-xl p-4 space-y-4">
            <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-900 pb-2">
              <BarChart2 className="h-4 w-4 text-blue-400" />
              Consistency Insights
            </h3>

            <div className="space-y-3.5 text-xs text-slate-300">
              <div className="flex justify-between items-center bg-slate-900/50 p-2 border border-slate-850 rounded">
                <span className="text-slate-400 uppercase text-[9px] font-bold tracking-wider">
                  7-Day Average
                </span>
                <strong className="text-slate-100 font-mono text-sm">{averageVolume} mL / day</strong>
              </div>

              <div className="flex justify-between items-center bg-slate-900/50 p-2 border border-slate-850 rounded">
                <span className="text-slate-400 uppercase text-[9px] font-bold tracking-wider">
                  Goal Adherence
                </span>
                <span className="flex items-center gap-1">
                  <Award className="h-4 w-4 text-yellow-500" />
                  <strong className="text-yellow-400 font-mono">{daysMetTarget} of 7 days</strong>
                </span>
              </div>

              <div className="flex justify-between items-center bg-slate-900/50 p-2 border border-slate-850 rounded">
                <span className="text-slate-400 uppercase text-[9px] font-bold tracking-wider">
                  Daily Target
                </span>
                <strong className="text-blue-400 font-mono">{targetVolumeMl} mL</strong>
              </div>
            </div>
          </div>

          <div className="bg-slate-950 border border-slate-850 rounded-xl p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-300 uppercase tracking-wider mb-2.5">
              <Calendar className="h-4 w-4 text-blue-400" />
              Daily Totals
            </div>
            <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
              {dailyVolumes.map((d) => {
                const met = d.volume >= targetVolumeMl;
                return (
                  <div
                    key={d.date}
                    className="flex justify-between items-center bg-slate-900/40 border border-slate-850 p-2 rounded text-xs"
                  >
                    <span className="font-mono text-slate-400">
                      {d.displayDate} {d.isToday ? "(Today)" : ""}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-slate-200 font-mono">{d.volume} mL</span>
                      <span
                        className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded ${
                          met
                            ? "bg-emerald-950/60 text-emerald-400"
                            : d.isToday
                              ? "bg-blue-950/60 text-blue-400"
                              : "bg-slate-850 text-slate-500"
                        }`}
                      >
                        {met ? "MET" : d.isToday ? "IN PROGRESS" : "UNDER"}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: SVG Line Chart */}
        <div className="lg:col-span-7 bg-slate-950 border border-slate-850 rounded-xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-slate-850 pb-2.5 mb-4">
            <span className="text-[10px] font-bold text-slate-300 uppercase tracking-widest flex items-center gap-1">
              <Droplet className="h-3.5 w-3.5 text-blue-400" /> 7-Day Fluid Volume Plot
            </span>
            <span className="text-[10px] text-slate-500 font-mono">
              Target: {targetVolumeMl} mL
            </span>
          </div>

          <div className="relative">
            <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto text-slate-400">
              {Array.from({ length: 5 }).map((_, i) => {
                const yVal = paddingY + (i / 4) * chartHeight;
                const valueLine = maxVolume - (i / 4) * rangeY;
                return (
                  <g key={i} className="opacity-30 select-none font-mono text-[9px]">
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
                      {Math.round(valueLine)}
                    </text>
                  </g>
                );
              })}

              {targetY >= paddingY && targetY <= height - paddingY && (
                <g className="opacity-70 select-none">
                  <line
                    x1={paddingX}
                    y1={targetY}
                    x2={width - paddingX}
                    y2={targetY}
                    stroke="#3b82f6"
                    strokeWidth="1.5"
                    strokeDasharray="5,3"
                  />
                  <text
                    x={width - paddingX - 10}
                    y={targetY - 6}
                    textAnchor="end"
                    fill="#3b82f6"
                    className="text-[8px] font-black font-mono uppercase tracking-wider"
                  >
                    Daily Goal ({targetVolumeMl} mL)
                  </text>
                </g>
              )}

              {areaPath && (
                <path d={areaPath} fill="url(#hydrationGradient)" className="opacity-15" />
              )}

              {linePath && (
                <path
                  d={linePath}
                  fill="none"
                  stroke="#3b82f6"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="drop-shadow-[0_2px_8px_rgba(59,130,246,0.3)]"
                />
              )}

              {points.map((pt, i) => (
                <g key={i} className="group cursor-help transition select-none">
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r="5.5"
                    fill="#010712"
                    stroke="#3b82f6"
                    strokeWidth="3.5"
                  />
                  <text
                    x={pt.x}
                    y={pt.y - 10}
                    textAnchor="middle"
                    fill="#f1f5f9"
                    className="text-[9px] font-extrabold font-mono opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                  >
                    {pt.d.volume} mL
                  </text>
                </g>
              ))}

              <g className="font-mono text-[8px] fill-slate-500 opacity-80 select-none">
                <text x={points[0].x} y={height - 5} textAnchor="start">
                  {points[0].d.displayDate.split(",")[0]}
                </text>
                <text x={points[3].x} y={height - 5} textAnchor="middle">
                  {points[3].d.displayDate.split(",")[0]}
                </text>
                <text x={points[6].x} y={height - 5} textAnchor="end">
                  {points[6].d.displayDate.split(",")[0]}
                </text>
              </g>

              <defs>
                <linearGradient id="hydrationGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3b82f6" />
                  <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
                </linearGradient>
              </defs>
            </svg>
          </div>

          <div className="bg-slate-900/60 p-3.5 rounded-lg border border-slate-850 mt-4 flex gap-2.5 text-xs text-slate-400">
            <Info className="h-4 w-4 text-blue-400 shrink-0 mt-0.5" />
            <span>
              Steady fluid intake throughout waking hours supports plasma volume, thermoregulation, and cognitive focus better than late-evening catch-up drinking.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
