import type { ModuleHealth } from "@blitzkit/protos";
import type {
  CharacteristicContext,
  CharacteristicName,
} from "../types/characteristics";
import { DuelSide } from "../types/duelSide";
import type { ModuleExtra } from "../types/moduleExtra";

// The health the crew repairs a module back up to
export function moduleRepairedHealth(
  { environment, equalizer, script, characteristic }: CharacteristicContext,
  extra: ModuleExtra,
  { health_after_regeneration }: ModuleHealth,
  fullHealth: CharacteristicName,
) {
  let repaired = health_after_regeneration;

  if (environment.equalize) repaired *= equalizer.module_health;

  script(DuelSide.Protagonist, "ModulesMaxRegenerator", (effect) => {
    if (!effect.modules!.split(" ").includes(extra)) return;

    repaired = characteristic(fullHealth) as number;
  });

  return repaired;
}
