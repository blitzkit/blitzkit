import { useMemo } from "react";
import { armorStateName } from "../tankopedia/armorStates";
import { useArmorStates } from "./useArmorStates";
import { useDuelModules } from "./useDuelModules";

// the collision model's names for the protagonist's armor states that are off
export function useHiddenArmorStates() {
  const { tank } = useDuelModules("protagonist");
  const enabled = useArmorStates("protagonist");

  return useMemo(
    () =>
      tank.armor_states
        .filter((state) => !enabled.has(state.id))
        .map((state) => armorStateName(state.id)),
    [tank, enabled],
  );
}
