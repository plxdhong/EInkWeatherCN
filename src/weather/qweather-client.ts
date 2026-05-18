import { readFile } from "node:fs/promises";
import { createPrivateKey, sign } from "node:crypto";
import { normalizeApiHost } from "./config";
import type {
  QWeatherAlert,
  QWeatherDaily,
  QWeatherHistoricalDaily,
  QWeatherHistoricalHourly,
  QWeatherHourly,
  QWeatherLocation,
  QWeatherMinutely,
  QWeatherNow,
  WeatherBundle,
  WeatherConfig,
} from "./types";

function b64url(input: Buffer | string): string {
  return Buffer.from(input).toString("base64url");
}

async function createJwt(config: WeatherConfig): Promise<string> {
  const privatePem = await readFile(config.privateKeyPath, "utf8");
  const privateKey = createPrivateKey(privatePem);
  const iat = Math.floor(Date.now() / 1000) - 30;
  const exp = iat + 900;
  const header = b64url(JSON.stringify({ alg: "EdDSA", kid: config.credentialId }));
  const payload = b64url(JSON.stringify({ sub: config.projectId, iat, exp }));
  const body = `${header}.${payload}`;
  const signature = sign(null, Buffer.from(body), privateKey);
  return `${body}.${b64url(signature)}`;
}

function toUrl(host: string, path: string, query?: Record<string, string | undefined>): URL {
  const url = new URL(`https://${normalizeApiHost(host)}${path}`);
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== "") {
      url.searchParams.set(key, value);
    }
  }
  return url;
}

const WEATHER_LANG = "zh-hans";

export class QWeatherClient {
  constructor(private readonly config: WeatherConfig) {}

  private async request<T>(path: string, query?: Record<string, string | undefined>): Promise<T> {
    if (!this.config.apiHost) {
      throw new Error("Missing QWeather API Host. Add apiHost to secret/weather-config.local.json.");
    }
    const token = await createJwt(this.config);
    const response = await fetch(toUrl(this.config.apiHost, path, query), {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`QWeather request failed: ${response.status} ${response.statusText} ${text}`);
    }

    return (await response.json()) as T;
  }

  async resolveLocation(): Promise<QWeatherLocation> {
    const query = this.config.location?.query;
    if (!query) {
      throw new Error("Missing QWeather location query. Add location.query to secret/weather-config.local.json.");
    }

    const response = await this.request<{ code: string; location?: QWeatherLocation[] }>("/geo/v2/city/lookup", {
      location: query,
      adm: this.config.location?.adm,
      range: this.config.location?.range,
      number: "1",
      lang: WEATHER_LANG,
    });

    const first = response.location?.[0];
    if (!first) {
      throw new Error(`QWeather could not resolve location '${query}'.`);
    }

    if (this.config.location?.nameOverride) {
      first.name = this.config.location.nameOverride;
    }

    return first;
  }

  async fetchBundle(): Promise<WeatherBundle> {
    const location = await this.resolveLocation();
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayDate = `${yesterday.getFullYear()}${String(yesterday.getMonth() + 1).padStart(2, "0")}${String(
      yesterday.getDate(),
    ).padStart(2, "0")}`;

    const [now, daily, hourly, historical, minutely, alerts] = await Promise.all([
      this.request<{ code: string; now: QWeatherNow }>("/v7/weather/now", {
        location: location.id,
        lang: WEATHER_LANG,
      }),
      this.request<{ code: string; daily: QWeatherDaily[] }>("/v7/weather/7d", {
        location: location.id,
        lang: WEATHER_LANG,
      }),
      this.request<{ code: string; hourly: QWeatherHourly[] }>("/v7/weather/24h", {
        location: location.id,
        lang: WEATHER_LANG,
      }),
      this.request<{ code: string; weatherDaily: QWeatherHistoricalDaily; weatherHourly: QWeatherHistoricalHourly[] }>(
        "/v7/historical/weather",
        {
          location: location.id,
          date: yesterdayDate,
          lang: WEATHER_LANG,
        },
      ),
      this.request<{ code: string; summary?: string; minutely?: QWeatherMinutely["minutely"] }>("/v7/minutely/5m", {
        location: `${Number(location.lon).toFixed(2)},${Number(location.lat).toFixed(2)}`,
        lang: WEATHER_LANG,
      }).catch(() => ({ code: "200", summary: undefined, minutely: undefined })),
      this.request<{ alerts?: QWeatherAlert[]; metadata?: { attributions?: string[] } }>(
        `/weatheralert/v1/current/${Number(location.lat).toFixed(2)}/${Number(location.lon).toFixed(2)}`,
        {
          localTime: "true",
          lang: WEATHER_LANG,
        },
      ).catch(() => ({ alerts: [], metadata: { attributions: [] } })),
    ]);

    return {
      source: "live",
      resolvedLocation: location,
      now: now.now,
      daily: daily.daily,
      hourly: hourly.hourly,
      historicalDaily: historical.weatherDaily,
      historicalHourly: historical.weatherHourly,
      minutely:
        minutely.summary || minutely.minutely
          ? {
              summary: minutely.summary ?? "",
              minutely: minutely.minutely ?? [],
            }
          : undefined,
      alerts: alerts.alerts ?? [],
      alertAttributions: alerts.metadata?.attributions ?? [],
    };
  }
}
