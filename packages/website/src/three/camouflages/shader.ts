import {
  Color,
  Matrix3,
  MeshStandardMaterial,
  ShaderChunk,
  Vector2,
  Vector4,
  type IUniform,
  type Texture,
  type WebGLProgramParametersWithUniforms,
} from "three";
import color from "./shaders/color.glsl?raw";
import emission from "./shaders/emission.glsl?raw";
import fragmentHeader from "./shaders/fragmentHeader.glsl?raw";
import normal from "./shaders/normal.glsl?raw";
import roughnessMetallic from "./shaders/roughnessMetallic.glsl?raw";
import vertex from "./shaders/vertex.glsl?raw";
import vertexHeader from "./shaders/vertexHeader.glsl?raw";

export interface CamouflageUniforms {
  camouflageColorMap: IUniform<Texture | null>;
  camouflageAlphaMap: IUniform<Texture | null>;
  camouflageMask: IUniform<Texture | null>;
  camouflageScale: IUniform<Vector2>;
  camouflageTransform: IUniform<Matrix3>;
  camouflageTileColor: IUniform<Vector4>;
  camouflageNormalMap: IUniform<Texture | null>;
  camouflageNormalBlend: IUniform<number>;
  camouflageRoughnessMetallicMap: IUniform<Texture | null>;
  camouflageEmissiveColor: IUniform<Color>;
  camouflageTime: IUniform<number>;
  camouflageLight: IUniform<number>;
  camouflageAnimationAmplitude: IUniform<number>;
  camouflageAnimationMiddle: IUniform<number>;
  camouflageAnimationPower: IUniform<number>;
  camouflageAnimationSmooth: IUniform<number>;
  camouflageAnimationSpeed: IUniform<number>;
  camouflageAnimationWaveLength: IUniform<number>;
  camouflageAnimationWaveSpeed: IUniform<number>;
  camouflageAnimationWidth: IUniform<number>;
}

// the game's material flags, as defines
export interface CamouflageShader {
  // pbr-fp.sl, else the tile color tints it like lit-materials-fp.sl
  pbr: boolean;
  // TILED_DECAL_BLEND_NORMAL
  blendNormal: boolean;
  // TILED_DECAL_OVERRIDE_ROUGHNESS_METALLIC
  overrideRoughnessMetallic: boolean;
  // TILED_DECAL_ANIMATED_EMISSION
  animated: boolean;
  // TILED_DECAL_ANIM_MASK
  animationMask: boolean;
  // TILED_DECAL_EMISSIVE_COLOR
  emissiveColor: boolean;
}

// globalTime, which every animated camouflage shares
export const camouflageTime: IUniform<number> = { value: 0 };
// how far the lights are up, which emissive parts fade with
export const camouflageLight: IUniform<number> = { value: 0 };

// a three.js update can move what the camouflage hooks into
function replaceChunk(shader: string, chunk: string, replacement: string) {
  if (!shader.includes(chunk)) {
    throw new Error(`three.js shader has no "${chunk}" to patch`);
  }

  return shader.replace(chunk, replacement);
}

const NORMAL_SCALE = "mapN.xy *= normalScale;";
// the game blends before it applies the normal scale
const NORMAL_FRAGMENT_MAPS = replaceChunk(
  ShaderChunk.normal_fragment_maps,
  NORMAL_SCALE,
  `\n${normal}\n${NORMAL_SCALE}`,
);

function definesOf(shader: CamouflageShader) {
  const defines: string[] = [];

  if (shader.pbr) defines.push("CAMOUFLAGE_PBR");

  if (shader.blendNormal) defines.push("CAMOUFLAGE_BLEND_NORMAL");

  if (shader.overrideRoughnessMetallic) {
    defines.push("CAMOUFLAGE_OVERRIDE_ROUGHNESS_METALLIC");
  }

  if (shader.animated) defines.push("CAMOUFLAGE_ANIMATED");

  if (shader.animationMask) defines.push("CAMOUFLAGE_ANIM_MASK");

  if (shader.emissiveColor) defines.push("CAMOUFLAGE_EMISSIVE_COLOR");

  return defines;
}

function patchShader(shader: string, patches: Map<string, string>) {
  let patched = shader;

  for (const [chunk, replacement] of patches) {
    patched = replaceChunk(patched, chunk, replacement);
  }

  return patched;
}

function patchVertexShader(vertexShader: string, defines: string) {
  const patches = new Map([
    ["#include <common>", `#include <common>\n${defines}${vertexHeader}`],
    ["#include <begin_vertex>", `#include <begin_vertex>\n${vertex}`],
  ]);

  return patchShader(vertexShader, patches);
}

function patchFragmentShader(fragmentShader: string, defines: string) {
  const patches = new Map([
    ["#include <common>", `#include <common>\n${defines}${fragmentHeader}`],
    ["#include <map_fragment>", `#include <map_fragment>\n${color}`],
    [
      "#include <metalnessmap_fragment>",
      `#include <metalnessmap_fragment>\n${roughnessMetallic}`,
    ],
    ["#include <normal_fragment_maps>", NORMAL_FRAGMENT_MAPS],
    [
      "#include <emissivemap_fragment>",
      `#include <emissivemap_fragment>\n${emission}`,
    ],
  ]);

  return patchShader(fragmentShader, patches);
}

const shaders = new WeakMap<MeshStandardMaterial, CamouflageShader>();
const uniforms = new WeakMap<MeshStandardMaterial, CamouflageUniforms>();
// an untouched material's, so a material without a camouflage shares its program
const DEFAULT_PROGRAM_CACHE_KEY =
  new MeshStandardMaterial().customProgramCacheKey();

/**
 * Every program gets the camouflage uniforms, camouflage or not: three.js
 * keeps the uniforms of the last program it compiled for a material when it
 * goes back to one it compiled before
 */
function onBeforeCompile(
  this: MeshStandardMaterial,
  parameters: WebGLProgramParametersWithUniforms,
) {
  Object.assign(parameters.uniforms, uniforms.get(this)!);

  if (!shaders.has(this)) return;

  const defines = definesOf(shaders.get(this)!)
    .map((define) => `#define ${define}\n`)
    .join("");

  parameters.vertexShader = patchVertexShader(parameters.vertexShader, defines);
  parameters.fragmentShader = patchFragmentShader(
    parameters.fragmentShader,
    defines,
  );
}

function customProgramCacheKey(this: MeshStandardMaterial) {
  if (!shaders.has(this)) return DEFAULT_PROGRAM_CACHE_KEY;

  return ["camouflage", ...definesOf(shaders.get(this)!)].join("-");
}

/**
 * The material's camouflage uniforms. They stay the same objects for good,
 * because three.js keeps a program's uniforms when it reuses the program for
 * another camouflage with the same flags
 */
export function camouflageUniforms(material: MeshStandardMaterial) {
  if (!uniforms.has(material)) {
    uniforms.set(material, {
      camouflageColorMap: { value: null },
      camouflageAlphaMap: { value: null },
      camouflageMask: { value: null },
      camouflageScale: { value: new Vector2() },
      camouflageTransform: { value: new Matrix3() },
      camouflageTileColor: { value: new Vector4() },
      camouflageNormalMap: { value: null },
      camouflageNormalBlend: { value: 0 },
      camouflageRoughnessMetallicMap: { value: null },
      camouflageEmissiveColor: { value: new Color() },
      camouflageTime,
      camouflageLight,
      camouflageAnimationAmplitude: { value: 0 },
      camouflageAnimationMiddle: { value: 0 },
      camouflageAnimationPower: { value: 0 },
      camouflageAnimationSmooth: { value: 0 },
      camouflageAnimationSpeed: { value: 0 },
      camouflageAnimationWaveLength: { value: 0 },
      camouflageAnimationWaveSpeed: { value: 0 },
      camouflageAnimationWidth: { value: 0 },
    });
  }

  return uniforms.get(material)!;
}

/**
 * Blends a tiled camouflage into the material's base color, roughness,
 * metalness, normal and emission the way the game's tank shaders do. Set
 * its values with camouflageUniforms first.
 */
export function applyCamouflageShader(
  material: MeshStandardMaterial,
  shader: CamouflageShader,
) {
  shaders.set(material, shader);

  material.onBeforeCompile = onBeforeCompile;
  material.customProgramCacheKey = customProgramCacheKey;
  material.needsUpdate = true;
}

// the hooks stay, see onBeforeCompile
export function removeCamouflageShader(material: MeshStandardMaterial) {
  if (!shaders.has(material)) return;

  shaders.delete(material);

  material.needsUpdate = true;
}
