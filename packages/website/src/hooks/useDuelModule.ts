import { Tankopedia } from "../stores/tankopedia";
import {
  resolveTankModules,
  type TankModules,
} from "../tankopedia/resolveTankModules";
import type { DuelSide } from "../types/duelSide";

// One module of a side. Unlike useDuelModules, which renders again on any change
// to the loadout, this only does when that module changes
export function useDuelModule<Kind extends keyof TankModules>(
  side: DuelSide,
  kind: Kind,
) {
  return Tankopedia.use(
    (state) => resolveTankModules(state.members[side])[kind],
  );
}
