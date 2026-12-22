import {
  EFFECT_CHARACTERISTICS,
  EFFECT_RENDER_CONFIGS,
} from "../../config/loadoutEffects";
import { computeCharacteristics } from "../../hooks/useCharacteristics";
import type { LoadoutChange, LoadoutDuel } from "../../types/loadoutDuel";
import { LoadoutCharacteristicEffect } from "../LoadoutCharacteristicEffect";
import { LoadoutEffectsList } from "../LoadoutEffectsList";

interface LoadoutEffectsProps {
  duel: LoadoutDuel;
  change: LoadoutChange;
}

export function LoadoutEffects({
  duel: { antagonist, environment },
  change: { before, after },
}: LoadoutEffectsProps) {
  const beforeCharacteristics = computeCharacteristics(
    { protagonist: before, antagonist },
    environment,
  );
  const afterCharacteristics = computeCharacteristics(
    { protagonist: after, antagonist },
    environment,
  );

  return (
    <LoadoutEffectsList>
      {EFFECT_CHARACTERISTICS.map((name) => {
        // Not every gun has the same characteristics
        if (
          !beforeCharacteristics.has(name) ||
          !afterCharacteristics.has(name)
        ) {
          return null;
        }

        return (
          <LoadoutCharacteristicEffect
            key={name}
            config={EFFECT_RENDER_CONFIGS.get(name)!}
            before={beforeCharacteristics.get(name)!}
            after={afterCharacteristics.get(name)!}
          />
        );
      })}
    </LoadoutEffectsList>
  );
}
