import { useMemo } from "react";
import { Tankopedia } from "../stores/tankopedia";
import type { LoadoutDuel } from "../types/loadoutDuel";
import type { DuelSide } from "./useEquipment";

export function useLoadoutDuel(side: DuelSide) {
  const protagonist = Tankopedia.use((state) => state[side]);
  const antagonist = Tankopedia.use(
    (state) => state[side === "antagonist" ? "protagonist" : "antagonist"],
  );
  const environment = Tankopedia.use((state) => state.environment);

  return useMemo(
    () => ({ protagonist, antagonist, environment }) satisfies LoadoutDuel,
    [protagonist, antagonist, environment],
  );
}
