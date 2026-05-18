import { existsSync } from "node:fs";
import { join } from "node:path";
import type { WeatherConfig } from "./types";

const candidates = [
  "/System/Library/Fonts/STHeiti Medium.ttc",
  "/System/Library/Fonts/PingFang.ttc",
  "/System/Library/Fonts/Hiragino Sans GB.ttc",
  "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc",
  "/usr/share/fonts/opentype/noto/NotoSerifCJK-Regular.ttc",
  "/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc",
  join(process.cwd(), "assets", "fonts", "NotoSansCJKsc-Regular.otf"),
];

export function resolveWeatherFontPath(config: WeatherConfig): string {
  if (config.fontPath && existsSync(config.fontPath)) {
    return config.fontPath;
  }

  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      return candidate;
    }
  }

  throw new Error(
    "No Chinese font file found. Set WEATHER_FONT_PATH or fontPath in secret/weather-config.local.json.",
  );
}
