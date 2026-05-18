import { createModuleRegistry } from "../app/module-registry";
import { wifiBadgeModule } from "./system/wifi-badge";
import { weatherModules } from "./weather";

export function createBuiltInModuleRegistry() {
  return createModuleRegistry([...weatherModules, wifiBadgeModule]);
}
