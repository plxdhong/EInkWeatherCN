import { join } from "node:path";
import { DISPLAY_HEIGHT, DISPLAY_WIDTH } from "../render/colors";
import { loadDisplayConfig } from "../app/display-config";
import { composeSvg } from "../app/layout";
import { defaultFontFamilyForPath, writeRenderArtifacts } from "../app/pipeline";
import { resolveDisplayTarget } from "../app/schedule";
import type { DisplaySource, ModuleRenderResult, RenderContext } from "../app/types";
import { createBuiltInModuleRegistry } from "../modules";
import { loadWeatherConfig } from "../weather/config";
import { resolveWeatherFontPath } from "../weather/font-path";

function readArg(flag: string): string | undefined {
  const index = Bun.argv.indexOf(flag);
  return index >= 0 ? Bun.argv[index + 1] : undefined;
}

function assertSource(source: string): asserts source is DisplaySource {
  if (!["mock", "live", "auto"].includes(source)) {
    throw new Error(`Unsupported --source "${source}". Expected mock, live, or auto.`);
  }
}

function withWeatherConfigPath(
  moduleId: string,
  options: Record<string, unknown>,
  weatherConfigPath: string | undefined,
): Record<string, unknown> {
  if (!weatherConfigPath || !moduleId.startsWith("weather.")) {
    return options;
  }
  return { ...options, configPath: weatherConfigPath };
}

const outDir = readArg("--out-dir") ?? join(process.cwd(), "out");
const requestedSource = readArg("--source") ?? "auto";
const requestedModule = readArg("--module") ?? "auto";
const displayConfigPath = readArg("--display-config");
const weatherConfigPath = readArg("--weather-config");

try {
  assertSource(requestedSource);
  const { config, path: loadedConfigPath } = await loadDisplayConfig(displayConfigPath);
  const registry = createBuiltInModuleRegistry();
  const now = new Date();
  const target = resolveDisplayTarget(config, requestedModule, now);
  const moduleConfig = config.modules[target.moduleId];

  if (!moduleConfig?.enabled) {
    throw new Error(`Render module "${target.moduleId}" is not enabled in display config.`);
  }

  const ctx: RenderContext = {
    now,
    source: requestedSource,
    outDir,
    timezone: config.timezone,
    display: { width: DISPLAY_WIDTH, height: DISPLAY_HEIGHT },
  };

  const pageModule = registry.get(target.moduleId);
  if (pageModule.kind !== "page") {
    throw new Error(`Target module "${target.moduleId}" must be a page module.`);
  }

  const pageOptions = withWeatherConfigPath(target.moduleId, moduleConfig.options ?? {}, weatherConfigPath);
  const pageData = await pageModule.load(ctx, pageOptions);
  const pageRendered = pageModule.render(ctx, pageData, pageOptions);
  const page = typeof pageRendered === "string" ? { slot: "page.full" as const, svg: pageRendered } : pageRendered;

  const overlays: ModuleRenderResult[] = [];
  const overlayWarnings: string[] = [];
  const overlayDiagnostics: Record<string, unknown> = {};

  for (const overlayId of config.overlays) {
    const overlayConfig = config.modules[overlayId];
    if (!overlayConfig?.enabled) continue;
    try {
      const overlayModule = registry.get(overlayId);
      const overlayOptions = withWeatherConfigPath(overlayId, overlayConfig.options ?? {}, weatherConfigPath);
      const data = await overlayModule.load(ctx, overlayOptions);
      const rendered = overlayModule.render(ctx, data, overlayOptions);
      const result =
        typeof rendered === "string"
          ? { slot: overlayConfig.slot ?? overlayModule.defaultSlot, svg: rendered }
          : { ...rendered, slot: overlayConfig.slot ?? rendered.slot };
      overlays.push(result);
      Object.assign(overlayDiagnostics, result.diagnostics ?? {});
    } catch (error) {
      overlayWarnings.push(error instanceof Error ? error.message : String(error));
    }
  }

  const svg = composeSvg(page.svg, overlays);
  const weatherConfig = await loadWeatherConfig(weatherConfigPath);
  const fontPath = resolveWeatherFontPath(weatherConfig);
  const sourceName = requestedSource === "live" ? "live" : requestedSource === "mock" ? "mock" : "auto";
  const safeModuleName = target.moduleId.replaceAll(".", "-");
  const baseName = `display-${sourceName}-${safeModuleName}`;

  const artifacts = await writeRenderArtifacts({
    svg,
    outDir,
    baseName,
    fontPath,
    defaultFontFamily: defaultFontFamilyForPath(fontPath),
    diagnostics: {
      configPath: loadedConfigPath,
      requestedModule,
      resolvedTarget: target,
      moduleDiagnostics: page.diagnostics ?? {},
      overlayDiagnostics,
      warnings: [...(page.warnings ?? []), ...overlayWarnings],
    },
  });

  console.log(`Wrote ${artifacts.rawPath}`);
  console.log(`Wrote ${artifacts.previewPath}`);
  console.log(`Wrote ${artifacts.svgPath}`);
  console.log(`Wrote ${artifacts.jsonPath}`);
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`render-display: ${message}`);
  process.exit(1);
}
