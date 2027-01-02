import type { AbstractVFS } from "@blitzkit/vfs";
import { NodeIO } from "@gltf-transform/core";
import { readTankModelPath, tankParametersPath } from "../blitz/skinPresets";
import { BlitzkitMaterialsCamouflageExtension } from "./camouflages/extension";
import { extractModel } from "./extractModel";
import { ModelFiles } from "./modelFiles";
import { ModelTextures } from "./modelTextures";

// Takes a tank as `nation:tankKey`
export async function readTankModel(vfs: AbstractVFS, vehicle: string) {
  const path = await readTankModelBasePath(vfs, vehicle);
  const modelTextures = new ModelTextures(vfs);
  const model = await extractModel(vfs, modelTextures, path);
  const io = new NodeIO().registerExtensions([
    BlitzkitMaterialsCamouflageExtension,
  ]);

  return await io.writeBinary(model);
}

export async function listTankModelFiles(vfs: AbstractVFS, vehicle: string) {
  const path = await readTankModelBasePath(vfs, vehicle);
  const files = new ModelFiles(vfs);

  files.read.add(tankParametersPath(vehicle));
  await files.addModel(path);

  return files;
}

// Without its extension
export async function readTankModelBasePath(vfs: AbstractVFS, vehicle: string) {
  const path = await readTankModelPath(vfs, vehicle);
  return path.replace(/\.sc2$/, "");
}
