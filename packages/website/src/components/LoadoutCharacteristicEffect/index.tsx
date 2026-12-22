import { isEqual } from "lodash-es";
import type { ReactNode } from "react";
import {
  EFFECT_MAX_DECIMALS,
  EFFECT_VALUELESS,
} from "../../config/loadoutEffects";
import { useCharacteristicRenderer } from "../../hooks/useCharacteristicRenderer";
import { useStrings } from "../../hooks/useStrings";
import type {
  CharacteristicRenderConfig,
  CharacteristicReturnType,
} from "../../types/characteristics";
import { CharacteristicDelta } from "../CharacteristicDelta";
import { Text } from "../Text";
import styles from "./index.module.css";

interface LoadoutCharacteristicEffectProps {
  config: CharacteristicRenderConfig;
  before: CharacteristicReturnType;
  after: CharacteristicReturnType;
}

function isInvisible(delta: number, decimals: number) {
  return Math.abs(delta) < 10 ** -decimals / 2;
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
  let prefix = "";
  let suffix = "";

  if (isEqual(before, after)) return null;

  if (typeof before === "number" && typeof after === "number") {
    const difference = after - before;

    // Too small to be anything but floating point error
    if (isInvisible(difference, EFFECT_MAX_DECIMALS)) return null;

    while (
      decimals < EFFECT_MAX_DECIMALS &&
      isInvisible(difference, decimals)
    ) {
      decimals++;
    }

    delta = (
      <CharacteristicDelta
        config={{ ...config, decimals }}
        delta={difference}
      />
    );
  }

  // Some units go before the value, like a plus sign
  if (config.units !== undefined) {
    [prefix, suffix] = strings.units[config.units].split("{value}");
  }

  return (
    <>
      <Text lowContrast className={styles.name}>
        {(strings.tanks.loadout.effects as Record<string, string>)[config.name]}
      </Text>

      {delta}

      <Text align="right">
        {!EFFECT_VALUELESS.has(config.name) && (
          <>
            {prefix !== "" && (
              <Text lowContrast size="minor">
                {prefix}
              </Text>
            )}
            {renderCharacteristic(after, { ...config, decimals })}
          </>
        )}
      </Text>

      <Text lowContrast size="minor">
        {suffix}
      </Text>
    </>
  );
}
