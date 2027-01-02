import { ModuleType } from "@blitzkit/protos";
import type { BlitzModuleType } from "../types/blitzModuleType";

export const BLITZ_MODULE_TYPE_TO_BLITZKIT: Record<
  keyof BlitzModuleType,
  ModuleType
> = {
  chassis: ModuleType.MODULE_TYPE_TRACKS,
  engine: ModuleType.MODULE_TYPE_ENGINE,
  gun: ModuleType.MODULE_TYPE_GUN,
  turret: ModuleType.MODULE_TYPE_TURRET,
  vehicle: ModuleType.MODULE_TYPE_VEHICLE,
};

// By the kinds in a tank's own module layout, like `#vehicleGun:_85mm_S-53`
export const LAYOUT_MODULE_KINDS = new Map([
  ["vehicle", ModuleType.MODULE_TYPE_VEHICLE],
  ["vehicleChassis", ModuleType.MODULE_TYPE_TRACKS],
  ["vehicleEngine", ModuleType.MODULE_TYPE_ENGINE],
  ["vehicleGun", ModuleType.MODULE_TYPE_GUN],
  ["vehicleTurret", ModuleType.MODULE_TYPE_TURRET],
]);
