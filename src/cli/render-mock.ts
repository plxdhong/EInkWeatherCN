import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { DISPLAY_HEIGHT, DISPLAY_WIDTH, FRAMEBUFFER_BYTES } from "../render/colors";
import { renderMockDashboard } from "../render/mock-scene";
import { encodePng } from "../render/png";

const outDir = join(process.cwd(), "out");
await mkdir(outDir, { recursive: true });

const framebuffer = renderMockDashboard();
const raw = framebuffer.toPackedRaw();
const previewScale = 2;
const preview = encodePng(
  DISPLAY_WIDTH * previewScale,
  DISPLAY_HEIGHT * previewScale,
  framebuffer.toPreviewRgba(previewScale),
);

const rawPath = join(outDir, "mock-dashboard.raw");
const pngPath = join(outDir, "mock-dashboard-preview.png");
const jsonPath = join(outDir, "mock-dashboard.json");

await Bun.write(rawPath, raw);
await Bun.write(pngPath, preview);
await Bun.write(
  jsonPath,
  JSON.stringify(
    {
      width: DISPLAY_WIDTH,
      height: DISPLAY_HEIGHT,
      framebufferBytes: FRAMEBUFFER_BYTES,
      rawPath,
      previewPath: pngPath,
      note: "Preview PNG is a 2x nearest-neighbor render of the same framebuffer exported to raw.",
    },
    null,
    2,
  ),
);

console.log(`Wrote ${rawPath}`);
console.log(`Wrote ${pngPath}`);
console.log(`Wrote ${jsonPath}`);
