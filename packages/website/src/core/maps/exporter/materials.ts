import type { Material } from "@gltf-transform/core";
import { times } from "lodash-es";
import type { MapMaterialExtras } from "../extras";
import type { DataNode, MapContext } from "./context";
import { readMaterialFog } from "./fog";
import { isReflective, type ReflectionLoader } from "./reflections";
import {
  createAlbedoMaterial,
  createOutlandMaterial,
  createPbrMaterial,
  isOutland,
  isPbr,
  isPorted,
  outlandTextures,
  pbrTextures,
  readBakedLight,
  readDetailPath,
} from "./standardMaterials";
import { setTextureSlot, type TextureLoader } from "./textures";
import type { TileLoader } from "./tileTextures";

const LIGHTMAP_TRANSFORM_PROPERTIES = new Set([
  "uvOffset",
  "uvScale",
  "pbrUvOffset",
  "pbrUvScale",
]);

export interface EffectiveMaterial {
  fxName?: string;
  materialName?: string;
  flags: Record<string, number>;
  properties: Record<string, ArrayBuffer>;
  textures: Record<string, string>;
  enabledPresets: Record<string, unknown>;
  customCullMode?: number;
}

export enum MapObjectKind {
  Scenery,
  Tree,
  // Turns to the camera as a whole
  Billboard,
}

export interface ResolvedMaterial {
  material: Material;
  effective: EffectiveMaterial;
}

export function readFloats(buffer: ArrayBuffer | undefined, count: number) {
  if (!buffer || buffer.byteLength < count * 4) return undefined;

  const view = new DataView(buffer);

  return times(count, (index) =>
    view.getFloat32(view.byteLength - (count - index) * 4, true),
  );
}

export function readFloat(buffer: ArrayBuffer | undefined, fallback: number) {
  return readFloats(buffer, 1)?.[0] ?? fallback;
}

export function effectiveMaterial(
  node: DataNode | undefined,
  nodes: Map<bigint, DataNode>,
) {
  const chain: DataNode[] = [];
  let current = node;

  while (current) {
    chain.unshift({ ...current, ...current.configArchive_0 });
    current =
      current.parentMaterialKey === undefined
        ? undefined
        : nodes.get(current.parentMaterialKey);
  }

  return chain.reduce<EffectiveMaterial>(
    (merged, link) => ({
      fxName: link.fxName ?? merged.fxName,
      materialName: merged.materialName ?? link.materialName,
      flags: { ...merged.flags, ...link.flags },
      properties: { ...merged.properties, ...link.properties },
      textures: { ...merged.textures, ...link.textures },
      enabledPresets: { ...merged.enabledPresets, ...link.enabledPresets },
      customCullMode: link.customCullMode ?? merged.customCullMode,
    }),
    { flags: {}, properties: {}, textures: {}, enabledPresets: {} },
  );
}

// What the material is, wherever it is. Where its part of the lightmap is goes into
// the geometry.
function contentKey({
  fxName,
  flags,
  properties,
  textures,
  enabledPresets,
  customCullMode,
}: EffectiveMaterial) {
  const values = Object.entries(properties)
    .filter(([name]) => !LIGHTMAP_TRANSFORM_PROPERTIES.has(name))
    .map(([name, value]) => [name, Buffer.from(value).toString("hex")]);

  return JSON.stringify([
    fxName,
    flags,
    values,
    textures,
    enabledPresets,
    customCullMode,
  ]);
}

function isWater(effective: EffectiveMaterial) {
  return (effective.fxName ?? "").includes("Water");
}

export function createMaterialResolver(
  context: MapContext,
  materialNodes: Map<bigint, DataNode>,
  textures: TextureLoader,
  tiles: TileLoader,
  reflections: ReflectionLoader,
) {
  const { document } = context;
  const materials = new Map<string, Material>();
  let collisionMaterial: Material | undefined;

  async function preloadOutland(effective: EffectiveMaterial) {
    await tiles.load(effective);
    await Promise.all(
      outlandTextures(effective).map(([path, format]) =>
        textures.load(path, format),
      ),
    );

    return null;
  }

  function preload() {
    return Promise.all(
      [...materialNodes.values()].flatMap((node) => {
        const effective = effectiveMaterial(node, materialNodes);
        const { albedo, baseColorMap, flowmap, normalmap, alphamask } =
          effective.textures;
        const detailPath = readDetailPath(effective);
        const isWaterMaterial = isWater(effective);

        if (isOutland(effective)) return [preloadOutland(effective)];

        if (isPbr(effective)) {
          return pbrTextures(effective).map(([path, format]) =>
            textures.load(path, format),
          );
        }

        const bakedLight = readBakedLight(effective);
        const loads = [
          (albedo ?? baseColorMap) &&
            textures.load(albedo ?? baseColorMap, "rgba"),
          bakedLight !== null &&
            textures.load(bakedLight.path, bakedLight.format),
          detailPath !== undefined && textures.load(detailPath, "rgb"),
        ];

        if (!isPorted(effective) && !isWaterMaterial) {
          if (isReflective(effective)) {
            loads.push(
              reflections.load(effective),
              textures.load(effective.textures.envReflectionMask, "rgb"),
            );
          }

          return loads.filter(Boolean);
        }

        return [
          ...loads,
          ...[
            flowmap,
            isWaterMaterial && normalmap,
            effective.enabledPresets.AlphaMask && alphamask,
          ]
            .filter((path): path is string => typeof path === "string")
            .map((path) => textures.load(path, "rgb")),
        ].filter(Boolean);
      }),
    );
  }

  function resolveWater(
    materialKey: bigint,
    effective: EffectiveMaterial,
  ): ResolvedMaterial | undefined {
    const normalmap = textures.get(effective.textures.normalmap, "rgb");

    if (!normalmap) return undefined;

    const key = `water|${materialKey}`;

    if (!materials.has(key)) {
      const { flags, properties } = effective;
      const material = document
        .createMaterial(effective.materialName)
        .setExtras({
          kind: "water",
          fog: readMaterialFog(effective),
          renderObject: flags.WATER_RENDER_OBJECT === 1,
          normal0Scale: readFloat(properties.normal0Scale, 1),
          normal1Scale: readFloat(properties.normal1Scale, 1),
          normal0ShiftPerSecond: readFloats(
            properties.normal0ShiftPerSecond,
            2,
          ) ?? [0, 0],
          normal1ShiftPerSecond: readFloats(
            properties.normal1ShiftPerSecond,
            2,
          ) ?? [0, 0],
          texCoordTransform: readFloats(properties.texCoordTransform0, 4) ?? [
            1, 0, 0, 1,
          ],
          tangent: readFloats(properties.inputTangent, 3) ?? [1, 0, 0],
          fresnelBias: readFloat(properties.fresnelBias, 0),
          fresnelPower: readFloat(properties.fresnelPow, 0),
          reflectionTint: readFloats(properties.reflectionTintColor, 3) ?? [
            1, 1, 1,
          ],
          reflectionDistortion: readFloat(properties.reflectionDistortion, 0),
          distortionFallSquareDist: readFloat(
            properties.distortionFallSquareDist,
            1,
          ),
          refractionDistortion: readFloat(properties.refractionDistortion, 0),
          refractionTint: readFloats(properties.refractionTintColor, 3) ?? [
            1, 1, 1,
          ],
          shadowReceiver: flags.SHADOW_RECEIVER === 1,
          shadowTint: readFloats(properties.pixelLitShadowColor, 3) ?? [
            0.9, 0.9, 0.9,
          ],
          specular:
            flags.SPECULAR === 1
              ? {
                  glossiness: readFloat(properties.inGlossiness, 0.5),
                  specularity: readFloat(properties.inSpecularity, 0.5),
                }
              : undefined,
        } satisfies MapMaterialExtras);

      setTextureSlot(document, material, "waterNormal", normalmap);
      materials.set(key, material);
    }

    return { material: materials.get(key)!, effective };
  }

  function resolveStandard(
    effective: EffectiveMaterial,
    isTree: boolean,
  ): ResolvedMaterial | undefined {
    const key = `standard-${isTree}-${contentKey(effective)}`;

    if (!materials.has(key)) {
      const material = isPbr(effective)
        ? createPbrMaterial(document, effective, textures, isTree)
        : createAlbedoMaterial(
            document,
            effective,
            textures,
            reflections,
            isTree,
          );

      if (material === undefined) return undefined;

      materials.set(key, material);
    }

    return { material: materials.get(key)!, effective };
  }

  function resolveOutland(effective: EffectiveMaterial): ResolvedMaterial {
    const key = `outland-${contentKey(effective)}`;

    if (!materials.has(key)) {
      materials.set(
        key,
        createOutlandMaterial(document, effective, textures, tiles),
      );
    }

    return { material: materials.get(key)!, effective };
  }

  function resolve(
    materialKey: bigint,
    kind: MapObjectKind,
  ): ResolvedMaterial | undefined {
    const effective = effectiveMaterial(
      materialNodes.get(materialKey),
      materialNodes,
    );
    const fxName = effective.fxName ?? "";

    if (fxName.includes("ShadowVolume")) return undefined;
    if (isWater(effective)) return resolveWater(materialKey, effective);
    if (isOutland(effective)) return resolveOutland(effective);

    if (kind !== MapObjectKind.Billboard && !isPorted(effective)) {
      return resolveStandard(effective, kind === MapObjectKind.Tree);
    }

    const albedoPath =
      effective.textures.albedo ?? effective.textures.baseColorMap;
    const albedo = textures.get(albedoPath, "rgba");

    if (!albedo) return undefined;

    const { flags, properties, enabledPresets } = effective;
    const bakedLight = readBakedLight(effective);
    const detailPath = readDetailPath(effective);
    const detail = textures.get(detailPath, "rgb");
    const lightmap =
      bakedLight === null
        ? undefined
        : textures.get(bakedLight.path, bakedLight.format);
    const flowmap = enabledPresets.FlowMap
      ? textures.get(effective.textures.flowmap, "rgb")
      : undefined;
    const alphaMask = enabledPresets.AlphaMask
      ? textures.get(effective.textures.alphamask, "rgb")
      : undefined;
    const alphaTest = enabledPresets.AlphaTest
      ? flags.ALPHATESTVALUE === 1
        ? readFloat(properties.alphatestThreshold, 0)
        : 0.5
      : 0;
    const alphaStep =
      enabledPresets.AlphaBlend && flags.ALPHASTEPVALUE === 1
        ? readFloat(properties.alphaStepValue, 0.5)
        : undefined;
    const extras = {
      kind: fxName.includes("Skyobject") ? "sky" : "object",
      fog: readMaterialFog(effective),
      lightmap: !!lightmap,
      lightmapTransform: bakedLight !== null && bakedLight.transform,
      detailScale: detail
        ? (readFloats(properties.detailTileCoordScale, 2) ?? [1, 1])
        : undefined,
      flow: flowmap
        ? {
            speed: readFloat(properties.flowAnimSpeed, 0),
            offset: readFloat(properties.flowAnimOffset, 0),
          }
        : undefined,
      alphaTest,
      alphaStep,
      alphaBlend: !!enabledPresets.AlphaBlend,
      alphaMask: !!alphaMask,
      depthWrite: !enabledPresets.AlphaBlend || fxName.includes("Lightmap"),
      shadowReceiver: flags.SHADOW_RECEIVER === 1,
      blendByAngle:
        flags.BLEND_BY_ANGLE === 1
          ? {
              bounds: readFloats(properties.angleBlendBounds, 2) ?? [0, 1],
              power: readFloat(properties.angleBlendPower, 1),
              inversion: readFloat(properties.angleBlendInversion, 0),
            }
          : undefined,
      flatColor:
        flags.FLATCOLOR === 1 ? readFloats(properties.flatColor, 4) : undefined,
      flatAlbedo:
        flags.FLATALBEDO === 1
          ? readFloats(properties.flatColor, 4)
          : undefined,
      textureShift:
        flags.TEXTURE0_SHIFT_ENABLED === 1
          ? readFloats(properties.texture0Shift, 2)
          : undefined,
      textureShiftPerSecond:
        flags.TEXTURE0_ANIMATION_SHIFT === 1
          ? readFloats(properties.tex0ShiftPerSecond, 2)
          : undefined,
      doubleSided: effective.customCullMode === 0 || alphaTest > 0,
    } satisfies MapMaterialExtras;
    const key = `${albedoPath}|${bakedLight?.path}|${detailPath}|${JSON.stringify(
      extras,
    )}`;

    if (!materials.has(key)) {
      const material = document
        .createMaterial(effective.materialName)
        .setDoubleSided(extras.doubleSided)
        .setExtras(extras);

      setTextureSlot(document, material, "albedo", albedo);

      if (lightmap) {
        setTextureSlot(document, material, "lightmap", lightmap);
        material.getOcclusionTextureInfo()!.setTexCoord(1);
      }

      if (flowmap) setTextureSlot(document, material, "flowmap", flowmap);
      if (detail) setTextureSlot(document, material, "detail", detail);
      if (alphaMask) {
        setTextureSlot(document, material, "alphaMask", alphaMask);
      }

      materials.set(key, material);
    }

    return { material: materials.get(key)!, effective };
  }

  function resolveCollision(): ResolvedMaterial {
    collisionMaterial ??= document
      .createMaterial("collision")
      .setExtras({ kind: "collision" } satisfies MapMaterialExtras);

    return {
      material: collisionMaterial,
      effective: effectiveMaterial(undefined, materialNodes),
    };
  }

  return { preload, resolve, resolveCollision };
}

export type MaterialResolver = ReturnType<typeof createMaterialResolver>;
