import {
  SRGBColorSpace,
  Vector2,
  type MeshStandardMaterial,
  type Texture,
} from "three";
import type { MapMaterialExtras } from "../extras";
import { slotTexture } from "./common";
import { PatchedStandardMaterial } from "./patchedStandard";
import type { ShaderPatches } from "./patchShaderParameters";
import { bakedSunlightPatches } from "./sunlitObject";

const fragmentPars = /* glsl */ `
  #include <common>

  uniform sampler2D outlandAlbedo;
  uniform highp sampler2DArray tileAlbedos;
  uniform highp sampler2DArray tileNormals;
  uniform highp sampler2DArray tileSurfaces;
  uniform vec2 outlandLayers;
  uniform vec2 outlandTileScales;
  uniform vec2 outlandNormalScales;
`;

// Ports OUTLAND_TILEMASK of pbr-fp.sl, and leaves lighting the result to three
const blendTiles = /* glsl */ `
  // Half is neutral for its color, and its alpha blends the two tiles
  vec4 globalAlbedo = texture2D(outlandAlbedo, vNormalMapUv);
  vec3 baseUv = vec3(vNormalMapUv * outlandTileScales.x, outlandLayers.x);
  vec3 additionalUv = vec3(vNormalMapUv * outlandTileScales.y, outlandLayers.y);

  vec3 tileAlbedo = mix(
    texture(tileAlbedos, baseUv).rgb,
    texture(tileAlbedos, additionalUv).rgb,
    globalAlbedo.a
  );
  // Roughness and occlusion
  vec2 tileSurface = mix(
    texture(tileSurfaces, baseUv).ra,
    texture(tileSurfaces, additionalUv).ra,
    globalAlbedo.a
  );

  diffuseColor.rgb = clamp(globalAlbedo.rgb * tileAlbedo * 2.0, 0.0, 1.0);
`;

const blendNormals = /* glsl */ `
  vec2 globalNormal =
    (texture2D(normalMap, vNormalMapUv).xy * 2.0 - 1.0) * normalScale;
  vec2 tileNormal = mix(
    (texture(tileNormals, baseUv).ra * 2.0 - 1.0) * outlandNormalScales.x,
    (texture(tileNormals, additionalUv).ra * 2.0 - 1.0) * outlandNormalScales.y,
    globalAlbedo.a
  );
  // Three can flip the global normal, and the tiles go with it
  vec3 outlandNormal = vec3(
    globalNormal + tileNormal * sign(normalScale),
    sqrt(1.0 - min(dot(globalNormal, globalNormal), 1.0))
  );

  normal = normalize(tbn * outlandNormal);
`;

const occlude = /* glsl */ `
  ${bakedSunlightPatches.get("#include <aomap_fragment>")!}

  reflectedLight.indirectDiffuse *= tileSurface.y;
  reflectedLight.indirectSpecular *= tileSurface.y;
`;

const patches: ShaderPatches = {
  key: "outland",
  vertex: new Map(),
  fragment: new Map([
    ["#include <common>", fragmentPars],
    ["#include <map_fragment>", blendTiles],
    [
      "#include <roughnessmap_fragment>",
      "float roughnessFactor = clamp(roughness * tileSurface.x, 0.0, 1.0);",
    ],
    ["#include <normal_fragment_maps>", blendNormals],
    ["#include <aomap_fragment>", occlude],
  ]),
};

// The land around the map
export function createOutlandMaterial(
  source: MeshStandardMaterial,
  extras: MapMaterialExtras,
) {
  const { layers, tileScales, normalScales } = extras.outland!;
  const material = new PatchedStandardMaterial();
  const textures: Record<string, Texture | null> = {
    outlandAlbedo: slotTexture(source, "outlandAlbedo"),
    tileAlbedos: slotTexture(source, "terrainTileAlbedos", SRGBColorSpace),
    tileNormals: slotTexture(source, "terrainTileNormals"),
    tileSurfaces: slotTexture(source, "terrainTileSurfaces"),
  };

  material.name = source.name;
  material.side = source.side;
  material.patches = patches;
  material.metalness = 0;
  material.roughness = source.roughness;
  material.normalMap = source.normalMap;
  material.normalScale.copy(source.normalScale);
  material.aoMap = source.aoMap;
  material.userData = { ...source.userData, batchable: true };
  material.uniforms = {
    outlandLayers: { value: new Vector2(...layers) },
    outlandTileScales: { value: new Vector2(...tileScales) },
    outlandNormalScales: { value: new Vector2(...normalScales) },
  };

  for (const [name, texture] of Object.entries(textures)) {
    material.uniforms[name] = { value: texture };
  }

  return material;
}
