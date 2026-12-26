import { useCallback } from "react";
import { renderCharacteristic } from "../core/blitzkit/renderCharacteristic";
import type {
  CharacteristicRenderConfig,
  CharacteristicReturnType,
} from "../types/characteristics";
import { useLocale } from "./useLocale";
import { useStrings } from "./useStrings";

export function useCharacteristicRenderer(units = true) {
  const locale = useLocale();
  const strings = useStrings();

  const render = useCallback(
    (
      characteristic: CharacteristicReturnType,
      config: CharacteristicRenderConfig,
    ) => renderCharacteristic(characteristic, config, locale, strings, units),
    [locale, strings, units],
  );

  return render;
}
