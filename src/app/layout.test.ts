import { describe, expect, test } from "bun:test";
import { composeSvg, overlayMarker } from "./layout";

describe("composeSvg", () => {
  test("inserts overlays at marker", () => {
    const svg = `<svg><g>${overlayMarker}</g></svg>`;
    const result = composeSvg(svg, [{ slot: "corner.bottomRight", svg: '<g id="wifi"/>' }]);

    expect(result).toContain(`${overlayMarker}\n<g id="wifi"/>`);
  });

  test("falls back to inserting before svg close", () => {
    const result = composeSvg("<svg></svg>", [{ slot: "corner.topRight", svg: '<g id="badge"/>' }]);

    expect(result).toBe('<svg><g id="badge"/>\n</svg>');
  });

  test("orders overlays by slot", () => {
    const result = composeSvg(`<svg>${overlayMarker}</svg>`, [
      { slot: "footer.right", svg: '<g id="footer"/>' },
      { slot: "corner.topRight", svg: '<g id="top"/>' },
    ]);

    expect(result.indexOf("top")).toBeLessThan(result.indexOf("footer"));
  });
});
