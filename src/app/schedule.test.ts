import { describe, expect, test } from "bun:test";
import { resolveDisplayTarget } from "./schedule";
import type { DisplayConfig } from "./types";

const config: DisplayConfig = {
  timezone: "Asia/Shanghai",
  startup: { mode: "auto", fallbackModule: "weather.auto" },
  modules: {
    "weather.auto": { enabled: true },
    "weather.morning": { enabled: true },
    "weather.evening": { enabled: true },
  },
  overlays: [],
  schedule: [
    { id: "morning-weather", module: "weather.morning", time: "06:00", days: ["*"], enabled: true },
    { id: "evening-weather", module: "weather.evening", time: "20:00", days: ["*"], enabled: true },
  ],
};

describe("schedule resolver", () => {
  test("uses morning module after 06:00", () => {
    const result = resolveDisplayTarget(config, "auto", new Date("2026-05-10T06:10:00+08:00"));

    expect(result.moduleId).toBe("weather.morning");
    expect(result.scheduleId).toBe("morning-weather");
  });

  test("uses evening module after 20:00", () => {
    const result = resolveDisplayTarget(config, "auto", new Date("2026-05-10T20:10:00+08:00"));

    expect(result.moduleId).toBe("weather.evening");
  });

  test("uses previous day evening module after midnight", () => {
    const result = resolveDisplayTarget(config, "auto", new Date("2026-05-10T01:10:00+08:00"));

    expect(result.moduleId).toBe("weather.evening");
  });

  test("explicit module bypasses schedule", () => {
    const result = resolveDisplayTarget(config, "weather.morning", new Date("2026-05-10T22:10:00+08:00"));

    expect(result).toEqual({ moduleId: "weather.morning", reason: "explicit" });
  });
});
