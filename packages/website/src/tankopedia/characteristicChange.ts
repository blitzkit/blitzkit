import { isEqual } from "lodash-es";
import { EFFECT_MAX_DECIMALS } from "../config/loadoutEffects";
import type { CharacteristicReturnType } from "../types/characteristics";

export function isInvisible(delta: number, decimals: number) {
  return Math.abs(delta) < 10 ** -decimals / 2;
}

export function isCharacteristicChanged(
  before: CharacteristicReturnType,
  after: CharacteristicReturnType,
) {
  if (typeof before === "number" && typeof after === "number") {
    // Too small to be anything but floating point error
    return !isInvisible(after - before, EFFECT_MAX_DECIMALS);
  }

  return !isEqual(before, after);
}
