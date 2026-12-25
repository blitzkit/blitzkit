import { Tankopedia } from "../stores/tankopedia";
import { resolveTankModules } from "../tankopedia/resolveTankModules";
import type { DuelSide } from "../types/duelSide";

// Every module of a side
export function useDuelModules(side: DuelSide) {
  const state = Tankopedia.use((state) => state.members[side]);

  return resolveTankModules(state);
}

export function getDuelModules(side: DuelSide) {
  return resolveTankModules(Tankopedia.state.members[side]);
}
