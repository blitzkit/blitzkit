import { useState } from "react";
import { CHARACTERISTICS_GROUPS } from "../../config/characteristicsGroups";
import { computeCharacteristics } from "../../hooks/useCharacteristics";
import { useStrings } from "../../hooks/useStrings";
import { isCharacteristicChanged } from "../../tankopedia/characteristicChange";
import { characteristicRows } from "../../tankopedia/characteristicRows";
import type { LoadoutChange, LoadoutDuel } from "../../types/loadoutDuel";
import { LoadoutCharacteristicEffect } from "../LoadoutCharacteristicEffect";
import { Text } from "../Text";
import styles from "./index.module.css";

interface LoadoutEffectsProps {
  // Only read as the tooltip opens, so closed ones cost nothing
  getDuel: () => LoadoutDuel;
  compare: (duel: LoadoutDuel) => LoadoutChange;

  // Whether nothing is above the effects in the tooltip
  headless?: boolean;
}

// Clicking an item changes the loadout it is compared against, so an open
// tooltip keeps the comparison it opened with. A module would otherwise end up
// compared against itself
export function LoadoutEffects({
  headless = false,
  getDuel,
  compare,
}: LoadoutEffectsProps) {
  const strings = useStrings();
  const [{ beforeCharacteristics, afterCharacteristics }] = useState(() => {
    const duel = getDuel();
    const { before, after } = compare(duel);

    const beforeCharacteristics = computeCharacteristics(
      { ...duel.members, ...before.members },
      before.environment ?? duel.environment,
    );
    const afterCharacteristics = computeCharacteristics(
      { ...duel.members, ...after.members },
      after.environment ?? duel.environment,
    );

    return { beforeCharacteristics, afterCharacteristics };
  });

  // Not every gun has the same characteristics
  const rows = CHARACTERISTICS_GROUPS.flatMap((group) =>
    characteristicRows(
      group,
      ({ name }) =>
        beforeCharacteristics.has(name) &&
        afterCharacteristics.has(name) &&
        isCharacteristicChanged(
          beforeCharacteristics.get(name)!,
          afterCharacteristics.get(name)!,
        ),
    ),
  );

  if (rows.length === 0) return null;

  return (
    <div className={styles.effects} data-headless={headless}>
      {rows.map((row) =>
        "label" in row ? (
          <Text key={`label-${row.label}`} lowContrast className={styles.label}>
            {
              (strings.tanks.characteristics.items as Record<string, string>)[
                row.label
              ]
            }
          </Text>
        ) : (
          <LoadoutCharacteristicEffect
            key={row.name}
            config={row}
            before={beforeCharacteristics.get(row.name)!}
            after={afterCharacteristics.get(row.name)!}
          />
        ),
      )}
    </div>
  );
}
