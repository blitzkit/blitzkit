import type { AbstractVFS } from "@blitzkit/vfs";
import { isEqual, times } from "lodash-es";
import { Sc2ReadStream } from "../streams/sc2";
import type { TankParameters } from "../types/tankParameters";

// Takes a tank as `nation:tankKey`
export function tankParametersPath(vehicle: string) {
  const [nation, tankKey] = vehicle.split(":");
  return `Data/3d/Tanks/Parameters/${nation}/${tankKey}.yaml`;
}

export async function readTankModelPath(vfs: AbstractVFS, vehicle: string) {
  const parameters = await vfs.yaml<TankParameters>(
    tankParametersPath(vehicle),
  );
  return `Data/3d/${parameters.resourcesPath.blitzModelPath}`;
}

// The presets that change the textures of a tank's model
export async function readSkinPresets(vfs: AbstractVFS, vehicle: string) {
  const path = await readTankModelPath(vfs, vehicle);
  const bytes = await vfs.file(path);
  const sc2 = new Sc2ReadStream(bytes.buffer).sc2();
  const presets = new Set<string>();

  for (const node of sc2["#dataNodes"]) {
    if (typeof node.configCount !== "number") continue;

    times(node.configCount, (index) => node[`configArchive_${index}`])
      .filter(
        (archive) => !isEqual(archive.textures, node.configArchive_0.textures),
      )
      .forEach((archive) => presets.add(archive.configName));
  }

  return presets;
}
