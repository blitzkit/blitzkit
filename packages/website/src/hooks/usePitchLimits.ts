import { useMemo } from "react";
import { Tankopedia } from "../stores/tankopedia";
import { resolvePitchLimits } from "../tankopedia/resolvePitchLimits";
import type { DuelSide } from "../types/duelSide";

// Pitch limits of a side's gun with its installed augments
export function usePitchLimits(side: DuelSide) {
  const state = Tankopedia.use((state) => state.members[side]);

  // A stable object, so effects only rerun when the limits may have changed
  return useMemo(
    () => resolvePitchLimits(state),
    [state.tank, state.model, state.turret, state.gun, state.augments],
  );
}

export function getPitchLimits(side: DuelSide) {
  return resolvePitchLimits(Tankopedia.state.members[side]);
}
