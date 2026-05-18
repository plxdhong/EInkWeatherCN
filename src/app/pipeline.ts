import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { Resvg } from "@resvg/resvg-js";
import { DISPLAY_HEIGHT, DISPLAY_WIDTH, FRAMEBUFFER_BYTES } from "../render/colors";
import { rgbaToFramebuffer } from "../render/palette";
import { encodePng } from "../render/png";

export interface RenderArtifactsInput {
  svg: string;
  outDir: string;
  baseName: string;
  jsonSuffix?: string;
  fontPath: string;
  defaultFontFamily: string;
  diagnostics: Record<string, unknown>;
}

export interface RenderArtifactsResult {
  rawPath: string;
  previewPath: string;
  svgPath: string;
  jsonPath: string;
}

export function defaultFontFamilyForPath(fontPath: string): string {
  if (fontPath.includes("PingFang")) return "PingFang SC";
  if (fontPath.includes("STHeiti")) return "Heiti SC";
  if (fontPath.includes("Hiragino")) return "Hiragino Sans GB";
  if (fontPath.includes("NotoSansCJK")) return "Noto Sans CJK SC";
  if (fontPath.includes("NotoSerifCJK")) return "Noto Serif CJK SC";
  if (fontPath.toLowerCase().includes("wqy")) return "WenQuanYi Zen Hei";
  return "sans-serif";
}

export async function writeRenderArtifacts(input: RenderArtifactsInput): Promise<RenderArtifactsResult> {
  await mkdir(input.outDir, { recursive: true });

  const resvg = new Resvg(input.svg, {
    fitTo: { mode: "original" },
    font: {
      fontFiles: [input.fontPath],
      loadSystemFonts: true,
      defaultFontFamily: input.defaultFontFamily,
    },
  });

  const rendered = resvg.render();
  const framebuffer = rgbaToFramebuffer(rendered.width, rendered.height, new Uint8Array(rendered.pixels));
  const raw = framebuffer.toPackedRaw();
  const previewScale = 2;
  const preview = encodePng(
    DISPLAY_WIDTH * previewScale,
    DISPLAY_HEIGHT * previewScale,
    framebuffer.toPreviewRgba(previewScale),
  );

  const rawPath = join(input.outDir, `${input.baseName}.raw`);
  const previewPath = join(input.outDir, `${input.baseName}-preview.png`);
  const svgPath = join(input.outDir, `${input.baseName}-layout.svg`);
  const jsonSuffix = input.jsonSuffix ?? "diagnostics";
  const jsonPath = join(input.outDir, `${input.baseName}-${jsonSuffix}.json`);

  await Bun.write(rawPath, raw);
  await Bun.write(previewPath, preview);
  await Bun.write(svgPath, input.svg);
  await Bun.write(
    jsonPath,
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        framebufferBytes: FRAMEBUFFER_BYTES,
        rawPath,
        previewPath,
        svgPath,
        ...input.diagnostics,
      },
      null,
      2,
    ),
  );

  return { rawPath, previewPath, svgPath, jsonPath };
}
