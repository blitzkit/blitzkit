import type { ReactNode } from "react";
import { EFFECT_MAX_DECIMALS } from "../../config/loadoutEffects";
import { useCharacteristicRenderer } from "../../hooks/useCharacteristicRenderer";
import { useStrings } from "../../hooks/useStrings";
import { isInvisible } from "../../tankopedia/characteristicChange";
import {
  CharacteristicRanking,
  type CharacteristicRenderConfig,
  type CharacteristicReturnType,
} from "../../types/characteristics";
import { CharacteristicDelta } from "../CharacteristicDelta";
import { Text } from "../Text";
import styles from "./index.module.css";

interface LoadoutCharacteristicEffectProps {
  config: CharacteristicRenderConfig;
  before: CharacteristicReturnType;
  after: CharacteristicReturnType;
}

// One row of the grid in LoadoutEffects, so every cell renders even when empty
export function LoadoutCharacteristicEffect({
  config,
  before,
  after,
}: LoadoutCharacteristicEffectProps) {
  const strings = useStrings();
  const renderCharacteristic = useCharacteristicRenderer(false);

  let { decimals = 0 } = config;
  let delta: ReactNode = <span />;
  let prefix = null;
  let suffix = null;

  if (typeof before === "number" && typeof after === "number") {
    const difference = after - before;

    while (
      decimals < EFFECT_MAX_DECIMALS &&
      isInvisible(difference, decimals)
    ) {
      decimals++;
    }

    if (config.ranking !== CharacteristicRanking.None) {
      delta = (
        <CharacteristicDelta
          config={{ ...config, decimals }}
          delta={difference}
        />
      );
    }
  }

  // Some units go before the value, like a plus sign
  if (config.units !== undefined) {
    [prefix, suffix] = strings.units[config.units].split("{value}");
  }

  return (
    <>
      <Text lowContrast className={styles.name} data-indent={config.indent}>
        {strings.tanks.characteristics.items[config.name]}
      </Text>

      {delta}

      <Text align="right">
        {prefix !== null && prefix !== "" && (
          <Text lowContrast size="minor">
            {prefix}
          </Text>
        )}
        {renderCharacteristic(after, { ...config, decimals })}
      </Text>

      <Text lowContrast size="minor">
        {suffix}
      </Text>
    </>
  );
}
