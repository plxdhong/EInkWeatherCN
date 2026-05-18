import type { DisplayConfig, DisplayScheduleItem, ResolvedDisplayTarget } from "./types";

function minutesOfDay(time: string): number {
  const [hour, minute] = time.split(":").map(Number);
  return hour * 60 + minute;
}

function zonedParts(date: Date, timeZone: string): { weekday: string; hour: number; minute: number } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  const weekday = (values.weekday ?? "sun").slice(0, 3).toLowerCase();
  const hour = Number(values.hour === "24" ? "0" : values.hour);
  const minute = Number(values.minute ?? "0");
  return { weekday, hour, minute };
}

function isActiveToday(item: DisplayScheduleItem, zonedWeekday: string): boolean {
  return item.enabled && (item.days.includes("*") || item.days.includes(zonedWeekday));
}

function dateMinutes(parts: { hour: number; minute: number }): number {
  return parts.hour * 60 + parts.minute;
}

export function resolveScheduledModule(config: DisplayConfig, now: Date): ResolvedDisplayTarget {
  const parts = zonedParts(now, config.timezone);
  const enabled = config.schedule
    .filter((item) => isActiveToday(item, parts.weekday))
    .sort((a, b) => minutesOfDay(a.time) - minutesOfDay(b.time));

  if (enabled.length === 0) {
    return { moduleId: config.startup.fallbackModule, reason: "fallback" };
  }

  const currentMinutes = dateMinutes(parts);
  const earlier = enabled.filter((item) => minutesOfDay(item.time) <= currentMinutes);
  const selected = earlier.at(-1) ?? enabled.at(-1);

  return {
    moduleId: selected?.module ?? config.startup.fallbackModule,
    scheduleId: selected?.id,
    reason: "schedule",
  };
}

export function resolveDisplayTarget(config: DisplayConfig, requestedModule: string, now: Date): ResolvedDisplayTarget {
  if (requestedModule !== "auto") {
    return { moduleId: requestedModule, reason: "explicit" };
  }
  return resolveScheduledModule(config, now);
}
