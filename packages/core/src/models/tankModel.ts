import type { AbstractVFS } from "@blitzkit/vfs";
import { NodeIO } from "@gltf-transform/core";
import { readTankModelPath, tankParametersPath } from "../blitz/skinPresets";
import { texturePaths } from "../images/readTexture";
import { Sc2ReadStream } from "../streams";
import { BlitzkitMaterialsCamouflageExtension } from "./camouflages/extension";
import { extractModel } from "./extractModel";
import { listTankTextures } from "./materials";
import { ModelTextures } from "./modelTextures";

// Takes a tank as `nation:tankKey`
export async function readTankModel(vfs: AbstractVFS, vehicle: string) {
  const path = await tankModelBasePath(vfs, vehicle);
  const modelTextures = new ModelTextures(vfs);
  const model = await extractModel(vfs, modelTextures, path);
  const io = new NodeIO().registerExtensions([
    BlitzkitMaterialsCamouflageExtension,
  ]);

  return await io.writeBinary(model);
}

// The files that `readTankModel` reads, and the ones it finds missing
export async function listTankModelFiles(vfs: AbstractVFS, vehicle: string) {
  const path = await tankModelBasePath(vfs, vehicle);
  const sc2Path = `${path}.sc2`;
  const file = await vfs.file(sc2Path);
  const sc2 = new Sc2ReadStream(file.buffer as ArrayBuffer).sc2();

  const read = new Set([tankParametersPath(vehicle), sc2Path, `${path}.scg`]);
  const missing = new Set<string>();

  for (const texture of listTankTextures(sc2, path)) {
    const { dds, pvr } = texturePaths(texture);

    if ((await vfs.resolve(dds)) !== null) {
      read.add(dds);
      continue;
    }

    missing.add(dds);
    read.add(pvr);
  }

  return { read, missing };
}

async function tankModelBasePath(vfs: AbstractVFS, vehicle: string) {
  const path = await readTankModelPath(vfs, vehicle);
  return path.replace(/\.sc2$/, "");
}
