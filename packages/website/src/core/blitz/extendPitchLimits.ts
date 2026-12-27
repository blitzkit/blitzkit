import type { PitchLimits, PitchLimitsExtrema } from "@blitzkit/protos";

function extendSector(
  sector: PitchLimitsExtrema | undefined,
  elevationBonus: number,
) {
  if (sector === undefined) return undefined;

  return {
    ...sector,

    min: sector.min - elevationBonus,
  } satisfies PitchLimitsExtrema;
}

// Like VehicleUtils::ExtendPitchLimits and ExtendPitchLimitsWithSector, a bonus
// widens both basic limits, but only the elevation of a front or back sector
export function extendPitchLimits(
  limits: PitchLimits,
  depressionBonus: number,
  elevationBonus: number,
) {
  return {
    ...limits,

    min: limits.min - elevationBonus,
    max: limits.max + depressionBonus,
    front: extendSector(limits.front, elevationBonus),
    back: extendSector(limits.back, elevationBonus),
  } satisfies PitchLimits;
}
