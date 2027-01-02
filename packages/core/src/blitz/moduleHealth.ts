import type { ModuleHealth } from "@blitzkit/protos";
import type { DeviceHealth } from "../types/deviceHealth";

export function createModuleHealth(device: DeviceHealth) {
  return {
    health: device.maxHealth,
    health_after_regeneration: device.maxRegenHealth,
    regeneration_speed: device.healthRegenPerSec,
    functional_health: device.hysteresisHealth,
  } satisfies ModuleHealth;
}
