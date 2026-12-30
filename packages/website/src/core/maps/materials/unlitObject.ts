import {
  EquirectangularReflectionMapping,
  MeshBasicMaterial,
  MixOperation,
  SRGBColorSpace,
  type MeshBasicMaterialParameters,
  type MeshStandardMaterial,
} from "three";
import {
  MAP_LIGHTMAP_INTENSITY,
  MAP_TEXTURE_ANISOTROPY,
} from "../../../config/maps";
import type { MapMaterialExtras } from "../extras";
import { slotTexture } from "./common";
import { createDetailUnlitObjectMaterial } from "./detailUnlitObject";
import { releaseImage } from "./releaseImage";

// three's own material for baked light, which its lights leave alone
export function createUnlitObjectMaterial(
  source: MeshStandardMaterial,
  { detailScale, reflectivity }: MapMaterialExtras,
) {
  // glTF has no slot for lightmaps, so they come in the occlusion's
  const lightMap = source.aoMap;

  if (lightMap !== null) {
    lightMap.colorSpace = SRGBColorSpace;
    lightMap.anisotropy = MAP_TEXTURE_ANISOTROPY;
    releaseImage(lightMap);
  }

  const parameters: MeshBasicMaterialParameters = {
    name: source.name,
    map: source.map,
    color: source.color,
    lightMap,
    lightMapIntensity: MAP_LIGHTMAP_INTENSITY,
    side: source.side,
    opacity: source.opacity,
    transparent: source.transparent,
    alphaTest: source.alphaTest,
    depthWrite: source.depthWrite,
  };

  if (reflectivity !== undefined) {
    const reflection = slotTexture(source, "reflection", SRGBColorSpace)!;

    reflection.mapping = EquirectangularReflectionMapping;

    parameters.envMap = reflection;
    parameters.specularMap = slotTexture(source, "reflectionMask")!;
    parameters.combine = MixOperation;
    parameters.reflectivity = reflectivity;
  }

  const material =
    detailScale === undefined
      ? new MeshBasicMaterial(parameters)
      : createDetailUnlitObjectMaterial(source, parameters, detailScale);

  material.userData = { ...source.userData, batchable: true };

  return material;
}
