import { Tankopedia } from "../stores/tankopedia";
import { DuelSide } from "../types/duelSide";
import { resolveAugmentedShell } from "./resolveAugmentedShell";

// Starts out as a copy of the antagonist's selected shell
export function startCustomShell() {
  Tankopedia.mutate((draft) => {
    draft.customShell = resolveAugmentedShell(
      draft.members[DuelSide.Antagonist],
    );
  });
}
