import sharp from "sharp";
import type { readTexture } from "./readTexture";

type RawTexture = Awaited<ReturnType<typeof readTexture>>;

export function interleave(width: number, height: number, channels: Buffer[]) {
  const pixels = Buffer.alloc(width * height * 3);

  for (let index = 0; index < width * height; index++) {
    channels.forEach((channel, offset) => {
      pixels[index * 3 + offset] = channel[index];
    });
  }

  return sharp(pixels, { raw: { width, height, channels: 3 } });
}

// The two values FP_SWIZZLE reads on DX11: red times alpha, and green
export function swizzledChannels({
  data,
  width,
  height,
  channels,
}: RawTexture) {
  if (channels !== 4) {
    throw new Error(`Swizzled textures have 4 channels, not ${channels}`);
  }

  const count = width * height;
  const x = Buffer.alloc(count);
  const y = Buffer.alloc(count);

  for (let index = 0; index < count; index++) {
    const offset = index * 4;

    x[index] = Math.round((data[offset] * data[offset + 3]) / 255);
    y[index] = data[offset + 1];
  }

  return { x, y };
}

export function unpackNormal(image: RawTexture) {
  const { x, y } = swizzledChannels(image);
  const z = Buffer.alloc(x.length);

  for (let index = 0; index < z.length; index++) {
    const normalX = x[index] * (2 / 255) - 1;
    const normalY = y[index] * (2 / 255) - 1;
    const normalZ = Math.sqrt(Math.max(0, 1 - normalX ** 2 - normalY ** 2));

    z[index] = Math.round((normalZ + 1) * (255 / 2));
  }

  return interleave(image.width, image.height, [x, y, z]);
}

// As glTF has them, roughness in green and metalness in blue
export function unpackRoughnessMetallic(image: RawTexture) {
  const { x, y } = swizzledChannels(image);
  const empty = Buffer.alloc(x.length);

  return interleave(image.width, image.height, [empty, x, y]);
}
