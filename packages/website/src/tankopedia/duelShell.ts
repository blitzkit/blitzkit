import { getDuelModules } from "../hooks/useDuelModules";
import { Tankopedia } from "../stores/tankopedia";
import { DuelSide } from "../types/duelSide";

// The shell the antagonist fires, before its loadout. Damage and penetration
// come from the antagonist's characteristics instead
export function duelShell() {
  const { customShell } = Tankopedia.state;

  return customShell === undefined
    ? getDuelModules(DuelSide.Antagonist).shell
    : customShell;
}
