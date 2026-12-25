import { Tankopedia } from "../stores/tankopedia";
import type { CharacteristicName } from "../types/characteristics";
import type { DuelSide } from "../types/duelSide";
import { selectCharacteristics } from "./useCharacteristics";

// One characteristic of a side, rendering again only when it changes
export function useCharacteristic(side: DuelSide, name: CharacteristicName) {
  return Tankopedia.use((state) =>
    selectCharacteristics(state, side).get(name),
  );
}
