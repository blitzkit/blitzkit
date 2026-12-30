import { parseSpriteDescriptor } from "@blitzkit/core";
import sharp from "sharp";
import { IMAGE_QUALITY } from "../../config/images";
import { vfs } from "../blitzkit/vfs";
import { extractSpriteFrame } from "./extractSpriteFrame";
import { readPackedSpriteDescriptor } from "./readPackedSpriteDescriptor";

// Route props that point at a sprite, for each way of reading one
export interface PackedSpriteProps {
  packed: string;
}

export interface DiscreteSpriteProps {
  descriptor: string;
  texture: string;
}

// A standalone texture; its descriptor lives in its RIFF `extr` chunk. Reads
// it the way the client does, as webp. Trimming is only a guess, so it is
// used solely for textures that carry no descriptor.
export async function readPackedSprite(path: string, size?: number) {
  const packed = await vfs.file(path);
  const texture = sharp(packed);
  const descriptor = readPackedSpriteDescriptor(packed);

  if (descriptor === null) {
    return new Uint8Array(
      await texture
        .trim()
        .resize(size, size)
        .webp({ quality: IMAGE_QUALITY })
        .toBuffer(),
    );
  }

  return new Uint8Array(await extractSpriteFrame(texture, descriptor, size));
}

// A frame of a `.txt` descriptor cut out of a shared atlas texture
export async function readDiscreteSprite(
  descriptor: string,
  texture: string,
  frame = 0,
) {
  const text = await vfs.text(descriptor);
  const atlas = await vfs.file(texture);

  return new Uint8Array(
    await extractSpriteFrame(
      sharp(atlas),
      parseSpriteDescriptor(text),
      undefined,
      frame,
    ),
  );
}

// A frame of a `.txt` descriptor, cut out of whichever of the textures listed
// in it holds that frame
export async function readAtlasSprite(path: string, frame: number) {
  const text = await vfs.text(path);
  const descriptor = parseSpriteDescriptor(text);
  const directory = path.split("/").slice(0, -1).join("/");
  const texture = descriptor.textures[descriptor.frames[frame].texture];
  const atlas = await vfs.file(`${directory}/${texture.trim()}`);

  return new Uint8Array(
    await extractSpriteFrame(sharp(atlas), descriptor, undefined, frame),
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
