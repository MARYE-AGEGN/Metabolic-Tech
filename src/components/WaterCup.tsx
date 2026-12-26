import React, { useEffect, useRef, useState } from "react";
import { HydrationLog } from "../types";
import { playAlertChime } from "../lib/audio";
import { isSameLocalDay } from "../lib/dates";
import { Droplet, AlertTriangle, Volume2, ShieldAlert, CheckCircle, Edit2, Check, X, Clock, Plus } from "lucide-react";

interface WaterCupProps {
  hydrationLogs: HydrationLog[];
  targetVolumeMl: number;
  onLogHydration: (volumeMl: number) => void;
  onDeleteHydration: (id: string) => void;
  onUpdateHydration: (id: string, volumeMl: number, timestamp: string) => void;
  uxMode?: "simple" | "expert";
}

function isWithinWakingHours(hour: number, start: number, end: number): boolean {
  if (start === end) return true;
  if (start < end) return hour >= start && hour < end;
  // Wrap-around window (e.g. night shift: 20:00 -> 08:00)
  return hour >= start || hour < end;
}

export default function WaterCup({
  hydrationLogs,
  targetVolumeMl,
  onLogHydration,
  onDeleteHydration,
  onUpdateHydration,
  uxMode = "simple",
}: WaterCupProps) {
  const [wakingHourStart, setWakingHourStart] = useState<number>(() => {
    const saved = localStorage.getItem("wakingHourStart");
    return saved !== null ? parseInt(saved, 10) : 8;
  });
  const [wakingHourEnd, setWakingHourEnd] = useState<number>(() => {
    const saved = localStorage.getItem("wakingHourEnd");
    return saved !== null ? parseInt(saved, 10) : 22;
  });
  const [reminderIntervalMins, setReminderIntervalMins] = useState<number>(() => {
    const saved = localStorage.getItem("reminderIntervalMins");
    return saved !== null ? parseInt(saved, 10) : 120;
  });
  const [alarmActive, setAlarmActive] = useState<boolean>(() => {
    const saved = localStorage.getItem("alarmActive");
    return saved !== null ? saved === "true" : true;
  });
  const [snoozedUntil, setSnoozedUntil] = useState<number>(() => {
    const saved = localStorage.getItem("hydrationSnoozedUntil");
    return saved !== null ? parseInt(saved, 10) : 0;
  });

  const [customVolume, setCustomVolume] = useState("");
  const [editingHydrationId, setEditingHydrationId] = useState<string | null>(null);
  const [editHydrationVolume, setEditHydrationVolume] = useState("");
  const [editHydrationTime, setEditHydrationTime] = useState("");

  const [minutesSinceLastDrink, setMinutesSinceLastDrink] = useState<number | null>(null);
  const [showInAppAlert, setShowInAppAlert] = useState(false);
  const [permissionState, setPermissionState] = useState<NotificationPermission>("default");

  // Rate-limit chime + desktop notifications to once every 30 minutes
  const lastNotifiedAtRef = useRef<number>(0);

  useEffect(() => {
    localStorage.setItem("wakingHourStart", wakingHourStart.toString());
  }, [wakingHourStart]);

  useEffect(() => {
    localStorage.setItem("wakingHourEnd", wakingHourEnd.toString());
  }, [wakingHourEnd]);

  useEffect(() => {
    localStorage.setItem("reminderIntervalMins", reminderIntervalMins.toString());
  }, [reminderIntervalMins]);

  useEffect(() => {
    localStorage.setItem("alarmActive", alarmActive.toString());
  }, [alarmActive]);

  useEffect(() => {
    localStorage.setItem("hydrationSnoozedUntil", snoozedUntil.toString());
  }, [snoozedUntil]);

  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      setPermissionState(Notification.permission);
    }
  }, []);

  const handleStartEditHydration = (log: HydrationLog) => {
    setEditingHydrationId(log.id);
    setEditHydrationVolume(log.volume_ml.toString());
    const dateObj = new Date(log.timestamp);
    const hh = String(dateObj.getHours()).padStart(2, "0");
    const mm = String(dateObj.getMinutes()).padStart(2, "0");
    setEditHydrationTime(`${hh}:${mm}`);
  };

  const handleSaveEditHydration = (id: string, originalTimestamp: string) => {
    const vol = parseInt(editHydrationVolume, 10);
    if (isNaN(vol) || vol < 10) return;

    const dateObj = new Date(originalTimestamp);
    const [hh, mm] = editHydrationTime.split(":");
    const hhNum = parseInt(hh, 10);
    const mmNum = parseInt(mm, 10);
    if (!Number.isFinite(hhNum) || !Number.isFinite(mmNum)) return;
    dateObj.setHours(hhNum);
    dateObj.setMinutes(mmNum);

    onUpdateHydration(id, vol, dateObj.toISOString());
    setEditingHydrationId(null);
  };

  const handleCustomVolumeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const vol = parseInt(customVolume, 10);
    if (isNaN(vol) || vol < 10) return;
    onLogHydration(vol);
    setCustomVolume("");
    setShowInAppAlert(false);
    setSnoozedUntil(0);
    lastNotifiedAtRef.current = 0;
  };

  const todayLogs = hydrationLogs.filter((log) => isSameLocalDay(log.timestamp));
  const totalTodayMl = Math.round(todayLogs.reduce((sum, item) => sum + item.volume_ml, 0));
  const percentComplete = targetVolumeMl > 0 ? Math.min(100, Math.round((totalTodayMl / targetVolumeMl) * 100)) : 0;

  const requestNotificationPermission = async () => {
    if (typeof window !== "undefined" && "Notification" in window) {
      try {
        const result = await Notification.requestPermission();
        setPermissionState(result);
      } catch (e) {
        console.warn("Notification request permission failed", e);
      }
    }
  };

  const fireSoundAndNotification = (mins: number) => {
    const nowMs = Date.now();
    // Play chime / OS notification at most once every 30 minutes
    if (nowMs - lastNotifiedAtRef.current < 30 * 60 * 1000) {
      return;
    }
    lastNotifiedAtRef.current = nowMs;
    playAlertChime();

    if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
      new Notification(uxMode === "simple" ? "Time to Drink Water" : "Hydration Interval Reminder", {
        body:
          uxMode === "simple"
            ? `It has been ${mins} minutes since your last glass of water.`
            : `${mins} minutes elapsed since last fluid log. Drink 250-350 mL to maintain hydration pace.`,
        icon: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%2360a5fa'><path d='M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z'/></svg>",
      });
    }
  };

  useEffect(() => {
    const checkHydrationAlarm = () => {
      const now = new Date();
      const currentHour = now.getHours();

      let diffMins: number;
      if (hydrationLogs.length === 0) {
        const wakingTime = new Date();
        wakingTime.setHours(wakingHourStart, 0, 0, 0);
        if (wakingTime.getTime() > now.getTime()) {
          wakingTime.setDate(wakingTime.getDate() - 1);
        }
        diffMins = Math.max(0, Math.floor((now.getTime() - wakingTime.getTime()) / 60000));
      } else {
        const sortedLogs = [...hydrationLogs].sort(
          (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
        );
        const lastLogTime = new Date(sortedLogs[0].timestamp);
        diffMins = Math.max(0, Math.floor((now.getTime() - lastLogTime.getTime()) / 60000));
      }

      const inWindow = isWithinWakingHours(currentHour, wakingHourStart, wakingHourEnd);
      setMinutesSinceLastDrink(inWindow ? diffMins : null);

      if (!alarmActive || !inWindow || Date.now() < snoozedUntil) {
        setShowInAppAlert(false);
        return;
      }

      if (diffMins >= reminderIntervalMins) {
        setShowInAppAlert(true);
        fireSoundAndNotification(diffMins);
      } else {
        setShowInAppAlert(false);
      }
    };

    checkHydrationAlarm();
    const interval = setInterval(checkHydrationAlarm, 15000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrationLogs, wakingHourStart, wakingHourEnd, reminderIntervalMins, alarmActive, snoozedUntil, uxMode]);

  const handleQuickDrink = (volumeMl: number) => {
    onLogHydration(volumeMl);
    setShowInAppAlert(false);
    setSnoozedUntil(0);
    lastNotifiedAtRef.current = 0;
  };

  const handleSnooze = () => {
    setShowInAppAlert(false);
    setSnoozedUntil(Date.now() + 30 * 60 * 1000);
  };

  const isSnoozed = snoozedUntil > Date.now();
  const isSimple = uxMode === "simple";

  return (
    <div
      className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6"
      id="osmoregulation-hydration-station"
    >
      <div className="flex items-center justify-between border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-xl font-bold text-slate-100 tracking-tight flex items-center gap-2">
            <Droplet className="h-5 w-5 text-blue-400" />
            {isSimple ? "Water Tracker & Drinking Reminders" : "Hydration & Osmoregulation Monitor"}
          </h2>
          <p className="text-sm text-slate-400 mt-0.5">
            {isSimple
              ? "Log your water intake and customize reminder alerts during your waking hours."
              : "Track cumulative daily fluid volume against personalized osmoregulation intervals."}
          </p>
        </div>
      </div>

      {/* In-App Reminder Banner */}
      {showInAppAlert && (
        <div className="bg-amber-950/60 border border-amber-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="bg-amber-500 text-slate-950 p-2 rounded-lg shrink-0">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-sm font-black text-amber-300">
                {isSimple ? "Time to Drink Water" : "Hydration Interval Reached"}
              </h4>
              <p className="text-xs text-slate-300 mt-0.5">
                It has been{" "}
                <strong className="text-amber-400 text-sm font-mono">{minutesSinceLastDrink}</strong>{" "}
                minutes since your last logged drink.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleQuickDrink(250)}
              className="bg-blue-500 hover:bg-blue-600 text-slate-950 text-xs font-bold px-3 py-1.5 rounded transition cursor-pointer"
            >
              Drink 250 mL
            </button>
            <button
              type="button"
              onClick={handleSnooze}
              className="bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold px-3 py-1.5 rounded transition cursor-pointer"
            >
              Snooze 30m
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
        {/* Left: Visual Water Cup */}
        <div className="md:col-span-5 flex flex-col items-center justify-center space-y-4">
          <div className="relative w-full max-w-[200px] h-[180px] border-2 border-slate-800 border-t-0 bg-blue-500/5 rounded-b-xl overflow-hidden flex flex-col justify-end">
            <div
              className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-blue-500/40 to-blue-500/20 transition-all duration-500 ease-out z-10"
              style={{ height: `${percentComplete}%` }}
            />

            <div className="absolute inset-0 flex flex-col items-center justify-center text-center z-20">
              <span className="text-3xl font-black text-slate-100 font-mono tracking-tight">
                {totalTodayMl}
              </span>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono mt-1">
                mL / {targetVolumeMl} mL
              </span>
              <span className="text-[10px] bg-blue-950/80 text-blue-400 font-mono font-bold px-1.5 py-0.5 rounded border border-blue-900/40 mt-2">
                {percentComplete}% Completed
              </span>
            </div>
          </div>

          {minutesSinceLastDrink !== null ? (
            <span className="text-xs text-slate-400 font-mono select-none">
              {isSimple ? "Time since last drink: " : "Elapsed since last fluid intake: "}
              <strong className="text-blue-400 font-bold">{minutesSinceLastDrink}m</strong>
            </span>
          ) : (
            <span className="text-xs text-slate-500 font-mono select-none">
              Outside active reminder hours ({wakingHourStart}:00 – {wakingHourEnd}:00)
            </span>
          )}
        </div>

        {/* Right: Quick Loggers & Reminder Settings */}
        <div className="md:col-span-7 space-y-6">
          <div className="space-y-2">
            <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
              {isSimple ? "Log Water Intake" : "Quick Fluid Entry"}
            </h3>
            <div className="grid grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => handleQuickDrink(250)}
                className="bg-slate-950 border border-slate-800 hover:border-blue-500 rounded-xl p-3 flex flex-col items-center justify-center gap-1.5 transition text-center group active:scale-95 cursor-pointer"
              >
                <Droplet className="h-5 w-5 text-blue-400 group-hover:scale-110 transition" />
                <span className="text-xs font-bold text-slate-100">+250 mL</span>
                <span className="text-[9px] text-slate-500 uppercase tracking-widest">
                  {isSimple ? "Glass" : "Standard"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleQuickDrink(500)}
                className="bg-slate-950 border border-slate-800 hover:border-blue-500 rounded-xl p-3 flex flex-col items-center justify-center gap-1.5 transition text-center group active:scale-95 cursor-pointer"
              >
                <Droplet className="h-6 w-6 text-blue-400 group-hover:scale-110 transition" />
                <span className="text-xs font-bold text-slate-100">+500 mL</span>
                <span className="text-[9px] text-slate-500 uppercase tracking-widest">
                  {isSimple ? "Bottle" : "Flask"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleQuickDrink(1000)}
                className="bg-slate-950 border border-slate-800 hover:border-blue-500 rounded-xl p-3 flex flex-col items-center justify-center gap-1.5 transition text-center group active:scale-95 cursor-pointer"
              >
                <Droplet className="h-7 w-7 text-blue-400 group-hover:scale-110 transition" />
                <span className="text-xs font-bold text-slate-100">+1000 mL</span>
                <span className="text-[9px] text-slate-500 uppercase tracking-widest">
                  {isSimple ? "Large Bottle" : "1 Liter"}
                </span>
              </button>
            </div>

            <form
              onSubmit={handleCustomVolumeSubmit}
              className="flex gap-2 items-center bg-slate-950 border border-slate-800 p-2 rounded-xl mt-3"
            >
              <div className="relative flex-1">
                <input
                  type="number"
                  min="10"
                  max="5000"
                  required
                  placeholder={isSimple ? "Custom volume (e.g. 330)" : "Custom fluid volume (mL)"}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 pr-10 text-xs text-slate-100 font-mono focus:outline-none focus:border-blue-500 placeholder-slate-600"
                  value={customVolume}
                  onChange={(e) => setCustomVolume(e.target.value)}
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[9px] text-slate-500 uppercase tracking-wider font-extrabold font-mono">
                  mL
                </span>
              </div>
              <button
                type="submit"
                className="bg-blue-500 hover:bg-blue-600 text-slate-950 font-bold px-3 py-1.5 rounded-lg text-xs tracking-wider flex items-center gap-1 cursor-pointer transition active:scale-95"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </form>
          </div>

          {/* Reminder Controller Config */}
          <div className="bg-slate-950 border border-slate-850 rounded-xl p-4 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
              <span className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                <Volume2 className="h-4 w-4 text-emerald-400" />
                {isSimple ? "Drinking Reminders" : "Hydration Reminder Settings"}
              </span>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  className="sr-only peer"
                  checked={alarmActive}
                  onChange={(e) => setAlarmActive(e.target.checked)}
                />
                <div className="w-9 h-5 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-300 after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-500" />
                <span className="ml-2 text-xs font-mono text-slate-300">
                  {alarmActive ? "ACTIVE" : "PAUSED"}
                </span>
              </label>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-[10px] text-slate-500 uppercase tracking-wider mb-1.5">
                  Start Hour
                </label>
                <select
                  className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1.5 text-slate-100 text-xs font-mono"
                  value={wakingHourStart}
                  onChange={(e) => setWakingHourStart(parseInt(e.target.value, 10))}
                >
                  {Array.from({ length: 24 }).map((_, i) => (
                    <option key={i} value={i}>
                      {i === 0 ? "12 AM" : i === 12 ? "12 PM" : i > 12 ? `${i - 12} PM` : `${i} AM`}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] text-slate-500 uppercase tracking-wider mb-1.5">
                  End Hour
                </label>
                <select
                  className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1.5 text-slate-100 text-xs font-mono"
                  value={wakingHourEnd}
                  onChange={(e) => setWakingHourEnd(parseInt(e.target.value, 10))}
                >
                  {Array.from({ length: 24 }).map((_, i) => (
                    <option key={i} value={i}>
                      {i === 0 ? "12 AM" : i === 12 ? "12 PM" : i > 12 ? `${i - 12} PM` : `${i} AM`}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] text-slate-500 uppercase tracking-wider mb-1.5">
                  Interval
                </label>
                <select
                  className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1.5 text-slate-100 text-xs font-mono"
                  value={reminderIntervalMins}
                  onChange={(e) => setReminderIntervalMins(parseInt(e.target.value, 10))}
                >
                  <option value={60}>Every 60m</option>
                  <option value={90}>Every 90m</option>
                  <option value={120}>Every 120m</option>
                </select>
              </div>
            </div>

            {isSnoozed && (
              <div className="flex items-center justify-between text-[11px] bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-lg text-slate-300">
                <span>
                  Reminder snoozed until{" "}
                  <strong className="font-mono">
                    {new Date(snoozedUntil).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={() => setSnoozedUntil(0)}
                  className="text-blue-400 hover:underline font-bold cursor-pointer"
                >
                  Resume
                </button>
              </div>
            )}

            <div className="flex items-center justify-between pt-1 text-slate-400">
              <span className="text-[10px] flex items-center gap-1">
                {permissionState === "granted" ? (
                  <>
                    <CheckCircle className="h-3.5 w-3.5 text-emerald-400" />
                    Browser Notifications Enabled
                  </>
                ) : (
                  <>
                    <ShieldAlert className="h-3.5 w-3.5 text-amber-500" />
                    Browser Notifications Not Enabled
                  </>
                )}
              </span>
              {permissionState !== "granted" && (
                <button
                  type="button"
                  onClick={requestNotificationPermission}
                  className="text-[10px] bg-slate-900 hover:bg-slate-800 text-blue-400 font-bold px-2 py-1 rounded border border-slate-800 hover:border-blue-500 transition cursor-pointer"
                >
                  Enable Alerts
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Today's Water Logs */}
      {todayLogs.length > 0 && (
        <div className="border border-slate-800 rounded-lg p-4 bg-slate-950 font-sans animate-fadeIn">
          <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-2.5">
            {isSimple ? "Today's Water Entries" : "Intraday Hydration Log"}
          </h4>
          <div className="max-h-48 overflow-y-auto space-y-2 divide-y divide-slate-900">
            {todayLogs.map((log) =>
              editingHydrationId === log.id ? (
                <div
                  key={log.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs py-2 text-slate-300 animate-fadeIn"
                >
                  <div className="flex flex-wrap gap-2 items-center flex-1">
                    <div className="relative w-24">
                      <input
                        type="number"
                        min="10"
                        required
                        className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-xs text-slate-100 font-mono focus:outline-none focus:border-blue-500"
                        value={editHydrationVolume}
                        onChange={(e) => setEditHydrationVolume(e.target.value)}
                      />
                      <span className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[9px] text-slate-500">
                        mL
                      </span>
                    </div>
                    <input
                      type="time"
                      required
                      className="bg-slate-900 border border-slate-800 rounded px-2 py-1 text-xs text-slate-100 font-mono focus:outline-none focus:border-blue-500"
                      value={editHydrationTime}
                      onChange={(e) => setEditHydrationTime(e.target.value)}
                    />
                  </div>
                  <div className="flex items-center gap-2 justify-end">
                    <button
                      type="button"
                      onClick={() => handleSaveEditHydration(log.id, log.timestamp)}
                      className="text-emerald-400 hover:text-emerald-300 p-1 flex items-center gap-0.5 text-[10px] font-bold uppercase cursor-pointer"
                    >
                      <Check className="h-3.5 w-3.5" /> Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingHydrationId(null)}
                      className="text-slate-400 hover:text-slate-300 p-1 flex items-center gap-0.5 text-[10px] font-semibold uppercase cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" /> Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div key={log.id} className="flex justify-between items-center text-xs py-2 text-slate-300">
                  <span className="flex items-center gap-1.5 font-mono">
                    <Droplet className="h-3.5 w-3.5 text-blue-400" />
                    <strong>{log.volume_ml} mL</strong>
                    <span className="text-[10px] text-slate-500 flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {new Date(log.timestamp).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleStartEditHydration(log)}
                      className="text-slate-500 hover:text-blue-400 p-1 rounded transition cursor-pointer"
                      title="Edit entry"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteHydration(log.id)}
                      className="text-slate-500 hover:text-red-400 p-1 rounded transition cursor-pointer"
                      title="Delete entry"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
}
