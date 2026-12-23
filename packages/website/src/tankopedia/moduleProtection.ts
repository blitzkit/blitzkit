import type { CharacteristicContext } from "../types/characteristics";
import { DuelSide } from "../types/duelSide";
import type { ModuleExtra } from "../types/moduleExtra";

// How much less likely a hit is to damage the module, as a percentage
export function moduleProtection(
  { script }: CharacteristicContext,
  extra: ModuleExtra,
) {
  let c = 1;

  // Improved modules share this script but leave the chances empty
  script(DuelSide.Protagonist, "ImprovedBattleCompartment", (effect) => {
    c *= effect.chancesToHit?.modules?.[extra] ?? 1;
  });

  return 100 * (1 - c);
}
