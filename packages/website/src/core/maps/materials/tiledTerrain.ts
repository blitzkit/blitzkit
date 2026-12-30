import {
  RepeatWrapping,
  Vector2,
  Vector3,
  Vector4,
  type MeshStandardMaterial,
} from "three";
import type { MapMaterialExtras } from "../extras";
import { bakedLightPatches, bakedLightUniforms } from "./bakedLight";
import { slotTexture } from "./common";
import { LANDSCAPE_DEFINES, landscapeVertexPatches } from "./landscapeVertex";
import { PatchedStandardMaterial } from "./patchedStandard";
import type { ShaderPatches } from "./patchShaderParameters";

const fragmentPars = /* glsl */ `
  uniform sampler2D colorTexture;
  uniform sampler2D tileMask;
  uniform sampler2D tileMaskAuxiliary;
  uniform sampler2D tileTexture;
  uniform sampler2D tileTextureAuxiliary;
  uniform vec2 textureTiling;
  uniform vec4 tileScales;
  uniform vec3 tileColor0;
  uniform vec3 tileColor1;
  uniform vec3 tileColor2;
  uniform vec3 tileColor3;
  varying vec2 vUv;

  #ifdef SEPARATE_LIGHT
    uniform sampler2D terrainLight;
  #endif

  #ifdef HEIGHT_BLEND
    uniform sampler2D tileHeights;
    uniform vec4 heightMapScale;
    uniform vec4 heightMapOffset;
    uniform vec4 heightMapSoftness;
    uniform float tilemaskWeight;
  #endif
`;

// Ports how tilemask-fp.sl blends the grayscale tiles of landscapes without PBR
// textures
const blendTiles = /* glsl */ `
  vec2 tiledUv = vUv * textureTiling;
  vec2 tiledUv0 = tiledUv * tileScales.x;
  vec2 tiledUv1 = tiledUv * tileScales.y;
  vec2 tiledUv2 = tiledUv * tileScales.z;
  vec2 tiledUv3 = tiledUv * tileScales.w;
  vec4 mask = vec4(
    texture2D(tileMask, vUv).rgb,
    texture2D(tileMaskAuxiliary, vUv).r
  );
  vec4 tile = vec4(
    texture2D(tileTexture, tiledUv0).r,
    texture2D(tileTexture, tiledUv1).g,
    texture2D(tileTexture, tiledUv2).b,
    texture2D(tileTextureAuxiliary, tiledUv3).r
  );

  #ifdef HEIGHT_BLEND
    vec4 heights = vec4(
      texture2D(tileHeights, tiledUv0).r,
      texture2D(tileHeights, tiledUv1).g,
      texture2D(tileHeights, tiledUv2).b,
      texture2D(tileTextureAuxiliary, tiledUv3).g
    );
    vec4 blendHeights = clamp(
      tilemaskWeight * (mask * 2.0 - 1.0) +
        heights * heightMapScale +
        heightMapOffset,
      0.0,
      1.0
    );
    float highest = max(
      max(blendHeights.x, blendHeights.y),
      max(blendHeights.z, blendHeights.w)
    );

    mask = max(blendHeights - highest + heightMapSoftness, 0.001);
    mask /= dot(mask, vec4(1.0));
  #endif

  vec3 tiled =
    tile.x * mask.x * tileColor0 +
    tile.y * mask.y * tileColor1 +
    tile.z * mask.z * tileColor2 +
    tile.w * mask.w * tileColor3;
  vec3 storedColor = tiled * texture2D(colorTexture, vUv).rgb * 2.0;

  #ifdef SEPARATE_LIGHT
    storedColor *= texture2D(terrainLight, vUv).r;
  #endif

  // The game multiplies colors as they are stored, not in linear space
  diffuseColor.rgb = sRGBTransferEOTF(
    vec4(clamp(storedColor, 0.0, 1.0), 1.0)
  ).rgb;
`;

const patches: ShaderPatches = {
  key: "tiled-terrain",
  vertex: landscapeVertexPatches,
  fragment: new Map([
    ["#include <common>", `#include <common>\n${fragmentPars}`],
    ["#include <map_fragment>", blendTiles],
    ...bakedLightPatches,
  ]),
};

export function createTiledTerrainMaterial(
  source: MeshStandardMaterial,
  extras: MapMaterialExtras,
) {
  const material = new PatchedStandardMaterial();
  const [tilingX, tilingY] = extras.textureTiling!;
  const tileColors = extras.tileColors!;

  const tiles = slotTexture(source, "terrainTiles")!;
  const tilesAuxiliary = slotTexture(source, "terrainTilesAuxiliary")!;
  const tileHeights = slotTexture(source, "terrainTileHeights");
  const light = slotTexture(source, "terrainLight");

  for (const texture of [tiles, tilesAuxiliary, tileHeights]) {
    if (texture === null) continue;

    texture.wrapS = RepeatWrapping;
    texture.wrapT = RepeatWrapping;
  }

  material.patches = patches;
  material.defines = { ...material.defines, ...LANDSCAPE_DEFINES };
  material.uniforms = {
    ...bakedLightUniforms,

    colorTexture: { value: slotTexture(source, "terrainColor") },
    tileMask: { value: slotTexture(source, "terrainMask") },
    tileMaskAuxiliary: { value: slotTexture(source, "terrainMaskAuxiliary") },
    tileTexture: { value: tiles },
    tileTextureAuxiliary: { value: tilesAuxiliary },
    terrainLight: { value: light },
    textureTiling: { value: new Vector2(tilingX, tilingY) },
    tileScales: { value: new Vector4(...extras.tileScales!) },
    tileColor0: { value: new Vector3(...tileColors[0]) },
    tileColor1: { value: new Vector3(...tileColors[1]) },
    tileColor2: { value: new Vector3(...tileColors[2]) },
    tileColor3: { value: new Vector3(...tileColors[3]) },
  };

  if (light !== null) material.defines.SEPARATE_LIGHT = "";

  if (extras.heightBlend !== undefined) {
    const { scale, offset, softness, weight } = extras.heightBlend;

    material.defines.HEIGHT_BLEND = "";
    Object.assign(material.uniforms, {
      tileHeights: { value: tileHeights },
      heightMapScale: { value: new Vector4(...scale) },
      heightMapOffset: { value: new Vector4(...offset) },
      heightMapSoftness: { value: new Vector4(...softness) },
      tilemaskWeight: { value: weight },
    });
  }

  return material;
}
