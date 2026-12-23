import type { AugmentNode } from "@blitzkit/protos";
import { useDuelModules } from "../../hooks/useDuelModules";
import { useLoadoutDuel } from "../../hooks/useLoadoutDuel";
import { compareAugment } from "../../tankopedia/augments";
import { LoadoutEffects } from "../LoadoutEffects";

interface LoadoutAugmentsEffectsProps {
  node: AugmentNode;
  separated: boolean;
}

export function LoadoutAugmentsEffects({
  node,
  separated,
}: LoadoutAugmentsEffectsProps) {
  const { tank } = useDuelModules("protagonist");
  const duel = useLoadoutDuel("protagonist");

  return (
    <LoadoutEffects
      separated={separated}
      duel={duel}
      change={compareAugment(
        duel.protagonist,
        tank.augment_progression!,
        node.id,
      )}
    />
  );
}
