export const DISPLAY_WIDTH = 800;
export const DISPLAY_HEIGHT = 480;
export const FRAMEBUFFER_BYTES = (DISPLAY_WIDTH / 2) * DISPLAY_HEIGHT;

export type InkColorName =
  | "black"
  | "white"
  | "yellow"
  | "red"
  | "blue"
  | "green";

export const InkColors = {
  black: 0x0,
  white: 0x1,
  yellow: 0x2,
  red: 0x3,
  blue: 0x5,
  green: 0x6,
} as const satisfies Record<InkColorName, number>;

export const PreviewRgb: Record<InkColorName, [number, number, number]> = {
  black: [17, 22, 26],
  white: [247, 243, 232],
  yellow: [238, 188, 41],
  red: [198, 65, 59],
  blue: [47, 109, 194],
  green: [68, 140, 88],
};

export const ColorCodeToName = new Map<number, InkColorName>(
  Object.entries(InkColors).map(([name, code]) => [code, name as InkColorName]),
);
