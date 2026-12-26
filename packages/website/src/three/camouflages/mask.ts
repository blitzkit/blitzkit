import type { Material, Texture } from "three";
import type { GLTF } from "three-stdlib";
import { BLITZKIT_MATERIALS_CAMOUFLAGE_EXTENSION } from "../../config/camouflages";
import type { BlitzkitMaterialsCamouflageDef } from "./types";

// only materials the game can paint have one
export function materialCamouflage(material: Material) {
  const extensions = material.userData.gltfExtensions;

  if (
    extensions === undefined ||
    !(BLITZKIT_MATERIALS_CAMOUFLAGE_EXTENSION in extensions)
  ) {
    return undefined;
  }

  return extensions[
    BLITZKIT_MATERIALS_CAMOUFLAGE_EXTENSION
  ] as BlitzkitMaterialsCamouflageDef;
}

export function loadCamouflageMask(
  gltf: GLTF,
  { maskTexture }: BlitzkitMaterialsCamouflageDef,
) {
  return gltf.parser.getDependency(
    "texture",
    maskTexture.index,
  ) as Promise<Texture>;
}
