import { describe, expect, test } from "bun:test";
import { createModuleRegistry } from "./module-registry";
import type { RenderModule } from "./types";

function fakeModule(id: string): RenderModule {
  return {
    id,
    kind: "page",
    defaultSlot: "page.full",
    async load() {
      return {};
    },
    render() {
      return "<svg></svg>";
    },
  };
}

describe("ModuleRegistry", () => {
  test("registers and retrieves modules", () => {
    const registry = createModuleRegistry([fakeModule("weather.morning")]);

    expect(registry.has("weather.morning")).toBe(true);
    expect(registry.get("weather.morning").id).toBe("weather.morning");
  });

  test("rejects duplicate ids", () => {
    expect(() => createModuleRegistry([fakeModule("x"), fakeModule("x")])).toThrow(
      'Render module "x" is already registered.',
    );
  });

  test("lists ids sorted", () => {
    const registry = createModuleRegistry([fakeModule("b"), fakeModule("a")]);

    expect(registry.list()).toEqual(["a", "b"]);
  });

  test("unknown module error includes available ids", () => {
    const registry = createModuleRegistry([fakeModule("weather.evening")]);

    expect(() => registry.get("missing")).toThrow("Available modules: weather.evening");
  });
});
