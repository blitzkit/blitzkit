import type { AbstractVFS } from "@blitzkit/vfs";
import { times } from "lodash-es";
import sharp from "sharp";
import { GLOSS_POWER_BASE } from "../config/blinnPhong";
import { IMAGE_QUALITY, TEXTURE_CACHE_SIZE } from "../config/images";
import { readTexture } from "../images/readTexture";

// The textures of models as glTF takes them. It keeps the last few it made, as a
// camouflage's parts share one atlas and a tank's camouflages build one after
// another
export class ModelTextures {
  private images = new Map<string, Promise<Buffer>>();

  constructor(private vfs: AbstractVFS) {}

  private cached(key: string, read: () => Promise<Buffer>) {
    if (this.images.has(key)) return this.images.get(key)!;

    const image = read();
    this.images.set(key, image);

    if (this.images.size > TEXTURE_CACHE_SIZE) {
      this.images.delete(this.images.keys().next().value!);
    }

    return image;
  }

  baseColor(path: string) {
    return this.cached(`base-color-${path}`, async () => {
      const raw = await readTexture(this.vfs, path);
      const image = await sharp(raw.data, { raw })
        .webp({ quality: IMAGE_QUALITY })
        .toBuffer();

      return image;
    });
  }

  // lit-materials-fp.sl's BlinnPhong raises NdotH to 5000 ^ (inGlossiness *
  // albedo.a), which GGX matches at an alpha of sqrt(2 / (power + 2)), the
  // square of three's roughness
  glossinessRoughness(path: string, glossiness: number) {
    return this.cached(
      `glossiness-roughness-${glossiness}-${path}`,
      async () => {
        const raw = await readTexture(this.vfs, path);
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
  }

  // libwebp drops the color under transparent texels, which animated and
  // emissive camouflages still show, so the alpha is a file of its own
  camouflageColor(path: string) {
    return this.cached(`camouflage-color-${path}`, async () => {
      const raw = await readTexture(this.vfs, path);

      return await sharp(raw.data, { raw })
        .removeAlpha()
        .webp({ quality: IMAGE_QUALITY })
        .toBuffer();
    });
  }

  // most are opaque, and a texel of white tiles the same for them
  camouflageAlpha(path: string) {
    return this.cached(`camouflage-alpha-${path}`, async () => {
      const raw = await readTexture(this.vfs, path);
      // sharp's stats are of its input, so they need the alpha on its own
      const { data, info } = await sharp(raw.data, { raw })
        .ensureAlpha()
        .extractChannel(3)
        .raw()
        .toBuffer({ resolveWithObject: true });
      const alpha = sharp(data, { raw: info });
      const { channels } = await alpha.stats();

      if (channels[0].min === 255) {
        return await sharp({
          create: { width: 1, height: 1, channels: 3, background: "#ffffff" },
        })
          .webp({ lossless: true })
          .toBuffer();
      }

      return await alpha.webp({ quality: IMAGE_QUALITY }).toBuffer();
    });
  }

  occlusion(path: string) {
    return this.cached(`occlusion-${path}`, async () => {
      const raw = await readTexture(this.vfs, path);

      const image = await sharp(raw.data, { raw })
        .extractChannel(3)
        .webp({ quality: IMAGE_QUALITY })
        .toBuffer();

      return image;
    });
  }

  roughnessMetallic(path: string) {
    return this.cached(`roughness-metallic-${path}`, async () => {
      const raw = await readTexture(this.vfs, path);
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

  normal(path: string, isBase: boolean) {
    return this.cached(`normal-${isBase}-${path}`, async () => {
      const raw = await readTexture(this.vfs, path);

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

  /**
   * The camouflage mask as one channel: `maskMap` is DXT5 sampled through
   * FP_SWIZZLE, red times alpha on DX11, and `decalmask` is a luminance PVR
   * sampled through FP_A8, its red
   */
  camouflageMask(path: string, pbr: boolean) {
    return this.cached(`camouflage-mask-${pbr}-${path}`, async () => {
      const raw = await readTexture(this.vfs, path);
      const pixelCount = raw.width * raw.height;
      const mask = Buffer.alloc(pixelCount);

      for (let index = 0; index < pixelCount; index++) {
        const offset = index * raw.channels;
        let value = raw.data[offset];

        if (pbr) value = Math.round((value * raw.data[offset + 3]) / 255);

        mask[index] = value;
      }

      return await sharp(mask, {
        raw: { width: raw.width, height: raw.height, channels: 1 },
      })
        .webp({ quality: IMAGE_QUALITY })
        .toBuffer();
    });
  }
}
