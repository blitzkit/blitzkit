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

const VERTEX_HEADER = /* glsl */ `
#ifdef CAMOUFLAGE_ANIMATED
  uniform float camouflageTime;
  uniform float camouflageAnimationAmplitude;
  uniform float camouflageAnimationMiddle;
  uniform float camouflageAnimationPower;
  uniform float camouflageAnimationSmooth;
  uniform float camouflageAnimationSpeed;
  uniform float camouflageAnimationWaveLength;
  uniform float camouflageAnimationWaveSpeed;
  uniform float camouflageAnimationWidth;

  varying vec4 vCamouflageAnimation;
#endif
`;

// pbr-vp.sl's aniCamoParams. The game's models are z up, so its y is -z here
const VERTEX = /* glsl */ `
#ifdef CAMOUFLAGE_ANIMATED
{
  float camouflageWindow =
    camouflageAnimationAmplitude * sin(camouflageTime * camouflageAnimationSpeed);

  vCamouflageAnimation.z = 1.0 / camouflageAnimationSmooth;
  vCamouflageAnimation.x =
    camouflageAnimationMiddle - 0.5 * camouflageAnimationWidth +
    camouflageWindow - camouflageAnimationSmooth;
  vCamouflageAnimation.y =
    camouflageAnimationMiddle + 0.5 * camouflageAnimationWidth +
    camouflageWindow;
  vCamouflageAnimation.xy *= vCamouflageAnimation.z;
  vCamouflageAnimation.w =
    camouflageAnimationPower * 0.5 * (
      1.0 + cos(
        -position.z * camouflageAnimationWaveLength +
        camouflageTime * camouflageAnimationWaveSpeed
      )
    );
}
#endif
`;

const FRAGMENT_HEADER = /* glsl */ `
uniform sampler2D camouflageColorMap;
uniform sampler2D camouflageAlphaMap;
uniform sampler2D camouflageMask;
uniform vec2 camouflageScale;
uniform mat3 camouflageTransform;
uniform vec4 camouflageTileColor;
uniform sampler2D camouflageNormalMap;
uniform float camouflageNormalBlend;
uniform sampler2D camouflageRoughnessMetallicMap;
uniform vec3 camouflageEmissiveColor;
uniform float camouflageLight;

#ifdef CAMOUFLAGE_ANIMATED
  varying vec4 vCamouflageAnimation;
#endif
`;

// TODO: port spreading (TILED_DECAL_SPREADING)
const COLOR = /* glsl */ `
float camouflageAmount = 0.0;
vec2 camouflageUv = vec2(0.0);
vec3 camouflageEmission = vec3(0.0);

#ifdef USE_MAP
  // the game's UV0 times decalTileCoordScale, then a row vector times the
  // tile transform around 0.5
  camouflageUv =
    (vec3(vMapUv * camouflageScale - 0.5, 1.0) * camouflageTransform).xy + 0.5;

  // still sRGB, which the game animates in
  vec4 camouflageColor = vec4(
    texture2D(camouflageColorMap, camouflageUv).rgb,
    texture2D(camouflageAlphaMap, camouflageUv).r
  );

  #ifndef CAMOUFLAGE_PBR
    // TODO: port the gamma space lighting of lit-materials-fp.sl
    camouflageColor *= camouflageTileColor;
  #endif

  // maskMap.r * maskMap.a, or decalmask without PBR, baked into red
  float camouflageMaskValue = texture2D(camouflageMask, vMapUv).r;

  camouflageAmount = camouflageMaskValue;

  // the color's alpha lights it up or masks its animation instead of
  // masking it
  #if defined(CAMOUFLAGE_EMISSIVE_COLOR)
    camouflageEmission +=
      camouflageMaskValue * camouflageColor.a * camouflageEmissiveColor;
  #elif !defined(CAMOUFLAGE_ANIM_MASK)
    camouflageAmount *= camouflageColor.a;
  #endif

  #ifdef CAMOUFLAGE_ANIMATED
  {
    float camouflageBrightness = dot(camouflageColor.rgb, vec3(1.0 / 3.0));
    float camouflageSelector =
      saturate(
        camouflageBrightness * vCamouflageAnimation.z - vCamouflageAnimation.x
      ) -
      saturate(
        camouflageBrightness * vCamouflageAnimation.z - vCamouflageAnimation.y
      );

    #if defined(CAMOUFLAGE_PBR) && defined(CAMOUFLAGE_ANIM_MASK)
      float camouflageAnimationMask = camouflageColor.a;
    #elif defined(CAMOUFLAGE_ANIM_MASK)
      float camouflageAnimationMask = camouflageColor.a * camouflageAmount;
    #else
      float camouflageAnimationMask = camouflageAmount;
    #endif

    vec3 camouflageAnimation = camouflageColor.rgb * (
      camouflageAnimationMask * vCamouflageAnimation.w * camouflageSelector
    );

    // lit-materials-fp.sl adds it to the lit color instead of the albedo
    #ifdef CAMOUFLAGE_PBR
      camouflageColor.rgb += camouflageAnimation;
    #else
      camouflageEmission +=
        sRGBTransferEOTF(vec4(camouflageAnimation, 1.0)).rgb;
    #endif
  }
  #endif

  #ifdef CAMOUFLAGE_PBR
    diffuseColor.rgb = mix(
      diffuseColor.rgb,
      sRGBTransferEOTF(vec4(camouflageColor.rgb, 1.0)).rgb,
      camouflageAmount
    );
  #else
    // lit-materials-fp.sl blends the albedo in gamma space
    diffuseColor.rgb = sRGBTransferEOTF(vec4(
      mix(
        sRGBTransferOETF(vec4(diffuseColor.rgb, 1.0)).rgb,
        camouflageColor.rgb,
        camouflageAmount
      ),
      1.0
    )).rgb;
  #endif
#endif
`;

const ROUGHNESS_METALLIC = /* glsl */ `
#ifdef CAMOUFLAGE_OVERRIDE_ROUGHNESS_METALLIC
  vec4 camouflageRoughnessMetallic =
    texture2D(camouflageRoughnessMetallicMap, camouflageUv);

  roughnessFactor =
    mix(roughnessFactor, camouflageRoughnessMetallic.g, camouflageAmount);
  metalnessFactor =
    mix(metalnessFactor, camouflageRoughnessMetallic.b, camouflageAmount);
#endif
`;

// the game blends before it applies the normal scale
const NORMAL = /* glsl */ `
#ifdef CAMOUFLAGE_BLEND_NORMAL
{
  vec3 camouflageNormal =
    texture2D(camouflageNormalMap, camouflageUv).xyz * 2.0 - 1.0;
  vec3 camouflageBlended =
    normalize(vec3(mapN.xy + camouflageNormal.xy, mapN.z));
  float camouflageNormalAmount = camouflageNormalBlend * camouflageAmount;

  mapN = mix(mapN, camouflageBlended, saturate(2.0 * camouflageNormalAmount));
  mapN = mix(
    mapN,
    camouflageNormal,
    saturate(2.0 * (camouflageNormalAmount - 0.5))
  );
}
#endif
`;
const NORMAL_SCALE = "mapN.xy *= normalScale;";
const NORMAL_FRAGMENT_MAPS = replaceChunk(
  ShaderChunk.normal_fragment_maps,
  NORMAL_SCALE,
  `${NORMAL}\n${NORMAL_SCALE}`,
);

const EMISSION = /* glsl */ `
totalEmissiveRadiance += camouflageEmission * camouflageLight;
`;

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
    ["#include <common>", `#include <common>\n${defines}${VERTEX_HEADER}`],
    ["#include <begin_vertex>", `#include <begin_vertex>\n${VERTEX}`],
  ]);

  return patchShader(vertexShader, patches);
}

function patchFragmentShader(fragmentShader: string, defines: string) {
  const patches = new Map([
    ["#include <common>", `#include <common>\n${defines}${FRAGMENT_HEADER}`],
    ["#include <map_fragment>", `#include <map_fragment>\n${COLOR}`],
    [
      "#include <metalnessmap_fragment>",
      `#include <metalnessmap_fragment>\n${ROUGHNESS_METALLIC}`,
    ],
    ["#include <normal_fragment_maps>", NORMAL_FRAGMENT_MAPS],
    [
      "#include <emissivemap_fragment>",
      `#include <emissivemap_fragment>\n${EMISSION}`,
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
