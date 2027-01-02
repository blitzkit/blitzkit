import {
  type AvailableNationsYaml,
  listTankKeys,
  readTankList,
  toUniqueId,
} from "@blitzkit/core";
import type { AbstractVFS } from "@blitzkit/vfs";
import { NATIONS_PATH } from "../config/wotbFiles";

export async function readNations(vfs: AbstractVFS) {
  const yaml = await vfs.yaml<AvailableNationsYaml>(NATIONS_PATH);
  return yaml.available_nations;
}

// Every tank's ID by its `nation:tankKey`
export async function readTankIds(vfs: AbstractVFS) {
  const nations = await readNations(vfs);
  const ids = new Map<string, number>();

  for (const nation of nations) {
    const tanks = await readTankList(vfs, nation);

    for (const key of listTankKeys(tanks)) {
      ids.set(`${nation}:${key}`, toUniqueId(nation, tanks[key].id));
    }
  }

  return ids;
}
