import type { Document, Material } from "@gltf-transform/core";
import { Color, SRGBColorSpace } from "three";
import type { MapMaterialExtras } from "../extras";
import { readMaterialFog } from "./fog";
import { readFloat, readFloats, type EffectiveMaterial } from "./materials";
import {
  setTextureSlot,
  type TextureFormat,
  type TextureLoader,
} from "./textures";

const LIGHTMAP_TEXTURE_COORDINATE = 1;

interface BakedLight {
  path: string;
  format: TextureFormat;
  // Whether it's an atlas that each object has its own part of
  transform: boolean;
}

// The texture all light on the materials that aren't PBR comes from, sun, sky and
// shadows together. The game shows those without one as if fully lit.
export function readBakedLight({
  fxName = "",
  flags,
  textures,
}: EffectiveMaterial) {
  if (fxName.includes("TextureLightmap") || flags.MATERIAL_LIGHTMAP === 1) {
    if (!("lightmap" in textures)) return null;

    return {
      path: textures.lightmap,
      format: "rgb",
      transform: true,
    } satisfies BakedLight;
  }

  if (fxName.includes("Decal") || flags.MATERIAL_DECAL === 1) {
    if (!("decal" in textures)) return null;

    return {
      path: textures.decal,
      format:
        flags.LANDSCAPE_SEPARATE_LIGHTMAP_CHANNEL === 1
          ? "rgbTimesAlpha"
          : "rgb",
      transform: false,
    } satisfies BakedLight;
  }

  return null;
}

// Whether the game lights it with the sun and the sky as it draws it. All light on
// the others is baked.
function isLit({ fxName = "" }: EffectiveMaterial) {
  return fxName.includes("/Standard") || fxName.includes("/BlinnPhong");
}

// Whether three has no way to draw it, which leaves it to the port of the game's
// shader
export function isPorted({
  fxName = "",
  flags,
  enabledPresets,
}: EffectiveMaterial) {
  return (
    fxName.includes("Skyobject") ||
    !!enabledPresets.AlphaMask ||
    !!enabledPresets.FlowMap ||
    flags.BLEND_BY_ANGLE === 1 ||
    flags.TEXTURE0_ANIMATION_SHIFT === 1
  );
}

// Whether it has the textures of the game's PBR materials
export function isPbr({ fxName, flags, textures }: EffectiveMaterial) {
  if (fxName === undefined || !fxName.includes("/Standard")) return false;

  // TODO: port pbrDecalColorRoughnessMap and pbrDecalLightmap
  if (flags.PBR_DECAL === 1) return false;

  // TODO: port OUTLAND_TILEMASK, whose textures aren't these
  return "baseColorMap" in textures && "baseNormalMap" in textures;
}

export function pbrTextures({ textures }: EffectiveMaterial) {
  const loads: [path: string, format: TextureFormat][] = [
    [textures.baseColorMap, "rgba"],
    [textures.baseNormalMap, "normal"],
  ];

  if ("roughnessAOMap" in textures) {
    loads.push([textures.roughnessAOMap, "roughnessOcclusion"]);
  }

  if ("baseRMMap" in textures) {
    loads.push([textures.baseRMMap, "roughnessMetallic"]);
  }

  if ("pbrLightmap" in textures) {
    loads.push([textures.pbrLightmap, "occlusionSunlight"]);
  } else if ("miscMap" in textures) {
    loads.push([textures.miscMap, "miscellaneousOcclusion"]);
  }

  return loads;
}

function readAlpha({ flags, properties, enabledPresets }: EffectiveMaterial) {
  // Alpha that is stepped is either there or not, however it's blended
  if (enabledPresets.AlphaBlend && flags.ALPHASTEPVALUE === 1) {
    return {
      alphaTest: readFloat(properties.alphaStepValue, 0.5),
      alphaBlend: false,
    };
  }

  let alphaTest = 0;

  if (enabledPresets.AlphaTest) {
    alphaTest =
      flags.ALPHATESTVALUE === 1
        ? readFloat(properties.alphatestThreshold, 0)
        : 0.5;
  }

  return { alphaTest, alphaBlend: !!enabledPresets.AlphaBlend };
}

// What every standard material takes from the game's, whatever its textures
function createBaseMaterial(
  document: Document,
  effective: EffectiveMaterial,
  isTree: boolean,
) {
  const { alphaTest, alphaBlend } = readAlpha(effective);
  const material = document
    .createMaterial(effective.materialName)
    .setRoughnessFactor(1)
    .setMetallicFactor(0)
    .setDoubleSided(effective.customCullMode === 0 || isTree || alphaTest > 0)
    .setExtras({
      kind: isTree ? "speedTree" : "object",
      standard: true,
      fog: readMaterialFog(effective),
      alphaTest,
      alphaBlend,
    } satisfies MapMaterialExtras);

  if (alphaBlend) {
    material.setAlphaMode("BLEND");
  } else if (alphaTest > 0) {
    material.setAlphaMode("MASK").setAlphaCutoff(alphaTest);
  }

  return material;
}

// Ports the inputs of pbr-fp.sl. three has a single occlusion map where the game
// multiplies two, so what's baked for the place wins over the material's own.
// TODO: port PBR_DETAIL, EMISSIVE_COLOR and EMISSIVE_ALBEDO
export function createPbrMaterial(
  document: Document,
  effective: EffectiveMaterial,
  textures: TextureLoader,
  isTree: boolean,
) {
  const { properties } = effective;
  const [roughness, metallic] = readFloats(
    properties.roughnessMetallicFactor,
    2,
  ) ?? [1, 1];
  const [red, green, blue, alpha] = readFloats(
    properties.baseColorFactor,
    4,
  ) ?? [1, 1, 1, 1];

  const material = createBaseMaterial(document, effective, isTree)
    .setBaseColorFactor([red, green, blue, alpha])
    .setRoughnessFactor(roughness)
    .setMetallicFactor("baseRMMap" in effective.textures ? metallic : 0)
    .setNormalScale(readFloat(properties.normalScale, 1));

  material.setExtras({
    ...material.getExtras(),

    pbr: true,
    lightmap: "pbrLightmap" in effective.textures,
  });

  for (const [path, format] of pbrTextures(effective)) {
    const texture = textures.get(path, format) ?? null;

    if (texture === null) throw new Error(`Missing ${format} texture ${path}`);

    switch (format) {
      case "rgba": {
        material.setBaseColorTexture(texture);
        break;
      }

      case "normal": {
        material.setNormalTexture(texture);
        break;
      }

      case "roughnessMetallic": {
        material.setMetallicRoughnessTexture(texture);
        break;
      }

      case "roughnessOcclusion": {
        material.setMetallicRoughnessTexture(texture);
        material.setOcclusionTexture(texture);
        break;
      }

      case "occlusionSunlight": {
        material.setOcclusionTexture(texture);
        material
          .getOcclusionTextureInfo()!
          .setTexCoord(LIGHTMAP_TEXTURE_COORDINATE);
        break;
      }

      case "miscellaneousOcclusion": {
        material.setOcclusionTexture(texture);
        break;
      }

      default: {
        throw new Error(`PBR materials have no ${format} texture`);
      }
    }
  }

  return material;
}

function readTint({ flags, properties }: EffectiveMaterial) {
  const flatColor = flags.FLATCOLOR === 1 ? properties.flatColor : undefined;
  const flatAlbedo = flags.FLATALBEDO === 1 ? properties.flatColor : undefined;
  const [red, green, blue, alpha] = readFloats(flatColor ?? flatAlbedo, 4) ?? [
    1, 1, 1, 1,
  ];
  // The game multiplies colors as they are stored, not in linear space
  const linear = new Color().setRGB(red, green, blue, SRGBColorSpace);

  return { linear, alpha };
}

// For the materials without PBR textures
// TODO: port the detail and reflection mask textures, inGlossiness, texture0Shift
// and the spherical harmonics of SphericalLit
export function createAlbedoMaterial(
  document: Document,
  effective: EffectiveMaterial,
  textures: TextureLoader,
  isTree: boolean,
) {
  const path = effective.textures.albedo ?? effective.textures.baseColorMap;
  const texture = textures.get(path, "rgba") ?? null;

  if (texture === null) return undefined;

  const { linear, alpha } = readTint(effective);
  const material = createBaseMaterial(
    document,
    effective,
    isTree,
  ).setBaseColorTexture(texture);

  // Opaque ones often have an alpha of 0, which the game ignores
  material.setBaseColorFactor([
    linear.r,
    linear.g,
    linear.b,
    material.getAlphaMode() === "BLEND" ? alpha : 1,
  ]);

  if (isTree || isLit(effective)) return material;

  const bakedLight = readBakedLight(effective);
  const lightmap =
    bakedLight === null
      ? null
      : (textures.get(bakedLight.path, bakedLight.format) ?? null);

  material.setExtras({
    ...material.getExtras(),

    unlit: true,
    lightmap: lightmap !== null,
    lightmapTransform: bakedLight !== null && bakedLight.transform,
  });

  if (lightmap !== null) {
    setTextureSlot(document, material, "lightmap", lightmap);
    material
      .getOcclusionTextureInfo()!
      .setTexCoord(LIGHTMAP_TEXTURE_COORDINATE);
  }

  return material;
}
