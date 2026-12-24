import {
  bufferToBigInt,
  DdsReadStream,
  parseHierarchies,
  PvrReadStream,
  Sc2ReadStream,
  ScgReadStream,
  toUniqueId,
  type ConfigArchive,
  type ComponentOf,
  type SC2,
  type TankParameters,
  type Textures,
  type VehicleDefinitionList,
} from "@blitzkit/core";
import type { AbstractVFS } from "@blitzkit/vfs";
import { Document, Material, Node, NodeIO, Scene } from "@gltf-transform/core";
import {
  ALL_EXTENSIONS,
  KHRTextureTransform,
} from "@gltf-transform/extensions";
import { dedup, prune } from "@gltf-transform/functions";
import type { APIContext } from "astro";
import { isEqual, times, uniq } from "lodash-es";
import { dirname } from "path";
import sharp from "sharp";
import {
  DEFAULT_GLOSSINESS,
  GLOSS_POWER_BASE,
} from "../../../config/blinnPhong";
import { IMAGE_QUALITY } from "../../../config/images";
import { MATERIAL_EFFECTS_EXTENSION } from "../../../config/materialEffects";
import { MaterialEffectsExtension } from "../../../three/materialEffects/extension";
import {
  listEffectMaps,
  mapEffectMaps,
} from "../../../three/materialEffects/maps";
import {
  readAlbedoScale,
  readMaterialEffects,
  type MaterialSource,
} from "../../../three/materialEffects/read";
import { ParticleEffectExtension } from "../../../three/particles/extension";
import { addParticleEffect } from "../../../three/particles/gltf";
import {
  particleEmitters,
  readParticleEffect,
} from "../../../three/particles/read";
import { polyfillAttributes } from "../../../core/blitzkit/polyfillAttributes";
import { readFloatProperties } from "../../../core/blitzkit/readFloatProperties";
import {
  loadHierarchyMotions,
  Sc2ComponentHandler,
} from "../../../core/blitzkit/sc2Components";
import { partGarage } from "../../../core/blitzkit/switcherStates";
import { vfs } from "../../../core/blitzkit/vfs";

export { getStaticPaths } from "./_index";

/**
 * TODO: cook into a content-addressed R2 cache keyed by input hash so models are stored once across game versions, see docs/technical/model-cache.md
 *
 * - Hashing: `@noble/hashes` or `hash-wasm` (BLAKE3), or Bun's SHA-256.
 * - R2: Bun's built-in `S3Client` (`exists`, `write`, `list`).
 * - `Digest` and `ActionResult`: protobuf messages in `packages/protos`.
 */

export async function GET({ props }: APIContext<{ id: number }>) {
  const nodeIO = new NodeIO().registerExtensions([
    ...ALL_EXTENSIONS,
    MaterialEffectsExtension,
    ParticleEffectExtension,
  ]);
  const nations = await vfs
    .dir(`Data/XML/item_defs/vehicles`)
    .then((files) => files.filter((nation) => nation !== "common"));

  for (const nationIndex in nations) {
    const nation = nations[nationIndex];
    const tanks = await vfs.xml<{ root: VehicleDefinitionList }>(
      `Data/XML/item_defs/vehicles/${nation}/list.xml`,
    );
    const entries = Object.entries(tanks.root);

    for (const [tankKey, tank] of entries) {
      if (tankKey.includes("tutorial_bot")) continue;

      const id = toUniqueId(nation, tank.id);

      if (id !== props.id) continue;

      const parameters = await vfs.yaml<TankParameters>(
        `Data/3d/Tanks/Parameters/${nation}/${tankKey}.yaml`,
      );
      const model = await extractModel(
        vfs,
        `Data/3d/${parameters.resourcesPath.blitzModelPath.replace(/\.sc2$/, "")}`,
      );
      const bytes = await nodeIO.writeBinary(model);

      return new Response(bytes);
    }
  }
}

const ERROR_ON_UNKNOWN_COMPONENT = false;

const omitMeshNames = {
  start: [
    "chassis_chassis_",
    "chassis_track_crash_",
    "HP_",
    // mastery marks a new tank doesn't have yet
    "custom_gun_marks_",
  ],
  end: ["_POINT"],
};

/**
 * seconds an effect keeps spawning for; whatever starts it replaces the
 * effect's own repeats, and the game counts them unsigned, so 0 or less never
 * runs out
 */
function effectDuration(
  effect: ComponentOf<"ParticleEffectComponent">,
  repeats: number,
) {
  return repeats > 0 ? repeats * effect["pe.effectDuration"] : undefined;
}

export async function extractModel(
  vfs: AbstractVFS,
  path: string,
  isPart = false,
  preset?: string,
) {
  const sc2Path = `${path}.sc2`;
  const scgPath = `${path}.scg`;
  const sc2 = new Sc2ReadStream(
    (await vfs.file(sc2Path)).buffer as ArrayBuffer,
  ).sc2();
  const scg = new ScgReadStream(
    (await vfs.file(scgPath)).buffer as ArrayBuffer,
  ).scg();
  const document = new Document();
  const scene = document.createScene();
  const buffer = document.createBuffer();
  const materials = await extractMaterials(document, sc2, path);
  const garage = isPart ? partGarage(sc2, preset) : undefined;
  const handler = new Sc2ComponentHandler({
    document,
    buffer,
    scg,
    render: { kind: "visual", materials },
    skeleton: isPart
      ? { motions: await loadHierarchyMotions(vfs, path, sc2), garage }
      : undefined,
    strict: ERROR_ON_UNKNOWN_COMPONENT,
  });

  parseHierarchies<Scene | Node>(
    sc2["#hierarchy"],
    scene,
    (hierarchy, components, parent) => {
      if (
        omitMeshNames.start.some((omit) => hierarchy.name.startsWith(omit)) ||
        omitMeshNames.end.some((omit) => hierarchy.name.endsWith(omit))
      )
        return;

      const node = document.createNode(hierarchy.name);

      handler.handle(hierarchy, components, node);
      parent.addChild(node);

      return node;
    },
  );

  handler.resolveJointBindings();

  const emitters = particleEmitters(sc2);

  for (const [node, effect, repeats] of handler.particleEffects) {
    const read = readParticleEffect(effect, emitters, true);

    if (read.length === 0) continue;

    await addParticleEffect(document, vfs, node, {
      delay: 0,
      duration: effectDuration(effect, repeats),
      emitters: read,
    });
  }

  scene.addChild(document.createNode("test"));

  await document.transform(prune({ keepAttributes: true }), dedup());

  // parts aren't batched so their bones can animate
  if (!isPart) polyfillAttributes(document, buffer);

  return document;
}

export async function extractMaterials(
  document: Document,
  sc2: SC2,
  path: string,
  config?: string,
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

    let textures: Textures | undefined = undefined;
    let presetArchive: ConfigArchive | undefined = undefined;

    if (config !== undefined) {
      if (typeof node.configCount !== "number") continue;

      const archive = times(
        node.configCount,
        (index) => node[`configArchive_${index}`],
      ).find((archive) => archive.configName === config);

      if (
        !archive ||
        isEqual(archive.textures, node.configArchive_0.textures)
      ) {
        continue;
      }

      textures = archive.textures;
      presetArchive = archive;
    } else if (node.textures) {
      textures = node.textures;
    } else if (typeof node.configCount === "number") {
      textures = node.configArchive_0.textures;
    }

    const material = document.createMaterial(node.materialName);

    if (textures) {
      const baseColor = await readBaseColor(
        `${dirname(path)}/${textures.baseColorMap ?? textures.albedo}`,
      );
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

      if (
        node.enabledPresets?.AlphaTest &&
        node.properties?.alphatestThreshold
      ) {
        const { alphatestThreshold } = node.properties;
        const alphaCutoff =
          alphatestThreshold.byteLength < 4
            ? 0.5
            : readFloatProperty(alphatestThreshold);

        material.setAlphaMode("MASK").setAlphaCutoff(alphaCutoff);
      }

      if (node.configCount) {
        for (
          let configIndex = 0;
          configIndex < node.configCount;
          configIndex++
        ) {
          const archive = node[`configArchive_${configIndex}`];

          if (
            archive.configName !== "Default" ||
            !archive.enabledPresets?.AlphaTest ||
            !archive.properties?.alphatestThreshold
          ) {
            continue;
          }

          const { alphatestThreshold } = archive.properties;
          const alphaCutoff =
            alphatestThreshold.byteLength < 4
              ? 0.5
              : readFloatProperty(alphatestThreshold);

          material.setAlphaMode("MASK").setAlphaCutoff(alphaCutoff);
        }
      }

      const enabledPresets =
        node.enabledPresets ?? defaultConfigArchive?.enabledPresets;
      const fxName = node.fxName ?? defaultConfigArchive?.fxName;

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
          .setEmissiveFactor([1, 1, 1])
          .setBaseColorFactor([0, 0, 0, 1]);
      }

      if (textures.miscMap) {
        material.setOcclusionTexture(
          document
            .createTexture(node.materialName)
            .setMimeType("image/webp")
            .setImage(
              await readChannel(`${dirname(path)}/${textures.miscMap}`, 3),
            ),
        );
      }

      if (textures.baseRMMap) {
        material.setMetallicRoughnessTexture(
          document
            .createTexture(node.materialName)
            .setMimeType("image/webp")
            .setImage(
              await readRoughnessMetallic(
                `${dirname(path)}/${textures.baseRMMap}`,
              ),
            ),
        );
      }

      if (textures.baseColorMap === undefined) {
        const properties = node.properties ?? defaultConfigArchive?.properties;
        let glossiness = DEFAULT_GLOSSINESS;

        if (properties !== undefined && "inGlossiness" in properties) {
          glossiness = readFloatProperty(properties.inGlossiness);
        }

        const albedoPath = `${dirname(path)}/${textures.albedo}`;

        // lit-materials-fp.sl's BlinnPhong raises NdotH to 5000 ^ (inGlossiness *
        // albedo.a), which GGX matches at an alpha of sqrt(2 / (power + 2)), the
        // square of three's roughness
        const roughness = await cachedImage(
          `glossinessRoughness:${glossiness}:${albedoPath}`,
          async () => {
            const raw = await readTexture(albedoPath);
            const { width, height } = raw;
            const pixelCount = width * height;

            const alpha = await sharp(raw.data, { raw })
              .ensureAlpha()
              .extractChannel(3)
              .raw()
              .toBuffer();
            const glossinessPerLevel = glossiness / 255;
            const levels = times(2 ** 8, (value) => {
              const power = GLOSS_POWER_BASE ** (glossinessPerLevel * value);

              return Math.round(255 * (2 / (power + 2)) ** 0.25);
            });
            const combined = Buffer.alloc(pixelCount * 3);

            for (let index = 0; index < pixelCount; index++) {
              combined[index * 3 + 1] = levels[alpha[index]];
            }

            const image = await sharp(combined, {
              raw: { width, height, channels: 3 },
            })
              .webp({ quality: IMAGE_QUALITY })
              .toBuffer();

            return image;
          },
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

      if (textures.baseNormalMap ?? textures.normalmap) {
        const isBase = textures.baseNormalMap !== undefined;

        material.setNormalTexture(
          document
            .createTexture(node.materialName)
            .setMimeType("image/webp")
            .setImage(
              await readNormal(
                `${dirname(path)}/${
                  textures.baseNormalMap ?? textures.normalmap
                }`,
                isBase,
              ),
            ),
        );
      }

      const archive = presetArchive ?? defaultConfigArchive;

      await addMaterialEffects(document, material, dirname(path), {
        enabledPresets,
        flags: {
          ...archive?.flags,
          ...node.flags,
        },
        fxName,
        properties: node.properties ?? archive?.properties,
        textures,
      });

      materials.set(id, material);
    }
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

async function addMaterialEffects(
  document: Document,
  material: Material,
  directory: string,
  source: MaterialSource,
) {
  const effects = readMaterialEffects(source);
  const scale = readAlbedoScale(source);

  if (scale !== undefined) {
    const transform = document
      .createExtension(KHRTextureTransform)
      .createTransform()
      .setScale([...scale])
      .setOffset([(1 - scale[0]) / 2, (1 - scale[1]) / 2]);

    for (const info of [
      material.getBaseColorTextureInfo(),
      material.getEmissiveTextureInfo(),
    ]) {
      info?.setExtension(KHRTextureTransform.EXTENSION_NAME, transform);
    }
  }

  if (effects === undefined) return;

  const paths = uniq(listEffectMaps(effects));
  const materialEffects = document
    .createExtension(MaterialEffectsExtension)
    .createMaterialEffects()
    .setEffects(mapEffectMaps(effects, (path) => paths.indexOf(path)));

  if (
    effects.reflection !== undefined &&
    effects.reflection.mask === undefined
  ) {
    // only so the viewer fades the reflection with the lights
    material
      .setEmissiveTexture(material.getBaseColorTexture())
      .setEmissiveFactor([1, 1, 1]);
  }

  for (const path of paths) {
    const imagePath = `${directory}/${path}`;
    let image: Buffer;

    if (path === effects.reflection?.cubemap) {
      image = await readCubemap(imagePath);
    } else {
      image = await readChannel(imagePath, 0);
    }

    materialEffects.addTexture(
      document.createTexture(path).setMimeType("image/webp").setImage(image),
    );
  }

  material.setExtension(MATERIAL_EFFECTS_EXTENSION, materialEffects);
}

/**
 * the last few textures made, as a camouflage's parts share one atlas and a
 * tank's camouflages build one after another; it's capped so the build doesn't
 * keep every texture it ever made
 */
const IMAGE_CACHE_SIZE = 64;
const images = new Map<string, Promise<Buffer>>();

function cachedImage(key: string, read: () => Promise<Buffer>) {
  let image = images.get(key);

  if (!image) {
    image = read();
    images.set(key, image);

    if (images.size > IMAGE_CACHE_SIZE) {
      images.delete(images.keys().next().value!);
    }
  }

  return image;
}

function readBaseColor(path: string) {
  return cachedImage(`baseColor:${path}`, async () => {
    const raw = await readTexture(path);
    const image = await sharp(raw.data, { raw })
      .webp({ quality: IMAGE_QUALITY })
      .toBuffer();

    return image;
  });
}

// a property's value is a float at the end of its buffer
function readFloatProperty(property: ArrayBuffer) {
  const [value] = readFloatProperties(property, 1);

  return value;
}

function readChannel(path: string, channel: 0 | 3) {
  return cachedImage(`channel:${channel}:${path}`, async () => {
    const raw = await readTexture(path);

    const image = await sharp(raw.data, { raw })
      .extractChannel(channel)
      .webp({ quality: IMAGE_QUALITY })
      .toBuffer();

    return image;
  });
}

// the faces side by side
function readCubemap(path: string) {
  return cachedImage(`cubemap:${path}`, async () => {
    const file = await vfs.file(path.replace(".tex", ".dx11.dds"));
    const faces = new DdsReadStream(file.buffer as ArrayBuffer).cubemap();
    const [{ width, height, channels }] = faces;

    const image = await sharp({
      create: {
        width: faces.length * width,
        height,
        channels: 3,
        background: "black",
      },
    })
      .composite(
        faces.map(({ data }, index) => ({
          input: data,
          raw: { width, height, channels },
          left: index * width,
          top: 0,
        })),
      )
      .webp({ quality: IMAGE_QUALITY })
      .toBuffer();

    return image;
  });
}

function readRoughnessMetallic(path: string) {
  return cachedImage(`roughnessMetallic:${path}`, async () => {
    const raw = await readTexture(path);
    const blitz = sharp(raw.data, { raw });
    const metallicness = await blitz?.extractChannel(1).raw().toBuffer();
    const roughness = await blitz?.extractChannel(3).raw().toBuffer();

    const combined = Buffer.alloc(raw.width * raw.height * 3);

    for (let i = 0; i < raw.width * raw.height; i++) {
      combined[i * 3 + 1] = roughness[i];
      combined[i * 3 + 2] = metallicness[i];
    }

    const image = await sharp(combined, {
      raw: { width: raw.width, height: raw.height, channels: 3 },
    })
      .webp({ quality: IMAGE_QUALITY })
      .toBuffer();

    return image;
  });
}

function readNormal(path: string, isBase: boolean) {
  return cachedImage(`normal:${isBase}:${path}`, async () => {
    const raw = await readTexture(path);

    if (!isBase) {
      return await sharp(raw.data, { raw })
        .removeAlpha()
        .jpeg({ quality: IMAGE_QUALITY })
        .toBuffer();
    }

    const bytes = 4 * raw.width * raw.height;

    for (let index = 0; index < bytes; index += 4) {
      /**
       * Red is always 255 and blue is always 0. Only alpha and green contain
       * any sort of information.
       */
      let x = raw.data[index + 3] * (2 / 255) - 1;
      let y = raw.data[index + 1] * (2 / 255) - 1;
      let z = Math.sqrt(Math.max(0, 1 - x ** 2 - y ** 2));

      raw.data[index] = Math.round((x + 1) * (255 / 2));
      raw.data[index + 1] = Math.round((y + 1) * (255 / 2));
      raw.data[index + 2] = Math.round((z + 1) * (255 / 2));
      raw.data[index + 3] = 255;
    }

    return await sharp(raw.data, { raw })
      .webp({ quality: IMAGE_QUALITY })
      .toBuffer();
  });
}

async function readTexture(path: string) {
  const ddsTexturePath = path.replace(".tex", ".dx11.dds");
  const isDds = await vfs.resolve(ddsTexturePath);
  const resolvedTexturePath = isDds
    ? ddsTexturePath
    : ddsTexturePath.replace(".dds", ".pvr");
  const file = await vfs.file(resolvedTexturePath);

  const raw = isDds
    ? await new DdsReadStream(file.buffer as ArrayBuffer).dds()
    : new PvrReadStream(file.buffer as ArrayBuffer).pvr();

  return raw;
}
