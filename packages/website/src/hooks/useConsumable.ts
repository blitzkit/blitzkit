import { Tankopedia } from "../stores/tankopedia";
import type { DuelSide } from "../types/duelSide";

export function useConsumable(side: DuelSide, id: number) {
  return Tankopedia.use((state) =>
    state.members[side].consumables.includes(id),
  );
}
