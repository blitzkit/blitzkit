import type { AugmentNode } from "@blitzkit/protos";
import { useDuelModules } from "../../hooks/useDuelModules";
import { useLoadoutDuel } from "../../hooks/useLoadoutDuel";
import { compareAugment } from "../../tankopedia/augments";
import { DuelSide } from "../../types/duelSide";
import { LoadoutEffects } from "../LoadoutEffects";

interface LoadoutAugmentsEffectsProps {
  node: AugmentNode;
  headless: boolean;
}

export function LoadoutAugmentsEffects({
  node,
  headless,
}: LoadoutAugmentsEffectsProps) {
  const { tank } = useDuelModules(DuelSide.Protagonist);
  const duel = useLoadoutDuel(DuelSide.Protagonist);

  return (
    <LoadoutEffects
      headless={headless}
      duel={duel}
      change={compareAugment(
        duel.members[DuelSide.Protagonist],
        tank.augment_progression!,
        node.id,
      )}
    />
  );
}
