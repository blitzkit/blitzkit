import { CHARACTERISTICS_GROUPS } from "../config/characteristicsGroups";
import type { RenderedCharacteristicName } from "../types/characteristics";

// Characteristics in the groups that switch with the selected shell
export const shellCharacteristics = new Set<RenderedCharacteristicName>();

for (const group of CHARACTERISTICS_GROUPS) {
  if (group.shells !== true) continue;

  for (const config of group.order) {
    if (!("name" in config)) continue;

    shellCharacteristics.add(config.name);
  }
}
