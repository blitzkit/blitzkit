import type { AbstractVFS } from "@blitzkit/vfs";
import { NodeIO } from "@gltf-transform/core";
import { extractModel } from "./extractModel";
import { ModelFiles } from "./modelFiles";
import { ModelTextures } from "./modelTextures";
import { BlitzkitParticleEffectExtension } from "./particles/extension";

// A customization part on its own
export async function readPartModel(vfs: AbstractVFS, path: string) {
  const modelTextures = new ModelTextures(vfs);
  const model = await extractModel(vfs, modelTextures, path, true);
  const io = new NodeIO().registerExtensions([BlitzkitParticleEffectExtension]);

  return await io.writeBinary(model);
}

export async function listPartModelFiles(vfs: AbstractVFS, path: string) {
  const files = new ModelFiles(vfs);

  await files.addModel(path, true);

  return files;
}
