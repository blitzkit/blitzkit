import type { PitchLimits, PitchLimitsExtrema } from "@blitzkit/protos";
import { sum } from "lodash-es";
import { api } from "../api/dynamic";
import { augmentAttributes, augmentValues } from "./augments";
import { resolveTankModels } from "./resolveTankModels";
import type { TankState } from "./tankState";

const tanks = await api.tanks();

function extendSector(sector: PitchLimitsExtrema | undefined, up: number) {
  if (sector === undefined) return undefined;

  return {
    ...sector,

    min: sector.min - up,
  } satisfies PitchLimitsExtrema;
}

// The gun's pitch limits with the installed augments. Like
// VehicleUtils::ExtendPitchLimits and ExtendPitchLimitsWithSector, an increase
// widens both basic limits, but only the elevation of a front or back sector
export function resolvePitchLimits(state: TankState) {
  const { gun } = resolveTankModels(state);
  const limits = gun.pitch!;

  const attributes = augmentAttributes(tanks.tanks[state.tank], state);
  const down = sum(augmentValues(attributes, "PITCH_LIMIT_DOWN"));
  const up = sum(augmentValues(attributes, "PITCH_LIMIT_UP"));

  return {
    ...limits,

    min: limits.min - up,
    max: limits.max + down,
    front: extendSector(limits.front, up),
    back: extendSector(limits.back, up),
  } satisfies PitchLimits;
}
