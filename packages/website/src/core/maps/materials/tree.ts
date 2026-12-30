import type { IUniform, MeshStandardMaterial } from "three";
import { degToRad } from "three/src/math/MathUtils.js";
import type { MapMaterialExtras, MapWind } from "../extras";
import { mapTime } from "./common";
import { PatchedStandardMaterial } from "./patchedStandard";
import type { ShaderPatches } from "./patchShaderParameters";
import { bakedSunlightPatches } from "./sunlitObject";

const treePars = /* glsl */ `
  #include <common>

  attribute vec4 _pivot;

  #ifdef TREE_WIND
    attribute float _flexibility;
    attribute vec2 _angle_sin_cos;
    uniform float time;
    uniform float leafSpeed;
    uniform float leafAmplitude;
    uniform float trunkAmplitude;
    uniform float trunkFrequency;
  #endif
`;

// Ports how the game's trees sway and turn their leaves to the camera
// TODO: port cutLeafDistance and the joints that tanks push bushes with
const turnLeaves = /* glsl */ `
  mat4 treeModel = modelMatrix;

  #ifdef USE_BATCHING
    treeModel = treeModel * batchingMatrix;
  #elif defined(USE_INSTANCING)
    treeModel = treeModel * instanceMatrix;
  #endif

  vec3 pivot = mix(position, _pivot.xyz, _pivot.w);
  vec3 leafOffset = position - pivot;

  #ifdef TREE_WIND
    float phase = (treeModel[3].x + treeModel[3].y) * 0.1;
    float leafAngle = time * leafSpeed + phase;
    float trunkSway = trunkAmplitude * sin(time * trunkFrequency + phase);
    vec2 sinCos =
      _angle_sin_cos * leafAmplitude * vec2(sin(leafAngle), cos(leafAngle));
    float sinT = sinCos.x + sinCos.y;
    float cosT = 1.0 - 0.5 * sinT * sinT;

    pivot.xy += vec2(trunkSway, trunkSway * 0.5) * _flexibility;
    leafOffset.xy = vec2(
      leafOffset.x * cosT - leafOffset.y * sinT,
      leafOffset.x * sinT + leafOffset.y * cosT
    );
  #endif

  vec3 treeScale = vec3(
    length(treeModel[0].xyz),
    length(treeModel[1].xyz),
    length(treeModel[2].xyz)
  );
  vec3 facing =
    inverse(mat3(viewMatrix * treeModel)) * (leafOffset * treeScale);
  vec3 transformed = pivot + facing;
`;

const patches: ShaderPatches = {
  key: "tree",
  vertex: new Map([
    ["#include <common>", treePars],
    ["#include <begin_vertex>", turnLeaves],
  ]),
  fragment: new Map(),
};

const sunlitPatches: ShaderPatches = {
  key: "sunlit-tree",
  vertex: patches.vertex,
  fragment: bakedSunlightPatches,
};

export function createTreeMaterial(
  source: MeshStandardMaterial,
  { lightmap }: MapMaterialExtras,
  wind: MapWind | null,
) {
  const material = new PatchedStandardMaterial().copy(source);

  material.patches = lightmap ? sunlitPatches : patches;

  if (wind !== null) {
    material.defines = { ...material.defines, TREE_WIND: "" };
    material.uniforms = {
      time: mapTime,
      leafSpeed: { value: wind.leafSpeed },
      leafAmplitude: { value: degToRad(wind.leafAmplitude) },
      trunkAmplitude: { value: wind.trunkAmplitude },
      trunkFrequency: { value: Math.sqrt(wind.trunkSpring) },
    } satisfies Record<string, IUniform>;
  }

  return material;
}
