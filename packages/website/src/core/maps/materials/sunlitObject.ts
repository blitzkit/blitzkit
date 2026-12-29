import { Vector2, type MeshStandardMaterial } from "three";
import type { MapMaterialExtras } from "../extras";
import { PatchedStandardMaterial } from "./patchedStandard";
import type { ShaderPatches } from "./patchShaderParameters";

// three has slots for baked light and occlusion, but none for baked shadows of a
// light that is otherwise real. The game keeps those next to the occlusion.
const shadeSun = /* glsl */ `
  #include <aomap_fragment>

  float bakedSunlight = texture2D(aoMap, vAoMapUv).g;

  reflectedLight.directDiffuse *= bakedSunlight;
  reflectedLight.directSpecular *= bakedSunlight;
`;

export const bakedSunlightPatches = new Map([
  ["#include <aomap_fragment>", shadeSun],
]);

const patches: ShaderPatches = {
  key: "sunlit-object",
  vertex: new Map(),
  fragment: bakedSunlightPatches,
};

export function createSunlitObjectMaterial(
  source: MeshStandardMaterial,
  { textureShiftPerSecond }: MapMaterialExtras,
) {
  const material = new PatchedStandardMaterial().copy(source);

  material.patches = patches;

  if (textureShiftPerSecond !== undefined) {
    const [x, y] = textureShiftPerSecond;

    material.textureShiftPerSecond = new Vector2(x, y);
  }

  return material;
}
