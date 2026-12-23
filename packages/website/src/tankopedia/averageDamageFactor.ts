import type { BlitzEffectScript } from "@blitzkit/core/src/types/blitzEffectScript";

// The factors of tungsten rounds shift the ends of the damage spread rather
// than scale it, so the average moves by half of both
export function averageDamageFactor({
  minDamageFactor,
  maxDamageFactor,
}: BlitzEffectScript) {
  return 1 + (minDamageFactor + maxDamageFactor) / 2;
}
