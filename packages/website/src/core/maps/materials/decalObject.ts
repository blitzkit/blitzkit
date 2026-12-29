import type { MeshStandardMaterial } from "three";
import { slotTexture } from "./common";
import { PatchedStandardMaterial } from "./patchedStandard";
import type { ShaderPatches } from "./patchShaderParameters";
import { bakedSunlightPatches } from "./sunlitObject";

const fragmentPars = /* glsl */ `
  #include <common>

  uniform sampler2D decalColorRoughness;
`;

// Ports PBR_DECAL of pbr-fp.sl. Half is neutral for both.
const tintColor = /* glsl */ `
  #include <map_fragment>

  vec4 decal = texture2D(decalColorRoughness, vAoMapUv);

  diffuseColor.rgb = clamp(diffuseColor.rgb * decal.rgb * 2.0, 0.0, 1.0);
`;

const tintRoughness = /* glsl */ `
  #include <roughnessmap_fragment>

  roughnessFactor = clamp(roughnessFactor * decal.a * 2.0, 0.0, 1.0);
`;

const patches: ShaderPatches = {
  key: "decal-object",
  vertex: new Map(),
  fragment: new Map([
    ["#include <common>", fragmentPars],
    ["#include <map_fragment>", tintColor],
    ["#include <roughnessmap_fragment>", tintRoughness],
    ...bakedSunlightPatches,
  ]),
};

// Lies on the terrain, and takes on its color and baked light
export function createDecalObjectMaterial(source: MeshStandardMaterial) {
  const material = new PatchedStandardMaterial().copy(source);

  material.patches = patches;
  material.emissiveMap = null;
  material.uniforms = {
    decalColorRoughness: { value: slotTexture(source, "decalColorRoughness") },
  };

  return material;
}
