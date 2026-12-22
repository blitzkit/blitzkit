import { isEqual } from "lodash-es";
import {
  EFFECT_MAX_DECIMALS,
  EFFECT_VALUELESS,
} from "../../config/loadoutEffects";
import { useCharacteristicRenderer } from "../../hooks/useCharacteristicRenderer";
import type {
  CharacteristicRenderConfig,
  CharacteristicReturnType,
} from "../../types/characteristics";
import { LoadoutEffect } from "../LoadoutEffect";

interface LoadoutCharacteristicEffectProps {
  config: CharacteristicRenderConfig;
  before: CharacteristicReturnType;
  after: CharacteristicReturnType;
}

function decimalsFor(
  before: number,
  after: number,
  { decimals = 0 }: CharacteristicRenderConfig,
) {
  while (
    decimals < EFFECT_MAX_DECIMALS &&
    before.toFixed(decimals) === after.toFixed(decimals)
  ) {
    decimals++;
  }

  return decimals;
}

export function LoadoutCharacteristicEffect({
  config,
  before,
  after,
}: LoadoutCharacteristicEffectProps) {
  const renderCharacteristic = useCharacteristicRenderer(false);

  if (isEqual(before, after)) return null;

  if (typeof before !== "number" || typeof after !== "number") {
    return (
      <LoadoutEffect
        name={config.name}
        value={renderCharacteristic(after, config)}
      />
    );
  }

  // Too small to be anything but floating point error
  if (
    before.toFixed(EFFECT_MAX_DECIMALS) === after.toFixed(EFFECT_MAX_DECIMALS)
  ) {
    return null;
  }

  const decimals = decimalsFor(before, after, config);

  return (
    <LoadoutEffect
      name={config.name}
      units={config.units}
      ranking={config.ranking}
      delta={after - before}
      decimals={decimals}
      value={
        EFFECT_VALUELESS.has(config.name)
          ? undefined
          : renderCharacteristic(after, { ...config, decimals })
      }
    />
  );
}
