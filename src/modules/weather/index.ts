import type { RenderContext, RenderModule } from "../../app/types";
import { loadWeatherConfig, hasLiveWeatherConfig } from "../../weather/config";
import { resolveWeatherFontPath } from "../../weather/font-path";
import { buildWeatherInsight } from "../../weather/insights";
import { mockWeatherBundle } from "../../weather/mock-data";
import { QWeatherClient } from "../../weather/qweather-client";
import { buildWeatherSvg, resolveWeatherPageMode } from "../../weather/render-weather-svg";
import type { WeatherPageModeRequest } from "../../weather/render-weather-svg";
import type { WeatherBundle } from "../../weather/types";

interface WeatherModuleOptions {
  mode?: WeatherPageModeRequest;
  configPath?: string;
}

interface WeatherModuleData {
  bundle: WeatherBundle;
  warning?: string;
  fontPath: string;
}

const fontStack = "PingFang SC, Heiti SC, Hiragino Sans GB, Noto Sans CJK SC, WenQuanYi Zen Hei, sans-serif";

async function loadWeatherBundle(ctx: RenderContext, options: WeatherModuleOptions): Promise<WeatherModuleData> {
  const config = await loadWeatherConfig(options.configPath);
  const fontPath = resolveWeatherFontPath(config);

  if (ctx.source === "mock") {
    return { bundle: mockWeatherBundle, fontPath };
  }

  if (ctx.source === "live") {
    if (!hasLiveWeatherConfig(config)) {
      throw new Error("Live weather config is incomplete.");
    }
    return { bundle: await new QWeatherClient(config).fetchBundle(), fontPath };
  }

  if (hasLiveWeatherConfig(config)) {
    try {
      return { bundle: await new QWeatherClient(config).fetchBundle(), fontPath };
    } catch (error) {
      return {
        bundle: mockWeatherBundle,
        warning: error instanceof Error ? error.message : String(error),
        fontPath,
      };
    }
  }

  return { bundle: mockWeatherBundle, warning: "Live weather config is incomplete, fallback to mock data.", fontPath };
}

function createWeatherModule(id: string, mode: WeatherPageModeRequest): RenderModule<WeatherModuleOptions, WeatherModuleData> {
  return {
    id,
    kind: "page",
    defaultSlot: "page.full",
    load(ctx, options) {
      return loadWeatherBundle(ctx, options);
    },
    render(ctx, data, options) {
      const requestedMode = options.mode ?? mode;
      const insight = buildWeatherInsight(data.bundle);
      const pageMode = resolveWeatherPageMode(data.bundle, requestedMode);
      return {
        slot: "page.full",
        svg: buildWeatherSvg(data.bundle, insight, fontStack, requestedMode),
        diagnostics: {
          source: data.bundle.source,
          pageMode,
          warning: data.warning,
          resolvedLocation: data.bundle.resolvedLocation,
          headlineZh: insight.headlineZh,
          summaryZh: insight.summaryZh,
          metrics: insight.metrics,
          fontPath: data.fontPath,
          contextSource: ctx.source,
        },
        warnings: data.warning ? [data.warning] : [],
      };
    },
  };
}

export const weatherModules = [
  createWeatherModule("weather.auto", "auto"),
  createWeatherModule("weather.morning", "morning"),
  createWeatherModule("weather.evening", "evening"),
];
