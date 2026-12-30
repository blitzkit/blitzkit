import {
  SRGBColorSpace,
  Vector2,
  Vector4,
  type MeshStandardMaterial,
} from "three";
import { MAP_TERRAIN_TILE_COUNT } from "../../../config/maps";
import type { MapMaterialExtras } from "../extras";
import { slotTexture } from "./common";
import { LANDSCAPE_DEFINES, landscapeVertexPatches } from "./landscapeVertex";
import { PatchedStandardMaterial } from "./patchedStandard";
import type { ShaderPatches } from "./patchShaderParameters";

const fragmentPars = /* glsl */ `
  uniform mat3 normalMatrix;
  uniform sampler2D terrainAlbedo;
  uniform sampler2D terrainSurface;
  uniform sampler2D terrainMask;
  uniform sampler2D terrainMaskAuxiliary;
  uniform highp sampler2DArray tileAlbedos;
  uniform highp sampler2DArray tileNormals;
  uniform highp sampler2DArray tileSurfaces;
  uniform vec2 textureTiling;
  uniform vec4 tileScales;
  uniform vec4 heightMapScale;
  uniform vec4 heightMapOffset;
  uniform vec4 heightMapSoftness;
  uniform float tilemaskWeight;
  varying vec2 vUv;
`;

// Ports how tilemask-fp.sl's LANDSCAPE_PBR blends its tiles, and leaves lighting
// the result to three
const blendTiles = /* glsl */ `
  // Half is neutral for the global albedo and roughness
  vec3 globalAlbedo = texture2D(terrainAlbedo, vUv).rgb * 2.0;
  vec3 globalSurface = texture2D(terrainSurface, vUv).rgb;
  // The mask's last weight, the global roughness and the baked sunlight
  vec3 maskAuxiliary = texture2D(terrainMaskAuxiliary, vUv).rgb;
  vec4 tileMask = vec4(texture2D(terrainMask, vUv).rgb, maskAuxiliary.r);

  vec2 tiledUv = vUv * textureTiling;
  vec2 tiledUvDx = dFdx(tiledUv);
  vec2 tiledUvDy = dFdy(tiledUv);
  vec3 albedos[${MAP_TERRAIN_TILE_COUNT}];
  vec4 tileHeights;

  for (int i = 0; i < ${MAP_TERRAIN_TILE_COUNT}; i++) {
    vec4 albedoHeight = texture(
      tileAlbedos,
      vec3(tiledUv * tileScales[i], float(i))
    );

    albedos[i] = albedoHeight.rgb;
    tileHeights[i] = albedoHeight.a;
  }

  vec4 blendHeights = clamp(
    tilemaskWeight * (tileMask * 2.0 - 1.0) +
      tileHeights * heightMapScale +
      heightMapOffset,
    0.0,
    1.0
  );
  float highest = max(
    max(blendHeights.x, blendHeights.y),
    max(blendHeights.z, blendHeights.w)
  );
  // The game never lets a weight reach 0. At 0 its tile needn't be read, and most
  // pixels only show one or two.
  vec4 weights = max(
    blendHeights - highest + max(heightMapSoftness, 0.0001),
    0.0
  );

  weights /= dot(weights, vec4(1.0));

  vec3 blendedAlbedo = vec3(0.0);
  vec2 blendedNormal = vec2(0.0);
  vec2 blendedSurface = vec2(0.0);

  for (int i = 0; i < ${MAP_TERRAIN_TILE_COUNT}; i++) {
    if (weights[i] == 0.0) continue;

    vec3 tileUv = vec3(tiledUv * tileScales[i], float(i));
    vec2 tileUvDx = tiledUvDx * tileScales[i];
    vec2 tileUvDy = tiledUvDy * tileScales[i];

    blendedAlbedo += albedos[i] * weights[i];
    blendedNormal +=
      textureGrad(tileNormals, tileUv, tileUvDx, tileUvDy).ra * weights[i];
    blendedSurface +=
      textureGrad(tileSurfaces, tileUv, tileUvDx, tileUvDy).ra * weights[i];
  }

  vec2 globalNormal = globalSurface.xy * 2.0 - 1.0;
  vec3 terrainNormal = vec3(
    globalNormal + blendedNormal * 2.0 - 1.0,
    sqrt(max(1.0 - dot(globalNormal, globalNormal), 0.0))
  );

  diffuseColor.rgb *= clamp(blendedAlbedo * globalAlbedo, 0.0, 1.0);
`;

const occlude = /* glsl */ `
  float ambientOcclusion = blendedSurface.y * globalSurface.z;

  // On top of the shadow map, which has no shadows of the terrain itself
  reflectedLight.directDiffuse *= maskAuxiliary.b;
  reflectedLight.directSpecular *= maskAuxiliary.b;
  reflectedLight.indirectDiffuse *= ambientOcclusion;
  reflectedLight.indirectSpecular *= ambientOcclusion;
`;

const patches: ShaderPatches = {
  key: "standard-terrain",
  vertex: landscapeVertexPatches,
  fragment: new Map([
    ["#include <common>", `#include <common>\n${fragmentPars}`],
    ["#include <map_fragment>", blendTiles],
    [
      "#include <roughnessmap_fragment>",
      "float roughnessFactor = clamp(blendedSurface.x * maskAuxiliary.g * 2.0, 0.0, 1.0);",
    ],
    [
      "#include <normal_fragment_maps>",
      "normal = normalize(normalMatrix * terrainNormal);",
    ],
    ["#include <aomap_fragment>", occlude],
  ]),
};

export function createStandardTerrainMaterial(
  source: MeshStandardMaterial,
  extras: MapMaterialExtras,
) {
  const heightBlend = extras.heightBlend!;
  const [tilingX, tilingY] = extras.textureTiling!;
  const material = new PatchedStandardMaterial();

  material.patches = patches;
  material.defines = { ...material.defines, ...LANDSCAPE_DEFINES };
  material.metalness = 0;
  material.uniforms = {
    terrainAlbedo: { value: slotTexture(source, "terrainAlbedo") },
    terrainSurface: { value: slotTexture(source, "terrainSurface") },
    terrainMask: { value: slotTexture(source, "terrainMask") },
    terrainMaskAuxiliary: {
      value: slotTexture(source, "terrainMaskAuxiliary"),
    },
    tileAlbedos: {
      value: slotTexture(source, "terrainTileAlbedos", SRGBColorSpace),
    },
    tileNormals: { value: slotTexture(source, "terrainTileNormals") },
    tileSurfaces: { value: slotTexture(source, "terrainTileSurfaces") },
    textureTiling: { value: new Vector2(tilingX, tilingY) },
    tileScales: { value: new Vector4(...extras.tileScales!) },
    heightMapScale: { value: new Vector4(...heightBlend.scale) },
    heightMapOffset: { value: new Vector4(...heightBlend.offset) },
    heightMapSoftness: { value: new Vector4(...heightBlend.softness) },
    tilemaskWeight: { value: heightBlend.weight },
  };

  return material;
}
