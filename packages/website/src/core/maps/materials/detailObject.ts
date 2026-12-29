import {
  NoColorSpace,
  RepeatWrapping,
  SRGBColorSpace,
  Vector2,
  Vector4,
  type MeshStandardMaterial,
} from "three";
import type { MapMaterialExtras } from "../extras";
import { slotTexture } from "./common";
import { PatchedStandardMaterial } from "./patchedStandard";
import type { ShaderPatches } from "./patchShaderParameters";
import { bakedSunlightPatches } from "./sunlitObject";

const AO_CHUNK = "#include <aomap_fragment>";

const fragmentPars = /* glsl */ `
  #include <common>

  uniform sampler2D detailColor;
  uniform sampler2D detailNormal;
  uniform sampler2D detailSurface;
  uniform vec2 detailScale;

  #ifdef DETAIL_PAINT
    uniform vec4 detailColorFactor;
    uniform float detailPaintContrast;
    uniform float detailPaintNormalOffset;
  #endif
`;

// Ports PBR_DETAIL and MESH_PAINT of pbr-fp.sl, and leaves lighting the result to
// three. Half is neutral for the detail's color and roughness, unless it's painted
// on.
const blendColor = /* glsl */ `
  #include <map_fragment>

  vec2 detailUv = vMapUv * detailScale;
  vec4 detail = texture2D(detailColor, detailUv);
  // Occlusion and roughness
  vec2 detailValues = texture2D(detailSurface, detailUv).rg;

  #ifdef DETAIL_PAINT
    detail *= detailColorFactor;

    float detailPaint =
      saturate(3.0 * vColor.a - 1.0 + diffuseColor.a - detail.a);

    detailPaint = saturate(
      mix(-detailPaintContrast, detailPaintContrast + 1.0, detailPaint)
    );
    diffuseColor.rgb = mix(detail.rgb, diffuseColor.rgb, detailPaint);
  #else
    diffuseColor.rgb = saturate(diffuseColor.rgb * detail.rgb * 2.0);
  #endif
`;

const blendRoughness = /* glsl */ `
  #include <roughnessmap_fragment>

  #ifdef DETAIL_PAINT
    roughnessFactor =
      mix(detailValues.y * roughness, roughnessFactor, detailPaint);
  #else
    roughnessFactor = saturate(roughnessFactor * detailValues.y * 2.0);
  #endif
`;

const blendMetalness = /* glsl */ `
  #include <metalnessmap_fragment>

  #ifdef DETAIL_PAINT
    metalnessFactor *= detailPaint;
  #endif
`;

const blendNormals = /* glsl */ `
  vec3 baseNormal = texture2D(normalMap, vNormalMapUv).xyz * 2.0 - 1.0;
  vec3 tileNormal = texture2D(detailNormal, detailUv).xyz * 2.0 - 1.0;

  baseNormal.xy *= normalScale;
  // Three can flip the normal map, and the detail goes with it
  tileNormal.xy *= sign(normalScale);

  #ifdef DETAIL_PAINT
    baseNormal = mix(
      tileNormal,
      baseNormal,
      saturate(detailPaint - detailPaintNormalOffset)
    );
  #else
    baseNormal = vec3(baseNormal.xy + tileNormal.xy, tileNormal.z);
  #endif

  normal = normalize(tbn * baseNormal);
`;

const occludeDetail = /* glsl */ `
  #ifdef DETAIL_PAINT
    float detailOcclusion = mix(detailValues.x, 1.0, detailPaint);
  #else
    float detailOcclusion = detailValues.x;
  #endif

  reflectedLight.indirectDiffuse *= detailOcclusion;
  reflectedLight.indirectSpecular *= detailOcclusion;
`;

function detailPatches(key: string, occlude: string) {
  return {
    key,
    vertex: new Map(),
    fragment: new Map([
      ["#include <common>", fragmentPars],
      ["#include <map_fragment>", blendColor],
      ["#include <roughnessmap_fragment>", blendRoughness],
      ["#include <metalnessmap_fragment>", blendMetalness],
      ["#include <normal_fragment_maps>", blendNormals],
      [AO_CHUNK, `${occlude}\n${occludeDetail}`],
    ]),
  } satisfies ShaderPatches;
}

const patches = detailPatches("detail-object", AO_CHUNK);
const sunlitPatches = detailPatches(
  "sunlit-detail-object",
  bakedSunlightPatches.get(AO_CHUNK)!,
);

// Has a second set of textures that repeats over the first, everywhere or where
// its vertices are painted
export function createDetailObjectMaterial(
  source: MeshStandardMaterial,
  { detailScale, detailPaint, lightmap }: MapMaterialExtras,
) {
  const material = new PatchedStandardMaterial().copy(source);
  // Only a color where it's painted on. Elsewhere it's a factor, stored as it is.
  const detailColor = slotTexture(
    source,
    "detail",
    detailPaint === undefined ? NoColorSpace : SRGBColorSpace,
  )!;
  const detailNormal = slotTexture(source, "detailNormal")!;
  const detailSurface = slotTexture(source, "detailSurface")!;

  for (const texture of [detailColor, detailNormal, detailSurface]) {
    texture.wrapS = RepeatWrapping;
    texture.wrapT = RepeatWrapping;
  }

  material.patches = lightmap ? sunlitPatches : patches;
  material.emissiveMap = null;
  // The slots of its detail textures make three load it as a physical material,
  // whose uniforms this one doesn't have
  material.defines = { STANDARD: "" };
  material.uniforms = {
    detailColor: { value: detailColor },
    detailNormal: { value: detailNormal },
    detailSurface: { value: detailSurface },
    detailScale: { value: new Vector2(...detailScale!) },
  };

  if (detailPaint !== undefined) {
    material.defines = { ...material.defines, DETAIL_PAINT: "" };
    material.uniforms = {
      ...material.uniforms,

      detailColorFactor: { value: new Vector4(...detailPaint.colorFactor) },
      detailPaintContrast: { value: detailPaint.contrast },
      detailPaintNormalOffset: { value: detailPaint.normalOffset },
    };
  }

  return material;
}
