import { Tankopedia } from "../stores/tankopedia";
import type { DuelSide } from "../types/duelSide";

export function useDuelModel(side: DuelSide) {
  return Tankopedia.use((state) => state.members[side].model);
}
