import type { Material, Texture } from "three";
import type { GLTF } from "three-stdlib";
import { MATERIALS_CAMOUFLAGE_EXTENSION } from "../../config/camouflages";
import type { MaterialsCamouflageDef } from "./types";

// only materials the game can paint have one
export function materialCamouflage(material: Material) {
  const extensions = material.userData.gltfExtensions;

  if (
    extensions === undefined ||
    !(MATERIALS_CAMOUFLAGE_EXTENSION in extensions)
  ) {
    return undefined;
  }

  return extensions[MATERIALS_CAMOUFLAGE_EXTENSION] as MaterialsCamouflageDef;
}

export function loadCamouflageMask(
  gltf: GLTF,
  { maskTexture }: MaterialsCamouflageDef,
) {
  return gltf.parser.getDependency(
    "texture",
    maskTexture.index,
  ) as Promise<Texture>;
}
