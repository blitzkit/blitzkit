import {
  ColorUtils,
  Document,
  Material,
  type vec3,
} from "@gltf-transform/core";
import { isEqual, times } from "lodash-es";
import { dirname } from "path/posix";
import { DEFAULT_GLOSSINESS } from "../config/blinnPhong";
import { BLITZKIT_MATERIALS_CAMOUFLAGE_EXTENSION } from "../config/gltfExtensions";
import {
  bufferToBigInt,
  type ConfigArchive,
  type DataNode,
  type SC2,
  type Textures,
} from "../streams";
import { BlitzkitMaterialsCamouflageExtension } from "./camouflages/extension";
import type { ModelTextures } from "./modelTextures";

interface TextureMaps {
  baseColor: string;
  occlusion: string | null;
  roughnessMetallic: string | null;
  normal: string | null;
  camouflageMask: string | null;
}

// The textures a node's material is made from, or null if it has none or the
// config doesn't change them
function selectTextures(node: DataNode, config?: string) {
  if (config === undefined) {
    if (node.textures !== undefined) return node.textures;
    if (node.configCount === undefined) return null;

    return node.configArchive_0.textures ?? null;
  }

  if (node.configCount === undefined) return null;

  const archive = times(
    node.configCount,
    (index) => node[`configArchive_${index}`],
  ).find(({ configName }) => configName === config);

  if (
    archive === undefined ||
    archive.textures === undefined ||
    isEqual(archive.textures, node.configArchive_0.textures)
  ) {
    return null;
  }

  return archive.textures;
}

// The path of every texture that a material of the model at `path` needs
function listTextureMaps(textures: Textures, path: string) {
  const folder = dirname(path);
  const maps: TextureMaps = {
    baseColor: `${folder}/${textures.baseColorMap ?? textures.albedo}`,
    occlusion: null,
    roughnessMetallic: null,
    normal: null,
    camouflageMask: null,
  };
  const normal = textures.baseNormalMap ?? textures.normalmap;
  let camouflageMask = textures.decalmask;

  // TODO: port what the game samples for a PBR material without a maskMap
  if (camouflageMask !== undefined && textures.baseColorMap !== undefined) {
    camouflageMask = textures.maskMap;
  }

  if (textures.miscMap !== undefined) {
    maps.occlusion = `${folder}/${textures.miscMap}`;
  }

  if (textures.baseRMMap !== undefined) {
    maps.roughnessMetallic = `${folder}/${textures.baseRMMap}`;
  }

  if (normal !== undefined) maps.normal = `${folder}/${normal}`;

  if (camouflageMask !== undefined) {
    maps.camouflageMask = `${folder}/${camouflageMask}`;
  }

  return maps;
}

// Every texture that `extractMaterials` reads
export function listMaterialTextures(
  sc2: SC2,
  path: string,
  config: string | undefined,
  takesCamouflages: boolean,
) {
  const paths = new Set<string>();

  for (const node of sc2["#dataNodes"]) {
    if (node.parentMaterialKey !== undefined) continue;

    const textures = selectTextures(node, config);

    if (textures === null) continue;

    const maps = listTextureMaps(textures, path);

    if (!takesCamouflages) maps.camouflageMask = null;

    for (const map of Object.values(maps)) {
      if (map !== null) paths.add(map);
    }
  }

  return paths;
}

export async function extractMaterials(
  document: Document,
  sc2: SC2,
  modelTextures: ModelTextures,
  path: string,
  config?: string,
  // only a tank's own model takes camouflages
  scaleFactors?: Map<bigint, number>,
) {
  const materials = new Map<bigint, Material | bigint | undefined>();

  for (const node of sc2["#dataNodes"]) {
    const id = bufferToBigInt(node["#id"]);

    if (node.parentMaterialKey !== undefined) {
      /**
       * material depends on a parent and doesn't seem to have any
       * properties so we just point it to the parent
       */
      materials.set(id, node.parentMaterialKey);
      continue;
    }

    const textures = selectTextures(node, config);

    if (textures === null) continue;

    const maps = listTextureMaps(textures, path);
    const material = document.createMaterial(node.materialName);

    const baseColor = await modelTextures.baseColor(maps.baseColor);
    material.setBaseColorTexture(
      document
        .createTexture(node.materialName)
        .setMimeType("image/webp")
        .setImage(baseColor),
    );

    let defaultConfigArchive: ConfigArchive | undefined = undefined;

    if (node.configCount) {
      const names = times(
        node.configCount,
        (index) => node[`configArchive_${index}`],
      );

      defaultConfigArchive = names.find(
        (archive) => archive.configName === "Default",
      );
      defaultConfigArchive ??= node.configArchive_0;
    }

    const customCullMode =
      node.customCullMode ?? defaultConfigArchive?.customCullMode;

    if (customCullMode === 0) {
      material.setDoubleSided(true);
    } else if (customCullMode !== undefined) {
      material.setDoubleSided(false);
    }

    const enabledPresets =
      node.enabledPresets ?? defaultConfigArchive?.enabledPresets;
    const properties = node.properties ?? defaultConfigArchive?.properties;
    const fxName = node.fxName ?? defaultConfigArchive?.fxName;

    if (enabledPresets?.AlphaTest && properties?.alphatestThreshold) {
      const { alphatestThreshold } = properties;
      const alphaCutoff =
        alphatestThreshold.byteLength < 4
          ? 0.5
          : readFloatProperty(alphatestThreshold);

      material.setAlphaMode("MASK").setAlphaCutoff(alphaCutoff);
    }

    const flags = node.flags ?? defaultConfigArchive?.flags;
    const flatColor: vec3 = [1, 1, 1];

    if (flags?.FLATCOLOR === 1 && properties?.flatColor !== undefined) {
      ColorUtils.convertSRGBToLinear(
        readFloatProperties(properties.flatColor, 4).slice(0, 3) as vec3,
        flatColor,
      );
    }

    if (enabledPresets?.AlphaBlend || enabledPresets?.AlphaBlendAdditive) {
      material.setAlphaMode("BLEND");
    }

    if (enabledPresets?.AlphaBlendAdditive) {
      // gltf has no additive blending so the viewer applies it
      material.setExtras({ blending: "additive" });
    }

    if (fxName?.endsWith("/Textured.material")) {
      // unlit in game, emissive so the viewer can fade it with the lights
      material
        .setEmissiveTexture(material.getBaseColorTexture())
        .setEmissiveFactor(flatColor)
        .setBaseColorFactor([0, 0, 0, 1]);
    } else if (textures.baseColorMap === undefined) {
      // lit-materials-fp.sl tints with it, pbr-fp.sl never reads it
      material.setBaseColorFactor([...flatColor, 1]);
    }

    if (maps.occlusion !== null) {
      material.setOcclusionTexture(
        document
          .createTexture(node.materialName)
          .setMimeType("image/webp")
          .setImage(await modelTextures.occlusion(maps.occlusion)),
      );
    }

    if (maps.roughnessMetallic !== null) {
      material.setMetallicRoughnessTexture(
        document
          .createTexture(node.materialName)
          .setMimeType("image/webp")
          .setImage(
            await modelTextures.roughnessMetallic(maps.roughnessMetallic),
          ),
      );
    }

    if (textures.baseColorMap === undefined) {
      let glossiness = DEFAULT_GLOSSINESS;

      if (properties !== undefined && "inGlossiness" in properties) {
        glossiness = readFloatProperty(properties.inGlossiness);
      }

      const roughness = await modelTextures.glossinessRoughness(
        maps.baseColor,
        glossiness,
      );

      // BlinnPhongAllQualities.material never defines DIELECTRIC, so the game
      // takes Fresnel from metalFresnelReflectance (0.5 by default), far above
      // the 0.04 of a glTF non-metal
      // TODO: port metalFresnelReflectance and inSpecularity
      material
        .setMetallicFactor(0)
        .setMetallicRoughnessTexture(
          document
            .createTexture(node.materialName)
            .setMimeType("image/webp")
            .setImage(roughness),
        );
    }

    if (maps.normal !== null) {
      const isBase = textures.baseNormalMap !== undefined;
      const properties = node.properties ?? defaultConfigArchive?.properties;

      material.setNormalTexture(
        document
          .createTexture(node.materialName)
          .setMimeType("image/webp")
          .setImage(await modelTextures.normal(maps.normal, isBase)),
      );

      if (properties?.normalScale !== undefined) {
        material.setNormalScale(readFloatProperty(properties.normalScale));
      }
    }

    if (scaleFactors !== undefined && maps.camouflageMask !== null) {
      const pbr = textures.baseColorMap !== undefined;
      const mask = await modelTextures.camouflageMask(maps.camouflageMask, pbr);
      // CamouflageSettingsComponent::GetScaleFactorForMaterial
      const scaleFactor = scaleFactors.has(id) ? scaleFactors.get(id)! : 1;
      const camouflage = document
        .createExtension(BlitzkitMaterialsCamouflageExtension)
        .createBlitzkitCamouflage()
        .setPbr(pbr)
        .setScaleFactor(scaleFactor)
        .setMaskTexture(
          document
            .createTexture(node.materialName)
            .setMimeType("image/webp")
            .setImage(mask),
        );

      material.setExtension(
        BLITZKIT_MATERIALS_CAMOUFLAGE_EXTENSION,
        camouflage,
      );
    }

    materials.set(id, material);
  }

  // replace children materials with parents
  materials.forEach((material, id) => {
    if (typeof material !== "bigint") return;

    let resolvedMaterial: Material | bigint | undefined = material;

    while (typeof resolvedMaterial === "bigint") {
      const linkedParentMaterial = materials.get(resolvedMaterial);

      resolvedMaterial = linkedParentMaterial;
    }

    materials.set(id, resolvedMaterial);
  });

  return materials;
}

// a property's value is a float at the end of its buffer
function readFloatProperty(property: ArrayBuffer) {
  return readFloatProperties(property, 1)[0];
}

function readFloatProperties(property: ArrayBuffer, count: number) {
  const view = new DataView(property);
  const start = view.byteLength - 4 * count;

  return times(count, (index) => view.getFloat32(start + 4 * index, true));
}
