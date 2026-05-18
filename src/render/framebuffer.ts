import {
  ColorCodeToName,
  DISPLAY_HEIGHT,
  DISPLAY_WIDTH,
  FRAMEBUFFER_BYTES,
  InkColorName,
  InkColors,
  PreviewRgb,
} from "./colors";
import { FONT_GAP, FONT_HEIGHT, FONT_WIDTH, getGlyph } from "./font5x7";

export class Framebuffer {
  readonly width = DISPLAY_WIDTH;
  readonly height = DISPLAY_HEIGHT;
  readonly pixels = new Uint8Array(this.width * this.height);

  constructor(fill: InkColorName = "white") {
    this.fill(fill);
  }

  fill(color: InkColorName): void {
    this.pixels.fill(InkColors[color]);
  }

  setPixel(x: number, y: number, color: InkColorName): void {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) {
      return;
    }
    this.pixels[y * this.width + x] = InkColors[color];
  }

  fillRect(x: number, y: number, width: number, height: number, color: InkColorName): void {
    const x0 = Math.max(0, x);
    const y0 = Math.max(0, y);
    const x1 = Math.min(this.width, x + width);
    const y1 = Math.min(this.height, y + height);

    for (let yy = y0; yy < y1; yy += 1) {
      const rowOffset = yy * this.width;
      for (let xx = x0; xx < x1; xx += 1) {
        this.pixels[rowOffset + xx] = InkColors[color];
      }
    }
  }

  strokeRect(x: number, y: number, width: number, height: number, color: InkColorName, thickness = 1): void {
    this.fillRect(x, y, width, thickness, color);
    this.fillRect(x, y + height - thickness, width, thickness, color);
    this.fillRect(x, y, thickness, height, color);
    this.fillRect(x + width - thickness, y, thickness, height, color);
  }

  drawText(
    x: number,
    y: number,
    text: string,
    color: InkColorName,
    scale = 1,
    tracking = 1,
  ): void {
    let cursorX = x;
    for (const char of text) {
      const glyph = getGlyph(char);
      for (let gy = 0; gy < FONT_HEIGHT; gy += 1) {
        for (let gx = 0; gx < FONT_WIDTH; gx += 1) {
          if (glyph[gy][gx] !== "1") {
            continue;
          }
          this.fillRect(cursorX + gx * scale, y + gy * scale, scale, scale, color);
        }
      }
      cursorX += FONT_WIDTH * scale + FONT_GAP * scale + tracking;
    }
  }

  toPackedRaw(): Uint8Array {
    const raw = new Uint8Array(FRAMEBUFFER_BYTES);
    let writeIndex = 0;

    for (let y = 0; y < this.height; y += 1) {
      const rowOffset = y * this.width;
      for (let x = 0; x < this.width; x += 2) {
        const left = this.pixels[rowOffset + x] & 0x0f;
        const right = this.pixels[rowOffset + x + 1] & 0x0f;
        raw[writeIndex] = (left << 4) | right;
        writeIndex += 1;
      }
    }

    return raw;
  }

  toPreviewRgba(scale = 1): Uint8Array {
    const scaledWidth = this.width * scale;
    const scaledHeight = this.height * scale;
    const rgba = new Uint8Array(scaledWidth * scaledHeight * 4);

    for (let y = 0; y < this.height; y += 1) {
      for (let x = 0; x < this.width; x += 1) {
        const code = this.pixels[y * this.width + x];
        const name = ColorCodeToName.get(code) ?? "white";
        const [r, g, b] = PreviewRgb[name];

        for (let sy = 0; sy < scale; sy += 1) {
          for (let sx = 0; sx < scale; sx += 1) {
            const dx = x * scale + sx;
            const dy = y * scale + sy;
            const offset = (dy * scaledWidth + dx) * 4;
            rgba[offset] = r;
            rgba[offset + 1] = g;
            rgba[offset + 2] = b;
            rgba[offset + 3] = 255;
          }
        }
      }
    }

    return rgba;
  }
}
