import { useState } from "react";
import {
  EFFECT_CHARACTERISTICS,
  EFFECT_RENDER_CONFIGS,
} from "../../config/loadoutEffects";
import { computeCharacteristics } from "../../hooks/useCharacteristics";
import { isCharacteristicChanged } from "../../tankopedia/characteristicChange";
import type { LoadoutChange, LoadoutDuel } from "../../types/loadoutDuel";
import { LoadoutCharacteristicEffect } from "../LoadoutCharacteristicEffect";
import { Separator } from "../Separator";
import styles from "./index.module.css";

interface LoadoutEffectsProps {
  duel: LoadoutDuel;
  change: LoadoutChange;
  separated?: boolean;
}

// Clicking an item changes the loadout it is compared against, so an open
// tooltip keeps the comparison it opened with. A module would otherwise end up
// compared against itself
export function LoadoutEffects({
  separated = false,
  ...props
}: LoadoutEffectsProps) {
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

  // Not every gun has the same characteristics
  const changed = EFFECT_CHARACTERISTICS.filter(
    (name) =>
      beforeCharacteristics.has(name) &&
      afterCharacteristics.has(name) &&
      isCharacteristicChanged(
        beforeCharacteristics.get(name)!,
        afterCharacteristics.get(name)!,
      ),
  );

  if (changed.length === 0) return null;

  return (
    <>
      {separated && <Separator className={styles.separator} />}

      <div className={styles.effects} data-tooltip-fixed-width>
        {changed.map((name) => (
          <LoadoutCharacteristicEffect
            key={name}
            config={EFFECT_RENDER_CONFIGS.get(name)!}
            before={beforeCharacteristics.get(name)!}
            after={afterCharacteristics.get(name)!}
          />
        ))}
      </div>
    </>
  );
}
