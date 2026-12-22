import type { ModuleHealth } from "@blitzkit/protos";
import {
  EXPLOSIVE_MODULES,
  MODULE_HEALTH_AUGMENTS,
} from "../config/moduleHealth";
import type { CharacteristicContext } from "../types/characteristics";
import type { ModuleExtra } from "../types/moduleExtra";

export function moduleHealth(
  { environment, equalizer, script, augment }: CharacteristicContext,
  extra: ModuleExtra,
  { max }: ModuleHealth,
) {
  let factor = 1;

  if (environment.equalize) factor *= equalizer.module_health;

  script("protagonist", "ImprovedBattleCompartment", (effect) => {
    factor *= effect.modulesHealthFactors?.modules?.[extra] ?? 1;
  });

  script("protagonist", "SafetySet", (effect) => {
    if (!EXPLOSIVE_MODULES.has(extra)) return;

    factor *= 1 + effect.bonusValues!.explosivesHealthIncrease / 100;
  });

  augment(MODULE_HEALTH_AUGMENTS.get(extra)!, (value) => {
    factor *= value;
  });

  return max * factor;
}
