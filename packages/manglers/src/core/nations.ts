import {
  type AvailableNationsYaml,
  toUniqueId,
  type VehicleDefinitionList,
} from "@blitzkit/core";
import type { AbstractVFS } from "@blitzkit/vfs";
import { BOT_TANK_PATTERN, NATIONS_PATH } from "../config/wotbFiles";

export async function readNations(vfs: AbstractVFS) {
  const yaml = await vfs.yaml<AvailableNationsYaml>(NATIONS_PATH);
  return yaml.available_nations;
}

export function tankListPath(nation: string) {
  return `Data/XML/item_defs/vehicles/${nation}/list.xml`;
}

// Every tank's ID by its `nation:tankKey`
export async function readTankIds(vfs: AbstractVFS) {
  const nations = await readNations(vfs);
  const ids = new Map<string, number>();

  for (const nation of nations) {
    const { root } = await vfs.xml<{ root: VehicleDefinitionList }>(
      tankListPath(nation),
    );

    for (const tankKey in root) {
      if (BOT_TANK_PATTERN.test(tankKey)) continue;

      ids.set(`${nation}:${tankKey}`, toUniqueId(nation, root[tankKey].id));
    }
  }

  return ids;
}
