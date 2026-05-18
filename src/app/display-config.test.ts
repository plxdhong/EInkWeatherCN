import { describe, expect, test } from "bun:test";
import { validateDisplayConfig } from "./display-config";

const validConfig = {
  timezone: "Asia/Shanghai",
  startup: { mode: "auto", fallbackModule: "weather.auto" },
  modules: {
    "weather.auto": { enabled: true, slot: "page.full", options: { mode: "auto" } },
    "system.wifiBadge": { enabled: true, slot: "corner.bottomRight", options: { mode: "mock" } },
  },
  overlays: ["system.wifiBadge"],
  schedule: [{ id: "morning", module: "weather.auto", time: "06:00", days: ["*"], enabled: true }],
};

describe("display config", () => {
  test("accepts valid config", () => {
    expect(validateDisplayConfig(validConfig).timezone).toBe("Asia/Shanghai");
  });

  test("rejects invalid slot", () => {
    expect(() =>
      validateDisplayConfig({
        ...validConfig,
        modules: { "weather.auto": { enabled: true, slot: "middle" } },
      }),
    ).toThrow("slot is not a valid layout slot");
  });

  test("rejects invalid time", () => {
    expect(() =>
      validateDisplayConfig({
        ...validConfig,
        schedule: [{ id: "bad", module: "weather.auto", time: "25:00", days: ["*"], enabled: true }],
      }),
    ).toThrow("must be a valid time");
  });
});
