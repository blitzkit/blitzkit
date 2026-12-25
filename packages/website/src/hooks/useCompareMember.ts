import { useCallback } from "react";
import { CompareEphemeral } from "../stores/compareEphemeral";
import { resolveTankModules } from "../tankopedia/resolveTankModules";
import { DuelSide } from "../types/duelSide";
import type { LoadoutDuel } from "../types/loadoutDuel";

export function useCompareMember(index: number) {
  const state = CompareEphemeral.use((state) => state.members[index].state);
  const environment = CompareEphemeral.use((state) => state.environment);
  const modules = resolveTankModules(state);

  const getDuel = useCallback(
    () =>
      ({
        members: {
          [DuelSide.Protagonist]: state,
          [DuelSide.Antagonist]: state,
        },
        environment,
      }) satisfies LoadoutDuel,
    [state, environment],
  );

  return { state, modules, getDuel };
}
