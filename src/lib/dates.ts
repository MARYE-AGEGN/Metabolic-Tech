/**
 * Timezone-safe local date helpers for daily telemetry aggregation.
 */

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function parseLocalDateKey(dateStr: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateStr.trim());
  if (!match) {
    const parsed = new Date(dateStr);
    return isNaN(parsed.getTime()) ? new Date() : parsed;
  }
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  return new Date(year, month, day, 0, 0, 0, 0);
}

export function isSameLocalDay(timestampStr: string, refDate: Date = new Date()): boolean {
  if (!timestampStr) return false;
  const d = /^\d{4}-\d{2}-\d{2}$/.test(timestampStr.trim())
    ? parseLocalDateKey(timestampStr)
    : new Date(timestampStr);
  if (isNaN(d.getTime())) return false;
  return getLocalDateKey(d) === getLocalDateKey(refDate);
}

export function getLastNDaysKeys(days: number, refDate: Date = new Date()): string[] {
  const count = Math.max(1, Math.floor(days));
  return Array.from({ length: count }).map((_, i) => {
    const d = new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate());
    d.setDate(d.getDate() - (count - 1 - i));
    return getLocalDateKey(d);
  });
}

export function getStartOfLocalDaysAgo(daysAgo: number, refDate: Date = new Date()): Date {
  const d = new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate(), 0, 0, 0, 0);
  d.setDate(d.getDate() - Math.max(0, Math.floor(daysAgo)));
  return d;
}

export function formatShortLocalDate(dateStr: string): string {
  const d = parseLocalDateKey(dateStr);
  return d.toLocaleDateString([], { weekday: "short", month: "numeric", day: "numeric" });
}
