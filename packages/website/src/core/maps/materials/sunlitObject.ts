import type { MeshStandardMaterial } from "three";
import { PatchedStandardMaterial, type ShaderPatches } from "./patchedStandard";

// three has slots for baked light and occlusion, but none for baked shadows of a
// light that is otherwise real. The game keeps those next to the occlusion.
const shadeSun = /* glsl */ `
  #include <aomap_fragment>

  float bakedSunlight = texture2D(aoMap, vAoMapUv).g;

  reflectedLight.directDiffuse *= bakedSunlight;
  reflectedLight.directSpecular *= bakedSunlight;
`;

const patches: ShaderPatches = {
  key: "sunlit-object",
  vertex: new Map(),
  fragment: new Map([["#include <aomap_fragment>", shadeSun]]),
};

export function createSunlitObjectMaterial(source: MeshStandardMaterial) {
  const material = new PatchedStandardMaterial().copy(source);

  material.patches = patches;

  return material;
}
