import { useMemo } from "react";
import { Tankopedia } from "../stores/tankopedia";
import { enabledArmorStates } from "../tankopedia/armorStates";
import { useDuelModules } from "./useDuelModules";
import type { DuelSide } from "./useEquipment";

export function useArmorStates(side: DuelSide) {
  const { tank } = useDuelModules(side);
  const consumables = Tankopedia.use((state) => state[side].consumables);
  const health = Tankopedia.use((state) => state[side].health);

  return useMemo(
    () => enabledArmorStates(tank, consumables, health),
    [tank, consumables, health],
  );
}
