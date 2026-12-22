import { useState } from "react";
import { CHARACTERISTICS_GROUPS } from "../../config/characteristicsGroups";
import { computeCharacteristics } from "../../hooks/useCharacteristics";
import { useStrings } from "../../hooks/useStrings";
import { isCharacteristicChanged } from "../../tankopedia/characteristicChange";
import { characteristicRows } from "../../tankopedia/characteristicRows";
import type { LoadoutChange, LoadoutDuel } from "../../types/loadoutDuel";
import { LoadoutCharacteristicEffect } from "../LoadoutCharacteristicEffect";
import { Separator } from "../Separator";
import { Text } from "../Text";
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
  const strings = useStrings();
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
    <>
      {separated && <Separator className={styles.separator} />}

      <div className={styles.effects} data-tooltip-fixed-width>
        {rows.map((row) =>
          "label" in row ? (
            <Text
              key={`label:${row.label}`}
              lowContrast
              className={styles.label}
            >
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
    </>
  );
}
