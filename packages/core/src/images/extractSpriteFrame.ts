import sharp, { type Sharp } from "sharp";
import type { SpriteDescriptor } from "../blitz/spriteDescriptor";
import { IMAGE_QUALITY } from "../config/images";

// Cuts a frame out of its texture and puts back the edges packing trimmed off
export async function extractSpriteFrame(
  texture: Sharp,
  descriptor: SpriteDescriptor,
  outputSize?: number,
  frame = 0,
) {
  const { x, y, width, height, offsetX, offsetY } = descriptor.frames[frame];
  const bounds = [x, y, width, height, offsetX, offsetY];

  if (!bounds.every(Number.isInteger)) {
    throw new Error(`Invalid sprite frame: ${bounds.join(" ")}`);
  }

  const metadata = await texture.metadata();
  const right = descriptor.width - offsetX - width;
  const bottom = descriptor.height - offsetY - height;

  if (
    x < 0 ||
    y < 0 ||
    width <= 0 ||
    height <= 0 ||
    x + width > metadata.width ||
    y + height > metadata.height
  ) {
    throw new Error(
      `Out-of-bounds sprite frame: ${bounds.join(" ")} in ${metadata.width}x${metadata.height}`,
    );
  }

  if (
    offsetX < 0 ||
    offsetY < 0 ||
    !Number.isInteger(right) ||
    !Number.isInteger(bottom) ||
    right < 0 ||
    bottom < 0
  ) {
    throw new Error(
      `Sprite frame ${bounds.join(" ")} overflows its ${descriptor.width}x${descriptor.height} canvas`,
    );
  }

  // sharp resizes before it extends, which would leave the edges unscaled
  const { data, info } = await texture
    .clone()
    .extract({ left: x, top: y, width, height })
    .extend({
      top: offsetY,
      left: offsetX,
      bottom,
      right,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .raw()
    .toBuffer({ resolveWithObject: true });

  return await sharp(data, { raw: info })
    .resize(outputSize, outputSize)
    .webp({ quality: IMAGE_QUALITY })
    .toBuffer();
}
