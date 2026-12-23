import { ModuleExtra } from "../types/moduleExtra";

// All of these are factors, even the engine's, which isn't named like one
export const MODULE_HEALTH_AUGMENTS = new Map([
  [ModuleExtra.Engine, "MODULES_ENGINE_MAX_HEALTH"],
  [ModuleExtra.AmmoBay, "MODULES_AMMOBAY_MAX_HEALTH_FACTOR"],
  [ModuleExtra.FuelTank, "MODULES_FUEL_TANK_HEALTH_FACTOR"],
  [ModuleExtra.LeftTrack, "MODULES_TRACK_MAX_HEALTH_FACTOR"],
  [ModuleExtra.RightTrack, "MODULES_TRACK_MAX_HEALTH_FACTOR"],
  [ModuleExtra.Gun, "MODULES_GUN_MAX_HEALTH_FACTOR"],
  [ModuleExtra.TurretRotator, "MODULES_TURRET_ROTATOR_MAX_HEALTH_FACTOR"],
  [ModuleExtra.SurveyingDevice, "MODULES_SURVEYING_DEVICE_MAX_HEALTH_FACTOR"],
]);

// What the protective kit's `explosivesHealthIncrease` applies to
export const EXPLOSIVE_MODULES = new Set([
  ModuleExtra.AmmoBay,
  ModuleExtra.FuelTank,
]);
