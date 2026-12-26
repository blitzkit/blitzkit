import type { BlitzEffectScript } from "@blitzkit/core/src/types/blitzEffectScript";
import type { Vector2Tuple } from "three";
import { DAMAGE_SPREAD } from "../config/damageSpread";

/**
 * Clients before 12.0 define the factors as the ends of the damage spread
 * themselves (1.05 and 1.25), newer ones as shifts of the default ends (0.3 and
 * 0). A shift never reaches 1 and the upper end is never below it.
 */
export function tungstenDamageSpread({
  minDamageFactor,
  maxDamageFactor,
}: BlitzEffectScript) {
  if (maxDamageFactor >= 1) {
    return [minDamageFactor, maxDamageFactor] satisfies Vector2Tuple;
  }

  return [
    DAMAGE_SPREAD[0] + minDamageFactor,
    DAMAGE_SPREAD[1] + maxDamageFactor,
  ] satisfies Vector2Tuple;
}
