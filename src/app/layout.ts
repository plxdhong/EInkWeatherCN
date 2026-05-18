import type { ModuleRenderResult } from "./types";

export const overlayMarker = "<!-- BUNCEINK_OVERLAYS -->";

const slotOrder: Record<string, number> = {
  "corner.topLeft": 10,
  "corner.topRight": 20,
  "corner.bottomLeft": 30,
  "corner.bottomRight": 40,
  "footer.left": 50,
  "footer.right": 60,
};

export function composeSvg(pageSvg: string, overlays: ModuleRenderResult[]): string {
  const overlaySvg = overlays
    .slice()
    .sort((a, b) => (slotOrder[a.slot] ?? 999) - (slotOrder[b.slot] ?? 999))
    .map((overlay) => overlay.svg)
    .join("\n");

  if (pageSvg.includes(overlayMarker)) {
    return pageSvg.replace(overlayMarker, `${overlayMarker}\n${overlaySvg}`);
  }

  return pageSvg.replace("</svg>", `${overlaySvg}\n</svg>`);
}
