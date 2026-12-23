import { AugmentAttributeName } from "@blitzkit/protos";
import { ModuleExtra } from "../types/moduleExtra";

// All of these are factors, even the engine's, which isn't named like one
export const MODULE_HEALTH_AUGMENTS = new Map([
  [
    ModuleExtra.Engine,
    AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_MODULES_ENGINE_MAX_HEALTH,
  ],
  [
    ModuleExtra.AmmoBay,
    AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_MODULES_AMMOBAY_MAX_HEALTH_FACTOR,
  ],
  [
    ModuleExtra.FuelTank,
    AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_MODULES_FUEL_TANK_HEALTH_FACTOR,
  ],
  [
    ModuleExtra.LeftTrack,
    AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_MODULES_TRACK_MAX_HEALTH_FACTOR,
  ],
  [
    ModuleExtra.RightTrack,
    AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_MODULES_TRACK_MAX_HEALTH_FACTOR,
  ],
  [
    ModuleExtra.Gun,
    AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_MODULES_GUN_MAX_HEALTH_FACTOR,
  ],
  [
    ModuleExtra.TurretRotator,
    AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_MODULES_TURRET_ROTATOR_MAX_HEALTH_FACTOR,
  ],
  [
    ModuleExtra.SurveyingDevice,
    AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_MODULES_SURVEYING_DEVICE_MAX_HEALTH_FACTOR,
  ],
]);

// What the protective kit's `explosivesHealthIncrease` applies to
export const EXPLOSIVE_MODULES = new Set([
  ModuleExtra.AmmoBay,
  ModuleExtra.FuelTank,
]);
