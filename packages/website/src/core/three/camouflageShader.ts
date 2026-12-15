import {
  Color,
  Matrix3,
  MeshStandardMaterial,
  ShaderChunk,
  Vector2,
  Vector4,
  type IUniform,
  type Texture,
} from "three";
import { GraphicsFeature } from "../../stores/graphicsFeatures";
import { getNodes } from "./nodeLoader";
import {
  graphicsFeature,
  RENDER_BACKEND,
  RenderBackend,
} from "./renderBackend";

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

const EMISSION = /* glsl */ `
totalEmissiveRadiance += camouflageEmission;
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

function patchVertexShader(vertexShader: string, defines: string) {
  return vertexShader
    .replace(
      "#include <common>",
      `#include <common>\n${defines}${VERTEX_HEADER}`,
    )
    .replace("#include <begin_vertex>", `#include <begin_vertex>\n${VERTEX}`);
}

function patchFragmentShader(fragmentShader: string, defines: string) {
  const normalFragmentMaps = ShaderChunk.normal_fragment_maps.replace(
    NORMAL_SCALE,
    `${NORMAL}\n${NORMAL_SCALE}`,
  );

  return fragmentShader
    .replace(
      "#include <common>",
      `#include <common>\n${defines}${FRAGMENT_HEADER}`,
    )
    .replace("#include <map_fragment>", `#include <map_fragment>\n${COLOR}`)
    .replace(
      "#include <metalnessmap_fragment>",
      `#include <metalnessmap_fragment>\n${ROUGHNESS_METALLIC}`,
    )
    .replace("#include <normal_fragment_maps>", normalFragmentMaps)
    .replace(
      "#include <emissivemap_fragment>",
      `#include <emissivemap_fragment>\n${EMISSION}`,
    );
}

interface ShaderParameters {
  uniforms: Record<string, IUniform>;
  vertexShader: string;
  fragmentShader: string;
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
  parameters: ShaderParameters,
) {
  const shader = shaders.get(this);

  Object.assign(parameters.uniforms, uniforms.get(this)!);

  if (shader === undefined) return;

  const defines = definesOf(shader)
    .map((define) => `#define ${define}\n`)
    .join("");

  parameters.vertexShader = patchVertexShader(parameters.vertexShader, defines);
  parameters.fragmentShader = patchFragmentShader(
    parameters.fragmentShader,
    defines,
  );
}

function customProgramCacheKey(this: MeshStandardMaterial) {
  const shader = shaders.get(this);

  if (shader === undefined) return DEFAULT_PROGRAM_CACHE_KEY;

  return ["camouflage", ...definesOf(shader)].join(":");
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
      camouflageScale: { value: new Vector2(1, 1) },
      camouflageTransform: { value: new Matrix3() },
      camouflageTileColor: { value: new Vector4(1, 1, 1, 1) },
      camouflageNormalMap: { value: null },
      camouflageNormalBlend: { value: 0 },
      camouflageRoughnessMetallicMap: { value: null },
      camouflageEmissiveColor: { value: new Color(1, 1, 1) },
      camouflageTime,
      camouflageAnimationAmplitude: { value: 0.5 },
      camouflageAnimationMiddle: { value: 0.5 },
      camouflageAnimationPower: { value: 1 },
      camouflageAnimationSmooth: { value: 0.3 },
      camouflageAnimationSpeed: { value: 1 },
      camouflageAnimationWaveLength: { value: 1 },
      camouflageAnimationWaveSpeed: { value: 2 },
      camouflageAnimationWidth: { value: 0.1 },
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
  switch (RENDER_BACKEND) {
    case RenderBackend.WebGL: {
      shaders.set(material, shader);
      material.onBeforeCompile = onBeforeCompile;
      material.customProgramCacheKey = customProgramCacheKey;
      material.needsUpdate = true;
      break;
    }

    case RenderBackend.WebGPU: {
      getNodes().applyCamouflageNodes(
        material,
        camouflageUniforms(material),
        shader,
        graphicsFeature(GraphicsFeature.UnifiedCamouflagePipeline),
      );
      break;
    }
  }
}

// the hooks stay, see onBeforeCompile
export function removeCamouflageShader(material: MeshStandardMaterial) {
  switch (RENDER_BACKEND) {
    case RenderBackend.WebGL: {
      if (!shaders.has(material)) return;

      shaders.delete(material);
      material.needsUpdate = true;
      break;
    }

    case RenderBackend.WebGPU: {
      getNodes().removeCamouflageNodes(material);
      break;
    }
  }
}
