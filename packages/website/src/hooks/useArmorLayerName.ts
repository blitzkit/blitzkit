import { useCallback } from "react";
import { MODULE_KIND_NAMES } from "../config/modules";
import type { ModuleKind } from "../types/modules";
import { ArmorType } from "../types/tankArmor";
import { useStrings } from "./useStrings";

export interface NameableArmorLayer {
  type: ArmorType | null;
  module?: ModuleKind;
}

export function useArmorLayerName() {
  const strings = useStrings();

  const getArmorLayerName = useCallback(
    ({ type, module }: NameableArmorLayer) => {
      switch (type) {
        case ArmorType.Primary:
          return strings.tanks.shot_card.element.primary;

        case ArmorType.Spaced:
          return strings.tanks.shot_card.element.spaced;

        case ArmorType.Module:
          return strings.tanks.modules[
            MODULE_KIND_NAMES.get(module!)!.blitzkit
          ];

        case null:
          return strings.tanks.shot_card.element.gap;
      }
    },
    [strings],
  );

  return getArmorLayerName;
}
