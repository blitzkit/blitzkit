import { Vector2, Vector3, Vector4, type MeshStandardMaterial } from "three";
import type { MapMaterialExtras } from "../extras";
import { bakedLightPatches, bakedLightUniforms } from "./bakedLight";
import { slotTexture } from "./common";
import { PatchedStandardMaterial } from "./patchedStandard";
import type { ShaderPatches } from "./patchShaderParameters";

const vertexPars = /* glsl */ `
  uniform vec4 mapBounds;
  uniform vec2 visibilityDistance;
  uniform vec3 grassCenter;
  uniform sampler2D grassColor;
  varying vec3 vVegetationColor;

  #ifdef DENSITY_SCALE
    uniform sampler2D densityScale;
  #endif
`;

// Ports where the game's grass takes its color from and how it shrinks away
const shrink = /* glsl */ `
  vec3 pivot = (modelMatrix * instanceMatrix)[3].xyz;
  vec2 mapPivot = vec2(pivot.x, -pivot.z);
  vec2 colorUv = vec2(
    (mapPivot.x - mapBounds.x) / (mapBounds.z - mapBounds.x),
    1.0 - (mapPivot.y - mapBounds.y) / (mapBounds.w - mapBounds.y)
  );
  vec3 toCenter = pivot - grassCenter;
  float grassScale = 1.0 - clamp(
    (dot(toCenter, toCenter) - visibilityDistance.y) /
      (visibilityDistance.x - visibilityDistance.y),
    0.0,
    1.0
  );

  #ifdef DENSITY_SCALE
    grassScale *= texture2D(densityScale, colorUv).r;
  #endif

  vVegetationColor = texture2D(grassColor, colorUv).rgb;

  vec3 transformed = position * grassScale;
`;

const fragmentPars = /* glsl */ `
  uniform float baseColorMultiplier;
  varying vec3 vVegetationColor;
`;

// The game multiplies colors as they are stored, not in linear space
const tint = /* glsl */ `
  #include <map_fragment>

  diffuseColor.rgb *= sRGBTransferEOTF(
    vec4(vVegetationColor * baseColorMultiplier, 1.0)
  ).rgb;
`;

const patches: ShaderPatches = {
  key: "standard-grass",
  vertex: new Map([
    ["#include <common>", `#include <common>\n${vertexPars}`],
    // It has none, which would break its shadows
    [
      "#include <beginnormal_vertex>",
      "vec3 objectNormal = vec3(0.0, 0.0, 1.0);",
    ],
    ["#include <begin_vertex>", shrink],
  ]),
  fragment: new Map([
    ["#include <common>", `#include <common>\n${fragmentPars}`],
    ["#include <map_fragment>", tint],
    ...bakedLightPatches,
  ]),
};

export function createStandardGrassMaterial(
  source: MeshStandardMaterial,
  extras: MapMaterialExtras,
) {
  const material = new PatchedStandardMaterial().copy(source);
  const density = slotTexture(source, "grassDensity");

  material.patches = patches;
  // Three turns it on for geometry without normals
  material.flatShading = false;
  // The slots hold the grass's own textures
  material.aoMap = null;
  material.emissiveMap = null;

  if (density !== null) {
    material.defines = { ...material.defines, DENSITY_SCALE: "" };
  }

  material.uniforms = {
    ...bakedLightUniforms,

    grassColor: { value: slotTexture(source, "grassColor") },
    densityScale: { value: density },
    baseColorMultiplier: { value: extras.baseColorMultiplier! },
    visibilityDistance: { value: new Vector2(...extras.visibilityDistance!) },
    cameraBias: { value: extras.cameraBias! },
    grassCenter: { value: new Vector3() },
    mapBounds: { value: new Vector4(...extras.mapBounds!) },
  };

  return material;
}
