export type DisplaySource = "mock" | "live" | "auto";

export type LayoutSlot =
  | "page.full"
  | "corner.topLeft"
  | "corner.topRight"
  | "corner.bottomLeft"
  | "corner.bottomRight"
  | "footer.left"
  | "footer.right";

export type ModuleKind = "page" | "overlay" | "badge";

export interface RenderContext {
  now: Date;
  source: DisplaySource;
  outDir: string;
  timezone: string;
  display: {
    width: number;
    height: number;
  };
}

export interface ModuleRenderResult {
  slot: LayoutSlot;
  svg: string;
  diagnostics?: Record<string, unknown>;
  warnings?: string[];
}

export interface PageRenderResult extends ModuleRenderResult {
  slot: "page.full";
}

export interface RenderModule<TOptions = Record<string, unknown>, TData = unknown> {
  id: string;
  kind: ModuleKind;
  defaultSlot: LayoutSlot;
  load(ctx: RenderContext, options: TOptions): Promise<TData>;
  render(ctx: RenderContext, data: TData, options: TOptions): string | ModuleRenderResult;
}

export interface DisplayModuleConfig {
  enabled: boolean;
  slot?: LayoutSlot;
  options?: Record<string, unknown>;
}

export interface DisplayScheduleItem {
  id: string;
  module: string;
  time: string;
  days: string[];
  enabled: boolean;
}

export interface DisplayConfig {
  timezone: string;
  startup: {
    mode: "auto";
    fallbackModule: string;
  };
  modules: Record<string, DisplayModuleConfig>;
  overlays: string[];
  schedule: DisplayScheduleItem[];
}

export interface ResolvedDisplayTarget {
  moduleId: string;
  scheduleId?: string;
  reason: "explicit" | "schedule" | "fallback";
}
