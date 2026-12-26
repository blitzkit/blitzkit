import type { ModuleHealth } from "@blitzkit/protos";
import { api } from "../api/dynamic";
import type { CharacteristicContext } from "../types/characteristics";
import { DuelSide } from "../types/duelSide";

const skills = await api.skills();
const repairPerLevel = skills.skills.repair.effect_per_level! / 100;

// Health the crew repairs per second
export function moduleRepairSpeed(
  { environment, script }: CharacteristicContext,
  { regeneration_speed }: ModuleHealth,
) {
  const skill = 1 + (environment.skills.repair ?? 0) * repairPerLevel;
  let c = 1;

  script(DuelSide.Protagonist, "miscAttrs/repairSpeedFactor", (effect) => {
    c += effect.bonusValues!.percent / 100;
  });

  script(DuelSide.Protagonist, "SafetySet", (effect) => {
    c += effect.bonusValues!.repairSpeedIncrease / 100;
  });

  return regeneration_speed! * skill * c;
}
