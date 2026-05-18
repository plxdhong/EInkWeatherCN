import { access, readFile } from "node:fs/promises";
import { join } from "node:path";
import type { DisplayConfig, LayoutSlot } from "./types";

const validSlots = new Set<LayoutSlot>([
  "page.full",
  "corner.topLeft",
  "corner.topRight",
  "corner.bottomLeft",
  "corner.bottomRight",
  "footer.left",
  "footer.right",
]);

async function exists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function assertTime(value: string, path: string): void {
  if (!/^\d{2}:\d{2}$/.test(value)) {
    throw new Error(`${path} must use HH:mm format.`);
  }
  const [hour, minute] = value.split(":").map(Number);
  if (hour > 23 || minute > 59) {
    throw new Error(`${path} must be a valid time.`);
  }
}

export function validateDisplayConfig(value: unknown): DisplayConfig {
  if (!isRecord(value)) {
    throw new Error("Display config must be an object.");
  }
  if (typeof value.timezone !== "string" || value.timezone.length === 0) {
    throw new Error("display.timezone must be a non-empty string.");
  }
  if (!isRecord(value.startup) || value.startup.mode !== "auto" || typeof value.startup.fallbackModule !== "string") {
    throw new Error('display.startup must include mode "auto" and fallbackModule.');
  }
  if (!isRecord(value.modules)) {
    throw new Error("display.modules must be an object.");
  }

  for (const [moduleId, moduleConfig] of Object.entries(value.modules)) {
    if (!isRecord(moduleConfig)) {
      throw new Error(`modules.${moduleId} must be an object.`);
    }
    if (typeof moduleConfig.enabled !== "boolean") {
      throw new Error(`modules.${moduleId}.enabled must be boolean.`);
    }
    if (moduleConfig.slot !== undefined && !validSlots.has(moduleConfig.slot as LayoutSlot)) {
      throw new Error(`modules.${moduleId}.slot is not a valid layout slot.`);
    }
  }

  if (!Array.isArray(value.overlays) || !value.overlays.every((item) => typeof item === "string")) {
    throw new Error("display.overlays must be an array of module ids.");
  }

  if (!Array.isArray(value.schedule)) {
    throw new Error("display.schedule must be an array.");
  }
  for (const [index, item] of value.schedule.entries()) {
    if (!isRecord(item)) {
      throw new Error(`schedule.${index} must be an object.`);
    }
    if (typeof item.id !== "string" || typeof item.module !== "string" || typeof item.time !== "string") {
      throw new Error(`schedule.${index} must include id, module, and time strings.`);
    }
    assertTime(item.time, `schedule.${index}.time`);
    if (!Array.isArray(item.days) || !item.days.every((day) => typeof day === "string")) {
      throw new Error(`schedule.${index}.days must be an array of strings.`);
    }
    if (typeof item.enabled !== "boolean") {
      throw new Error(`schedule.${index}.enabled must be boolean.`);
    }
  }

  return value as DisplayConfig;
}

export async function loadDisplayConfig(configPath?: string): Promise<{ config: DisplayConfig; path: string }> {
  const localPath = configPath ?? join(process.cwd(), "config", "display.local.json");
  const examplePath = join(process.cwd(), "config", "display.example.json");
  const path = (await exists(localPath)) ? localPath : examplePath;
  const raw = await readFile(path, "utf8");
  return { config: validateDisplayConfig(JSON.parse(raw)), path };
}
