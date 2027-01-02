import { parseSpriteDescriptor } from "@blitzkit/core";
import { extractSpriteFrame } from "@blitzkit/core/src/images/extractSpriteFrame";
import { readPackedSprite as _readPackedSprite } from "@blitzkit/core/src/images/readPackedSprite";
import sharp from "sharp";
import { vfs } from "../blitzkit/vfs";

// Route props that point at a sprite, for each way of reading one
export interface PackedSpriteProps {
  packed: string;
}

export interface DiscreteSpriteProps {
  descriptor: string;
  texture: string;
}

export async function readPackedSprite(path: string, size?: number) {
  return await _readPackedSprite(vfs, path, size);
}

// A frame of a `.txt` descriptor cut out of a shared atlas texture
export async function readDiscreteSprite(descriptor: string, texture: string) {
  const text = await vfs.text(descriptor);
  const atlas = await vfs.file(texture);

  return new Uint8Array(
    await extractSpriteFrame(sharp(atlas), parseSpriteDescriptor(text)),
  );
}

// Sprites in the UI styles are named without an extension and are either a
// standalone texture or an entry of the `texture0` atlas next to them
export async function readStyleSprite(path: string) {
  const packed = `${path}.packed.webp`;

  if (await vfs.resolve(packed)) return await readPackedSprite(packed);

  return await readDiscreteSprite(
    `${path}.txt`,
    `${path.split("/").slice(0, -1).join("/")}/texture0.packed.webp`,
  );
}
