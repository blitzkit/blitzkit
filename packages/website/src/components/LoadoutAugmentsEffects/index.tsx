import type { AugmentNode } from "@blitzkit/protos";
import { useDuelModule } from "../../hooks/useDuelModule";
import { compareAugment } from "../../tankopedia/augments";
import { getLoadoutDuel } from "../../tankopedia/getLoadoutDuel";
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
  const tank = useDuelModule(DuelSide.Protagonist, "tank");

  return (
    <LoadoutEffects
      headless={headless}
      getDuel={() => getLoadoutDuel(DuelSide.Protagonist)}
      compare={({ members }) =>
        compareAugment(
          members[DuelSide.Protagonist],
          tank.augment_progression!,
          node.id,
        )
      }
    />
  );
}
