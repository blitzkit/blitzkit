import { literals } from "@blitzkit/i18n/src/literals";
import { TriangleDownIcon, TriangleUpIcon } from "@radix-ui/react-icons";
import type { ReactNode } from "react";
import { useStrings } from "../../hooks/useStrings";
import {
  CharacteristicRanking,
  type CharacteristicRenderConfig,
} from "../../types/characteristics";
import styles from "./index.module.css";

enum EffectOutcome {
  Neutral = "neutral",
  Better = "better",
  Worse = "worse",
}

interface LoadoutEffectProps {
  name: string;
  units?: CharacteristicRenderConfig["units"];
  ranking?: CharacteristicRanking;
  delta?: number;
  decimals?: number;
  value?: ReactNode;
}

export function LoadoutEffect({
  name,
  units,
  ranking = CharacteristicRanking.HigherIsBetter,
  delta,
  decimals,
  value,
}: LoadoutEffectProps) {
  const strings = useStrings();
  const labels = strings.tanks.loadout.effects as Record<string, string>;
  const isRising = delta !== undefined && delta > 0;
  const DeltaIcon = isRising ? TriangleUpIcon : TriangleDownIcon;
  let label = labels[name];
  let outcome = EffectOutcome.Neutral;

  // A plus sign isn't a unit
  if (units !== undefined && units !== "plus") {
    label = literals(strings.tanks.loadout.effect_label, {
      label,
      units: literals(strings.units[units], { value: "" }),
    });
  }

  if (ranking !== CharacteristicRanking.None) {
    const isBetter =
      isRising === (ranking === CharacteristicRanking.HigherIsBetter);

    outcome = isBetter ? EffectOutcome.Better : EffectOutcome.Worse;
  }

  return (
    <div className={styles.effect}>
      <span className={styles.label}>{label}</span>

      <span className={styles.change}>
        {delta !== undefined && (
          <span className={styles.delta} data-outcome={outcome}>
            {Math.abs(delta).toFixed(decimals)}
            <DeltaIcon />
          </span>
        )}
        {value}
      </span>
    </div>
  );
}
