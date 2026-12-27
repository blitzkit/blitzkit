import { Tankopedia } from "../stores/tankopedia";
import {
  resolveTankModels,
  type TankModels,
} from "../tankopedia/resolveTankModels";
import type { DuelSide } from "../types/duelSide";

// One mounted model of a side, rendering again only when it changes
export function useDuelModelPart<Kind extends keyof TankModels>(
  side: DuelSide,
  kind: Kind,
) {
  return Tankopedia.use(
    (state) => resolveTankModels(state.members[side])[kind],
  );
}
