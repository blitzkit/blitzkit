import type { AbstractVFS } from "@blitzkit/vfs";
import sharp from "sharp";
import { IMAGE_QUALITY } from "../config/images";
import { extractSpriteFrame } from "./extractSpriteFrame";
import { readPackedSpriteDescriptor } from "./readPackedSpriteDescriptor";

// A standalone texture; its descriptor lives in its RIFF `extr` chunk. Reads
// it the way the client does, as webp. Trimming is only a guess, so it is
// used solely for textures that carry no descriptor.
export async function readPackedSprite(
  vfs: AbstractVFS,
  path: string,
  size?: number,
) {
  const packed = await vfs.file(path);
  const texture = sharp(packed);
  const descriptor = readPackedSpriteDescriptor(packed);
  let sprite: Buffer;

  if (descriptor === null) {
    sprite = await texture
      .trim()
      .resize(size, size)
      .webp({ quality: IMAGE_QUALITY })
      .toBuffer();
  } else {
    sprite = await extractSpriteFrame(texture, descriptor, size);
  }

  return new Uint8Array(sprite);
}
