import type { Document, Material, Texture } from "@gltf-transform/core";
import {
  KHRMaterialsClearcoat,
  type Clearcoat,
} from "@gltf-transform/extensions";
import sharp, { type Sharp } from "sharp";
import { LinearToSRGB } from "three/src/math/ColorManagement.js";
import { MAP_TEXTURE_QUALITY } from "../../../config/maps";
import {
  interleave,
  swizzledChannels,
  unpackNormal,
  unpackRoughnessMetallic,
} from "../../blitz/pbrTextures";
import { readTexture } from "../../blitz/readTexture";
import { TEXTURE_SLOTS, type TextureRole } from "../extras";
import type { MapContext } from "./context";

export type RawTexture = Awaited<ReturnType<typeof readTexture>>;

export type TextureFormat =
  | "rgba"
  | "rgb"
  | "rgbTimesAlpha"
  | "normal"
  // Colors, with an unrelated value in their alpha
  | "colorRoughness"
  | "roughnessMetallic"
  | "roughnessOcclusion"
  // The lightmaps of PBR materials: occlusion in red, as glTF has it, and how much
  // sun gets there in green
  | "occlusionSunlight"
  // The two channels of a miscMap
  | "miscellaneousOcclusion"
  | "miscellaneousEmission";

function convert(image: RawTexture, format: Exclude<TextureFormat, "rgba">) {
  const { width, height } = image;

  switch (format) {
    case "rgb":
      return sharp(image.data, { raw: image }).removeAlpha();

    case "colorRoughness":
      return sharp(image.data, { raw: image });

    case "rgbTimesAlpha":
      return rgbTimesAlpha(image);

    case "normal":
      return unpackNormal(image);

    case "roughnessMetallic":
      return unpackRoughnessMetallic(image);

    case "roughnessOcclusion": {
      const { x, y } = swizzledChannels(image);
      const metallic = Buffer.alloc(x.length);

      return interleave(width, height, [y, x, metallic]);
    }

    case "occlusionSunlight": {
      const { x, y } = swizzledChannels(image);
      const empty = Buffer.alloc(x.length);

      return interleave(width, height, [y, x, empty]);
    }

    case "miscellaneousOcclusion": {
      const { x } = swizzledChannels(image);

      return interleave(width, height, [x, x, x]);
    }

    case "miscellaneousEmission": {
      const { y } = swizzledChannels(image);
      // three takes emission for sRGB
      const stored = y.map((value) =>
        Math.round(255 * LinearToSRGB(value / 255)),
      );
      const channel = Buffer.from(stored);

      return interleave(width, height, [channel, channel, channel]);
    }
  }
}

function rgbTimesAlpha(image: RawTexture) {
  if (image.channels !== 4) return sharp(image.data, { raw: image });

  const { width, height } = image;
  const pixels = Buffer.alloc(width * height * 3);

  for (let index = 0; index < width * height; index++) {
    const alpha = image.data[index * 4 + 3] / 255;

    for (let channel = 0; channel < 3; channel++) {
      pixels[index * 3 + channel] = image.data[index * 4 + channel] * alpha;
    }
  }

  return sharp(pixels, { raw: { width, height, channels: 3 } });
}

export function readMapTexture({ directory }: MapContext, path: string) {
  return readTexture(`Data/3d/${directory}/${path}`);
}

export async function losslessTexture(
  { document }: MapContext,
  name: string,
  image: Sharp,
) {
  const bytes = await image.webp({ lossless: true }).toBuffer();

  return document.createTexture(name).setMimeType("image/webp").setImage(bytes);
}

export function createTextureLoader(context: MapContext) {
  const loaded = new Map<string, Texture | null>();
  const pending = new Map<string, Promise<Texture | null>>();

  function readAlbedo(path: string) {
    return readMapTexture(context, path).then((raw) =>
      sharp(raw.data, { raw })
        .webp({ quality: MAP_TEXTURE_QUALITY })
        .toBuffer(),
    );
  }

  function load(path: string, format: TextureFormat) {
    const key = `${path}:${format}`;

    if (!pending.has(key)) {
      pending.set(
        key,
        (format === "rgba"
          ? readAlbedo(path)
          : readMapTexture(context, path).then((raw) =>
              convert(raw, format)
                .webp({
                  quality: MAP_TEXTURE_QUALITY,
                  // Keeps the colors wherever alpha is 0
                  exact: true,
                  // Lossy WebP would blur its two channels into each other
                  lossless: format === "occlusionSunlight",
                })
                .toBuffer(),
            )
        )
          .then((image) =>
            context.document
              .createTexture(path)
              .setMimeType("image/webp")
              .setImage(image),
          )
          .catch(() => null)
          .then((texture) => {
            loaded.set(key, texture);

            return texture;
          }),
      );
    }

    return pending.get(key)!;
  }

  function get(path: string | undefined, format: TextureFormat) {
    return path === undefined ? undefined : loaded.get(`${path}:${format}`);
  }

  return { load, get };
}

export type TextureLoader = ReturnType<typeof createTextureLoader>;

function clearcoatOf(document: Document, material: Material) {
  const existing = material.getExtension<Clearcoat>("KHR_materials_clearcoat");

  if (existing !== null) return existing;

  const clearcoat = document
    .createExtension(KHRMaterialsClearcoat)
    .createClearcoat()
    .setClearcoatFactor(1);

  material.setExtension("KHR_materials_clearcoat", clearcoat);

  return clearcoat;
}

export function setTextureSlot(
  document: Document,
  material: Material,
  role: TextureRole,
  texture: Texture,
) {
  switch (TEXTURE_SLOTS[role]) {
    case "baseColor":
      return material.setBaseColorTexture(texture);

    case "occlusion":
      return material.setOcclusionTexture(texture);

    case "emissive":
      return material.setEmissiveTexture(texture);

    case "normal":
      return material.setNormalTexture(texture);

    case "metallicRoughness":
      return material.setMetallicRoughnessTexture(texture);

    case "clearcoat":
      return clearcoatOf(document, material).setClearcoatTexture(texture);

    case "clearcoatRoughness":
      return clearcoatOf(document, material).setClearcoatRoughnessTexture(
        texture,
      );
  }
}
