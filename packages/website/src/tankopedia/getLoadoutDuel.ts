import { DUEL_OPPONENTS } from "../config/duelOpponents";
import { Tankopedia } from "../stores/tankopedia";
import { DuelSide } from "../types/duelSide";
import type { LoadoutDuel } from "../types/loadoutDuel";

export function getLoadoutDuel(side: DuelSide) {
  const { members, environment } = Tankopedia.state;

  return {
    members: {
      [DuelSide.Protagonist]: members[side],
      [DuelSide.Antagonist]: members[DUEL_OPPONENTS[side]],
    },
    environment,
  } satisfies LoadoutDuel;
}
