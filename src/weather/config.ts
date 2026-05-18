import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { WeatherConfig } from "./types";

const DEFAULT_CONFIG_PATH = join(process.cwd(), "secret", "weather-config.local.json");

function envValue(name: string): string | undefined {
  const value = process.env[name];
  return value && value.trim() !== "" ? value.trim() : undefined;
}

export async function loadWeatherConfig(configPath = DEFAULT_CONFIG_PATH): Promise<WeatherConfig> {
  if (existsSync(configPath)) {
    const raw = await readFile(configPath, "utf8");
    return JSON.parse(raw) as WeatherConfig;
  }

  return {
    apiHost: envValue("QWEATHER_API_HOST"),
    developerId: envValue("QWEATHER_DEVELOPER_ID"),
    projectId: envValue("QWEATHER_PROJECT_ID") ?? "",
    credentialId: envValue("QWEATHER_CREDENTIAL_ID") ?? "",
    privateKeyPath: envValue("QWEATHER_PRIVATE_KEY_PATH") ?? join(process.cwd(), "secret", "weather-private.pem"),
    fontPath: envValue("WEATHER_FONT_PATH"),
    location: envValue("QWEATHER_LOCATION_QUERY")
      ? {
          query: envValue("QWEATHER_LOCATION_QUERY")!,
          adm: envValue("QWEATHER_LOCATION_ADM"),
          range: envValue("QWEATHER_LOCATION_RANGE"),
          nameOverride: envValue("QWEATHER_LOCATION_NAME"),
        }
      : undefined,
  };
}

export function hasLiveWeatherConfig(config: WeatherConfig): boolean {
  return Boolean(config.apiHost && config.location?.query && config.projectId && config.credentialId && config.privateKeyPath);
}

export function normalizeApiHost(host: string): string {
  return host.replace(/^https?:\/\//, "").replace(/\/+$/, "");
}
