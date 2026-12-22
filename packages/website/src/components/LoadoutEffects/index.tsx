import { useState } from "react";
import {
  EFFECT_CHARACTERISTICS,
  EFFECT_RENDER_CONFIGS,
} from "../../config/loadoutEffects";
import { computeCharacteristics } from "../../hooks/useCharacteristics";
import type { LoadoutChange, LoadoutDuel } from "../../types/loadoutDuel";
import { LoadoutCharacteristicEffect } from "../LoadoutCharacteristicEffect";
import styles from "./index.module.css";

interface LoadoutEffectsProps {
  duel: LoadoutDuel;
  change: LoadoutChange;
}

// Clicking an item changes the loadout it is compared against, so an open
// tooltip keeps the comparison it opened with. A module would otherwise end up
// compared against itself
export function LoadoutEffects(props: LoadoutEffectsProps) {
  const [
    {
      duel: { antagonist, environment },
      change: { before, after },
    },
  ] = useState(props);

  const beforeCharacteristics = computeCharacteristics(
    { protagonist: before, antagonist },
    environment,
  );
  const afterCharacteristics = computeCharacteristics(
    { protagonist: after, antagonist },
    environment,
  );

  return (
    <div className={styles.effects} data-tooltip-fixed-width>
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
    </div>
  );
}
