import { ColorCodeToName, DISPLAY_HEIGHT, DISPLAY_WIDTH, InkColorName, InkColors, PreviewRgb } from "./colors";
import { Framebuffer } from "./framebuffer";

const paletteEntries = Object.entries(PreviewRgb).map(([name, rgb]) => ({
  name: name as InkColorName,
  rgb,
}));

function clampByte(value: number): number {
  return Math.max(0, Math.min(255, value));
}

function nearestPaletteEntry(r: number, g: number, b: number, neutralOnly: boolean): (typeof paletteEntries)[number] {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const chroma = max - min;
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;

  if (neutralOnly || chroma < 18) {
    return luminance < 156 ? paletteEntries[0]! : paletteEntries[1]!;
  }

  if (luminance < 42) {
    return paletteEntries[0]!;
  }

  if (luminance > 232) {
    return paletteEntries[1]!;
  }

  let best = paletteEntries[0]!;
  let bestDistance = Number.POSITIVE_INFINITY;

  for (const entry of paletteEntries) {
    const dr = r - entry.rgb[0];
    const dg = g - entry.rgb[1];
    const db = b - entry.rgb[2];
    const distance = dr * dr + dg * dg + db * db;
    if (distance < bestDistance) {
      bestDistance = distance;
      best = entry;
    }
  }

  return best;
}

function diffuseError(buffer: Float32Array, index: number, delta: number, factor: number): void {
  buffer[index] += delta * factor;
}

export function rgbaToFramebuffer(width: number, height: number, rgba: Uint8Array): Framebuffer {
  if (width !== DISPLAY_WIDTH || height !== DISPLAY_HEIGHT) {
    throw new Error(`Expected ${DISPLAY_WIDTH}x${DISPLAY_HEIGHT}, got ${width}x${height}`);
  }

  const framebuffer = new Framebuffer("white");
  const pixels = framebuffer.pixels;
  const totalPixels = width * height;
  const workR = new Float32Array(totalPixels);
  const workG = new Float32Array(totalPixels);
  const workB = new Float32Array(totalPixels);
  const alpha = new Uint8Array(totalPixels);

  for (let i = 0, pixelIndex = 0; i < rgba.length; i += 4, pixelIndex += 1) {
    workR[pixelIndex] = rgba[i] ?? 255;
    workG[pixelIndex] = rgba[i + 1] ?? 255;
    workB[pixelIndex] = rgba[i + 2] ?? 255;
    alpha[pixelIndex] = rgba[i + 3] ?? 255;
  }

  for (let y = 0; y < height; y += 1) {
    const leftToRight = y % 2 === 0;
    const startX = leftToRight ? 0 : width - 1;
    const endX = leftToRight ? width : -1;
    const stepX = leftToRight ? 1 : -1;

    for (let x = startX; x !== endX; x += stepX) {
      const pixelIndex = y * width + x;
      if (alpha[pixelIndex] < 16) {
        pixels[pixelIndex] = InkColors.white;
        continue;
      }

      const r = clampByte(workR[pixelIndex]!);
      const g = clampByte(workG[pixelIndex]!);
      const b = clampByte(workB[pixelIndex]!);
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const chroma = max - min;
      const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      const neutralOnly = chroma < 28 || (luminance > 210 && chroma < 72);
      const entry = nearestPaletteEntry(r, g, b, neutralOnly);
      pixels[pixelIndex] = InkColors[entry.name];

      const shouldDiffuse =
        !neutralOnly &&
        entry.name !== "black" &&
        entry.name !== "white" &&
        chroma >= 56 &&
        luminance >= 52 &&
        luminance <= 220;

      if (!shouldDiffuse) {
        continue;
      }

      const errorR = r - entry.rgb[0];
      const errorG = g - entry.rgb[1];
      const errorB = b - entry.rgb[2];
      const forward = leftToRight ? 1 : -1;
      const leftDiag = pixelIndex + width - forward;
      const down = pixelIndex + width;
      const rightDiag = pixelIndex + width + forward;
      const next = pixelIndex + forward;

      if (x + forward >= 0 && x + forward < width) {
        diffuseError(workR, next, errorR, 7 / 16);
        diffuseError(workG, next, errorG, 7 / 16);
        diffuseError(workB, next, errorB, 7 / 16);
      }
      if (y + 1 < height && x - forward >= 0 && x - forward < width) {
        diffuseError(workR, leftDiag, errorR, 3 / 16);
        diffuseError(workG, leftDiag, errorG, 3 / 16);
        diffuseError(workB, leftDiag, errorB, 3 / 16);
      }
      if (y + 1 < height) {
        diffuseError(workR, down, errorR, 5 / 16);
        diffuseError(workG, down, errorG, 5 / 16);
        diffuseError(workB, down, errorB, 5 / 16);
      }
      if (y + 1 < height && x + forward >= 0 && x + forward < width) {
        diffuseError(workR, rightDiag, errorR, 1 / 16);
        diffuseError(workG, rightDiag, errorG, 1 / 16);
        diffuseError(workB, rightDiag, errorB, 1 / 16);
      }
    }
  }

  return framebuffer;
}

export function framebufferToRgba(framebuffer: Framebuffer): Uint8Array {
  const rgba = new Uint8Array(framebuffer.width * framebuffer.height * 4);
  for (let i = 0; i < framebuffer.pixels.length; i += 1) {
    const name = ColorCodeToName.get(framebuffer.pixels[i]!) ?? "white";
    const [r, g, b] = PreviewRgb[name];
    const offset = i * 4;
    rgba[offset] = r;
    rgba[offset + 1] = g;
    rgba[offset + 2] = b;
    rgba[offset + 3] = 255;
  }
  return rgba;
}
