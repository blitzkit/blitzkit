import type { ModuleHealth } from "@blitzkit/protos";
import {
  EXPLOSIVE_MODULES,
  MODULE_HEALTH_AUGMENTS,
} from "../config/moduleHealth";
import type { CharacteristicContext } from "../types/characteristics";
import { DuelSide } from "../types/duelSide";
import type { ModuleExtra } from "../types/moduleExtra";

export function moduleHealth(
  { environment, equalizer, script, augment }: CharacteristicContext,
  extra: ModuleExtra,
  { health }: ModuleHealth,
) {
  let c = 1;

  if (environment.equalize) c *= equalizer.module_health;

  script(DuelSide.Protagonist, "ImprovedBattleCompartment", (effect) => {
    c *= effect.modulesHealthFactors?.modules?.[extra] ?? 1;
  });

  script(DuelSide.Protagonist, "SafetySet", (effect) => {
    if (!EXPLOSIVE_MODULES.has(extra)) return;

    c *= 1 + effect.bonusValues!.explosivesHealthIncrease / 100;
  });

  augment(MODULE_HEALTH_AUGMENTS.get(extra)!, (value) => {
    c *= value;
  });

  return health * c;
}
