import { useMemo } from "react";
import { DUEL_OPPONENTS } from "../config/duelOpponents";
import { Tankopedia } from "../stores/tankopedia";
import { DuelSide } from "../types/duelSide";
import type { LoadoutDuel } from "../types/loadoutDuel";

export function useLoadoutDuel(side: DuelSide) {
  const protagonist = Tankopedia.use((state) => state.members[side]);
  const antagonist = Tankopedia.use(
    (state) => state.members[DUEL_OPPONENTS[side]],
  );
  const environment = Tankopedia.use((state) => state.environment);

  return useMemo(
    () =>
      ({
        members: {
          [DuelSide.Protagonist]: protagonist,
          [DuelSide.Antagonist]: antagonist,
        },
        environment,
      }) satisfies LoadoutDuel,
    [protagonist, antagonist, environment],
  );
}
