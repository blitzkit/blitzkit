import type { AbstractVFS } from "@blitzkit/vfs";
import {
  CamouflageTextureMap,
  type CamouflageTexture,
} from "../blitz/camouflageTextures";
import { ModelFiles } from "./modelFiles";
import { ModelTextures } from "./modelTextures";

function texturePath(path: string) {
  return `Data/3d/Tanks/Camouflages/${path}.tex`;
}

export async function readCamouflageTexture(
  vfs: AbstractVFS,
  { map, path }: CamouflageTexture,
) {
  const modelTextures = new ModelTextures(vfs);
  const texture = texturePath(path);

  switch (map) {
    case CamouflageTextureMap.Color:
      return await modelTextures.camouflageColor(texture);

    case CamouflageTextureMap.Alpha:
      return await modelTextures.camouflageAlpha(texture);

    case CamouflageTextureMap.Normal:
      return await modelTextures.normal(texture, true);

    case CamouflageTextureMap.RoughnessMetallic:
      return await modelTextures.roughnessMetallic(texture);
  }
}

export async function listCamouflageTextureFiles(
  vfs: AbstractVFS,
  { path }: CamouflageTexture,
) {
  const files = new ModelFiles(vfs);

  await files.addTexture(texturePath(path));

  return files;
}
