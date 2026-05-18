import type { RenderModule } from "./types";

export class ModuleRegistry {
  private readonly modules = new Map<string, RenderModule>();

  register(module: RenderModule): void {
    if (this.modules.has(module.id)) {
      throw new Error(`Render module "${module.id}" is already registered.`);
    }
    this.modules.set(module.id, module);
  }

  get(id: string): RenderModule {
    const module = this.modules.get(id);
    if (!module) {
      const available = this.list().join(", ");
      throw new Error(`Unknown render module "${id}". Available modules: ${available || "(none)"}.`);
    }
    return module;
  }

  has(id: string): boolean {
    return this.modules.has(id);
  }

  list(): string[] {
    return [...this.modules.keys()].sort();
  }
}

export function createModuleRegistry(modules: RenderModule[] = []): ModuleRegistry {
  const registry = new ModuleRegistry();
  for (const module of modules) {
    registry.register(module);
  }
  return registry;
}
