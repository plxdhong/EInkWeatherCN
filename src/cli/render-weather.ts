import { join } from "node:path";
import { DISPLAY_HEIGHT, DISPLAY_WIDTH } from "../render/colors";
import { defaultFontFamilyForPath, writeRenderArtifacts } from "../app/pipeline";
import type { DisplaySource, RenderContext } from "../app/types";
import { createBuiltInModuleRegistry } from "../modules";
import { loadWeatherConfig } from "../weather/config";
import { resolveWeatherFontPath } from "../weather/font-path";
import type { WeatherPageModeRequest } from "../weather/render-weather-svg";

function readArg(flag: string): string | undefined {
  const index = Bun.argv.indexOf(flag);
  return index >= 0 ? Bun.argv[index + 1] : undefined;
}

function assertSource(source: string): asserts source is DisplaySource {
  if (!["mock", "live", "auto"].includes(source)) {
    throw new Error(`Unsupported --source "${source}". Expected mock, live, or auto.`);
  }
}

function assertMode(mode: string): asserts mode is WeatherPageModeRequest {
  if (!["auto", "morning", "evening"].includes(mode)) {
    throw new Error(`Unsupported --mode "${mode}". Expected auto, morning, or evening.`);
  }
}

function moduleIdForMode(mode: WeatherPageModeRequest): string {
  if (mode === "morning") return "weather.morning";
  if (mode === "evening") return "weather.evening";
  return "weather.auto";
}

const outDir = readArg("--out-dir") ?? join(process.cwd(), "out");
const configPath = readArg("--config");
const requestedSource = readArg("--source") ?? "auto";
const requestedMode = (readArg("--mode") ?? "auto") as WeatherPageModeRequest;

try {
  assertSource(requestedSource);
  assertMode(requestedMode);

  const registry = createBuiltInModuleRegistry();
  const moduleId = moduleIdForMode(requestedMode);
  const weatherModule = registry.get(moduleId);
  const ctx: RenderContext = {
    now: new Date(),
    source: requestedSource,
    outDir,
    timezone: "Asia/Shanghai",
    display: { width: DISPLAY_WIDTH, height: DISPLAY_HEIGHT },
  };
  const options = { mode: requestedMode, configPath };
  const data = await weatherModule.load(ctx, options);
  const rendered = weatherModule.render(ctx, data, options);
  const page = typeof rendered === "string" ? { slot: "page.full" as const, svg: rendered } : rendered;
  const weatherConfig = await loadWeatherConfig(configPath);
  const fontPath = resolveWeatherFontPath(weatherConfig);
  const renderedSource = page.diagnostics?.source === "live" ? "live" : "mock";
  const baseName = renderedSource === "live" ? "weather-live" : "weather-mock";

  const artifacts = await writeRenderArtifacts({
    svg: page.svg,
    outDir,
    baseName,
    jsonSuffix: "insights",
    fontPath,
    defaultFontFamily: defaultFontFamilyForPath(fontPath),
    diagnostics: {
      ...page.diagnostics,
      rawPath: join(outDir, `${baseName}.raw`),
      previewPath: join(outDir, `${baseName}-preview.png`),
      svgPath: join(outDir, `${baseName}-layout.svg`),
      alertAttributions: [],
    },
  });

  console.log(`Wrote ${artifacts.rawPath}`);
  console.log(`Wrote ${artifacts.previewPath}`);
  console.log(`Wrote ${artifacts.svgPath}`);
  console.log(`Wrote ${artifacts.jsonPath}`);
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`render-weather: ${message}`);
  process.exit(1);
}
