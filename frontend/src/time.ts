import type { HomeAssistant } from "./types";

const toDate = (t: string | Date): Date => (t instanceof Date ? t : new Date(t));

export function minutesUntil(t: string | Date, now: Date): number {
  const diff = toDate(t).getTime() - now.getTime();
  if (!Number.isFinite(diff)) return 0;
  return Math.max(0, Math.floor(diff / 60000));
}

export function ageSeconds(t: string | Date, now: Date): number {
  const diff = now.getTime() - toDate(t).getTime();
  if (!Number.isFinite(diff)) return 0;
  return Math.max(0, Math.floor(diff / 1000));
}

export function ageMinutes(t: string | Date, now: Date): number {
  return Math.floor(ageSeconds(t, now) / 60);
}

function zoneOf(hass: HomeAssistant): string | undefined {
  return hass.locale?.time_zone === "server" ? hass.config?.time_zone : undefined;
}

export function formatClock(t: string | Date, hass: HomeAssistant): string {
  const opts: Intl.DateTimeFormatOptions = { hour: "2-digit", minute: "2-digit" };
  if (hass.locale?.time_format === "12") opts.hour12 = true;
  else if (hass.locale?.time_format === "24") opts.hour12 = false;
  const tz = zoneOf(hass);
  if (tz) opts.timeZone = tz;
  return new Intl.DateTimeFormat(hass.locale?.language, opts).format(toDate(t));
}

function dayKey(d: Date, tz: string | undefined): string {
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    ...(tz ? { timeZone: tz } : {}),
  }).format(d);
}

function nextDayKey(key: string): string {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10);
}

export function nextActiveLabel(t: string | Date, now: Date, hass: HomeAssistant): string {
  const d = toDate(t);
  const tz = zoneOf(hass);
  const clock = formatClock(d, hass);
  const day = dayKey(d, tz);
  if (day === dayKey(now, tz)) return `today ${clock}`;
  if (day === nextDayKey(dayKey(now, tz))) return `tomorrow ${clock}`;
  const weekday = new Intl.DateTimeFormat(hass.locale?.language, {
    weekday: "short",
    ...(tz ? { timeZone: tz } : {}),
  }).format(d);
  return `${weekday} ${clock}`;
}
