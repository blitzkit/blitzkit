import type { Document, Material, Texture } from "@gltf-transform/core";
import { KHRMaterialsEmissiveStrength } from "@gltf-transform/extensions";
import { Color, SRGBColorSpace } from "three";
import type { MapMaterialExtras, TextureRole } from "../extras";
import { readMaterialFog } from "./fog";
import { readFloat, readFloats, type EffectiveMaterial } from "./materials";
import { isReflective, type ReflectionLoader } from "./reflections";
import {
  setTextureSlot,
  type TextureFormat,
  type TextureLoader,
} from "./textures";
import { setTileSlots, type TileLoader } from "./tileTextures";

const LIGHTMAP_TEXTURE_COORDINATE = 1;
const TREE_PICTURE_TEXTURES =
  /(_planes|planelod_albedo|_bb_albedo|_billboard_diff)\.tex$/i;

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

// Whether it's a picture of a tree, for far away, which has its light in it already
function isTreePicture({ textures }: EffectiveMaterial) {
  return TREE_PICTURE_TEXTURES.test(textures.albedo);
}

// Whether three has no way to draw it, which leaves it to the port of the game's
// shader
export function isPorted(effective: EffectiveMaterial) {
  const { fxName = "", flags, enabledPresets } = effective;

  return (
    fxName.includes("Skyobject") ||
    !!enabledPresets.AlphaMask ||
    !!enabledPresets.FlowMap ||
    flags.BLEND_BY_ANGLE === 1 ||
    (flags.TEXTURE0_ANIMATION_SHIFT === 1 && !isPbr(effective))
  );
}

// Whether it has the textures of the game's PBR materials
export function isPbr({ fxName, textures }: EffectiveMaterial) {
  if (fxName === undefined || !fxName.includes("/Standard")) return false;

  return "baseColorMap" in textures && "baseNormalMap" in textures;
}

// Whether it's of the land around the map, which blends two of the landscape's tiles
export function isOutland({ enabledPresets }: EffectiveMaterial) {
  return !!enabledPresets.Outland;
}

export function outlandTextures({ textures }: EffectiveMaterial) {
  return [
    [textures.outlandAlbedoBlendMap, "colorRoughness"],
    [textures.outlandNormalMap, "normal"],
    [textures.pbrLightmap, "occlusionSunlight"],
  ] satisfies [path: string, format: TextureFormat][];
}

// The texture that repeats over those that aren't PBR
export function readDetailPath({
  fxName = "",
  flags,
  textures,
}: EffectiveMaterial) {
  return fxName.includes("Detail") || flags.MATERIAL_DETAIL === 1
    ? textures.detail
    : undefined;
}

function hasPbrDetail({ flags, enabledPresets }: EffectiveMaterial) {
  return flags.PBR_DETAIL === 1 || !!enabledPresets.MeshPaint;
}

function pbrDetailTextures({ textures }: EffectiveMaterial) {
  return [
    ["detail", textures.pbrDetailColorMap, "colorRoughness"],
    ["detailNormal", textures.pbrDetailNormalMap, "normal"],
    ["detailSurface", textures.pbrDetailRoughnessAOMap, "roughnessOcclusion"],
  ] satisfies [role: TextureRole, path: string, format: TextureFormat][];
}

// What to load for one of the game's PBR materials
export function pbrTextures(effective: EffectiveMaterial) {
  const loads = pbrBaseTextures(effective);

  if (hasPbrDetail(effective)) {
    for (const [, path, format] of pbrDetailTextures(effective)) {
      loads.push([path, format]);
    }
  }

  return loads;
}

function pbrBaseTextures({ flags, textures }: EffectiveMaterial) {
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

  if (flags.PBR_DECAL === 1) {
    loads.push(
      [textures.pbrDecalColorRoughnessMap, "colorRoughness"],
      [textures.pbrDecalLightmap, "occlusionSunlight"],
    );
  } else if ("pbrLightmap" in textures) {
    loads.push([textures.pbrLightmap, "occlusionSunlight"]);
  } else if ("miscMap" in textures) {
    loads.push([textures.miscMap, "miscellaneousOcclusion"]);
  }

  if (flags.EMISSIVE_COLOR === 1) {
    loads.push([textures.miscMap, "miscellaneousEmission"]);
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

function setPbrDetail(
  document: Document,
  material: Material,
  effective: EffectiveMaterial,
  textures: TextureLoader,
) {
  const { properties, enabledPresets } = effective;
  const detail: Partial<MapMaterialExtras> = {
    detailScale: readFloats(properties.pbrDetailTileCoordScale, 2) ?? [1, 1],
  };

  if (enabledPresets.MeshPaint) {
    detail.detailPaint = {
      colorFactor: readFloats(properties.detailColorFactor, 4) ?? [1, 1, 1, 1],
      contrast: readFloat(properties.MeshPaintBlendContrast, 0),
      normalOffset: readFloat(properties.MeshPaintNormalOffset, 0),
    };
  }

  for (const [role, path, format] of pbrDetailTextures(effective)) {
    const texture = textures.get(path, format) ?? null;

    if (texture === null) throw new Error(`Missing ${format} texture ${path}`);

    setTextureSlot(document, material, role, texture);
  }

  material.setExtras({ ...material.getExtras(), ...detail });
}

// glTF keeps how strong emission is apart from its color, which ends at 1
function setEmission(
  document: Document,
  material: Material,
  { properties }: EffectiveMaterial,
  texture: Texture,
) {
  const [red, green, blue] = readFloats(properties.emissiveColor, 3) ?? [
    1, 1, 1,
  ];
  const strength = Math.max(red, green, blue, 1);
  const extension = document
    .createExtension(KHRMaterialsEmissiveStrength)
    .createEmissiveStrength()
    .setEmissiveStrength(strength);

  material
    .setEmissiveTexture(texture)
    .setEmissiveFactor([red / strength, green / strength, blue / strength])
    .setExtension("KHR_materials_emissive_strength", extension);
}

// Ports the inputs of pbr-fp.sl. three has a single occlusion map where the game
// multiplies two, so what's baked for the place wins over the material's own.
// TODO: port EMISSIVE_ALBEDO
export function createPbrMaterial(
  document: Document,
  effective: EffectiveMaterial,
  textures: TextureLoader,
  isTree: boolean,
) {
  const { flags, properties } = effective;
  const isDecal = flags.PBR_DECAL === 1;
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
    decal: isDecal,
    lightmap: isDecal || "pbrLightmap" in effective.textures,
  });

  if (flags.TEXTURE0_ANIMATION_SHIFT === 1) {
    material.setExtras({
      ...material.getExtras(),

      textureShiftPerSecond: readFloats(properties.tex0ShiftPerSecond, 2) ?? [
        0, 0,
      ],
    });
  }

  if (hasPbrDetail(effective)) {
    setPbrDetail(document, material, effective, textures);
  }

  for (const [path, format] of pbrBaseTextures(effective)) {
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

      case "colorRoughness": {
        setTextureSlot(document, material, "decalColorRoughness", texture);
        break;
      }

      case "miscellaneousOcclusion": {
        material.setOcclusionTexture(texture);
        break;
      }

      case "miscellaneousEmission": {
        setEmission(document, material, effective, texture);
        break;
      }

      default: {
        throw new Error(`PBR materials have no ${format} texture`);
      }
    }
  }

  return material;
}

// Ports the inputs of pbr-fp.sl's OUTLAND_TILEMASK
export function createOutlandMaterial(
  document: Document,
  effective: EffectiveMaterial,
  textures: TextureLoader,
  tiles: TileLoader,
) {
  const { properties } = effective;
  const [roughness] = readFloats(properties.roughnessMetallicFactor, 2) ?? [
    1, 1,
  ];
  const [albedo, normal, light] = outlandTextures(effective).map(
    ([path, format]) => {
      const texture = textures.get(path, format) ?? null;

      if (texture === null)
        throw new Error(`Missing ${format} texture ${path}`);

      return texture;
    },
  );

  const material = createBaseMaterial(document, effective, false)
    .setRoughnessFactor(roughness)
    .setNormalTexture(normal)
    .setNormalScale(readFloat(properties.outlandGlobalNormalScale, 1))
    .setOcclusionTexture(light);

  material.getOcclusionTextureInfo()!.setTexCoord(LIGHTMAP_TEXTURE_COORDINATE);
  material.setExtras({
    ...material.getExtras(),

    pbr: true,
    lightmap: true,
    outland: {
      layers: [
        readFloat(properties.outlandBaseLayerIndex, 0),
        readFloat(properties.outlandAdditionalLayerIndex, 1),
      ],
      tileScales: [
        readFloat(properties.outlandBaseTileScale, 1),
        readFloat(properties.outlandAdditionalTileScale, 1),
      ],
      normalScales: [
        readFloat(properties.outlandBaseNormalScale, 1),
        readFloat(properties.outlandAdditionalNormalScale, 1),
      ],
    },
  });
  setTextureSlot(document, material, "outlandAlbedo", albedo);
  setTileSlots(document, material, tiles.get(effective));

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
// TODO: port inGlossiness and texture0Shift
export function createAlbedoMaterial(
  document: Document,
  effective: EffectiveMaterial,
  textures: TextureLoader,
  reflections: ReflectionLoader,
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

  if ((isTree && !isTreePicture(effective)) || isLit(effective)) {
    return material;
  }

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

  const detail = textures.get(readDetailPath(effective), "rgb") ?? null;

  if (detail !== null) {
    setTextureSlot(document, material, "detail", detail);
    material.setExtras({
      ...material.getExtras(),

      detailScale: readFloats(effective.properties.detailTileCoordScale, 2) ?? [
        1, 1,
      ],
    });
  }

  if (isReflective(effective)) {
    const mask = textures.get(effective.textures.envReflectionMask, "rgb")!;
    const reflection = reflections.get(effective);

    setTextureSlot(document, material, "reflectionMask", mask);
    setTextureSlot(document, material, "reflection", reflection);
    material.setExtras({
      ...material.getExtras(),

      reflectivity: readFloat(effective.properties.reflectionLerpEnvMap, 0.5),
    });
  }

  return material;
}
