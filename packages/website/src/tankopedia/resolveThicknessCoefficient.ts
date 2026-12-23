import { sum } from "lodash-es";
import { DEFAULT_EQUALIZER } from "../config/equalizer";
import { hasEquipment } from "../hooks/useEquipment";
import { augmentAttributes, augmentValues } from "./augments";
import { resolveTankModules } from "./resolveTankModules";
import type { TankState } from "./tankState";

// What the loadout multiplies the thickness of every plate by
export function resolveThicknessCoefficient(
  state: TankState,
  equalize: boolean,
) {
  const { tank } = resolveTankModules(state);
  const attributes = augmentAttributes(tank, state);
  const bonuses = augmentValues(
    attributes,
    "ARMOR_HOMOGENIZATION_FACTOR_BONUS",
  );

  const equalizer =
    (equalize ? tank.equalizer : undefined) ?? DEFAULT_EQUALIZER;
  let coefficient = equalizer.armor;

  if (hasEquipment(110, tank.equipment_preset, state.equipment)) {
    coefficient *= 1.04;
  }

  // Augments add up with each other, then multiply Enhanced Armor's bonus
  coefficient *= 1 + sum(bonuses);

  return coefficient;
}
