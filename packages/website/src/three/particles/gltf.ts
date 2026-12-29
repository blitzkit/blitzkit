import { parseSpriteDescriptor, type SpriteDescriptor } from "@blitzkit/core";
import type { AbstractVFS } from "@blitzkit/vfs";
import type { Document, Node, Texture } from "@gltf-transform/core";
import { uniq } from "lodash-es";
import { dirname } from "path/posix";
import sharp from "sharp";
import { BLITZKIT_PARTICLE_EFFECT_EXTENSION } from "../../config/particles";
import { readPackedSpriteDescriptor } from "../../core/blitz/readPackedSpriteDescriptor";
import { BlitzkitParticleEffectExtension } from "./extension";
import { listParticleSprites, mapParticleSprites } from "./sprites";
import type { BlitzkitParticleEffectDef, ParticleSheet } from "./types";

interface SpriteImage {
  image: Buffer;
  sheet?: ParticleSheet;
}

interface Sprite {
  texture: Texture;
  sheet?: ParticleSheet;
}

const sprites = new WeakMap<Document, Map<string, Sprite>>();

// puts a sprite's frames in a grid of cells as large as the first one. The game
// stretches them over the whole quad, so what they were trimmed by doesn't matter.
async function createSheet(images: Uint8Array[], { frames }: SpriteDescriptor) {
  const [{ width, height }] = frames;
  const columns = Math.ceil(Math.sqrt(frames.length));
  const rows = Math.ceil(frames.length / columns);
  const cells = await Promise.all(
    frames.map((frame) =>
      sharp(images[frame.texture])
        .extract({
          left: frame.x,
          top: frame.y,
          width: frame.width,
          height: frame.height,
        })
        .resize(width, height, { fit: "fill" })
        .ensureAlpha()
        .raw()
        .toBuffer(),
    ),
  );
  const cellStride = width * 4;
  const stride = columns * cellStride;
  const pixels = Buffer.alloc(rows * height * stride);

  cells.forEach((cell, index) => {
    const left = (index % columns) * cellStride;
    const top = Math.floor(index / columns) * height;

    for (let y = 0; y < height; y++) {
      cell.copy(
        pixels,
        (top + y) * stride + left,
        y * cellStride,
        (y + 1) * cellStride,
      );
    }
  });

  const image = await sharp(pixels, {
    raw: { width: columns * width, height: rows * height, channels: 4 },
  })
    .webp({ lossless: true, exact: true })
    .toBuffer();

  return { image, sheet: { frames: frames.length, columns, rows } };
}

async function readSprite(vfs: AbstractVFS, path: string) {
  if ((await vfs.resolve(`${path}.txt`)) === null) {
    const file = await vfs.file(`${path}.packed.webp`);
    const descriptor = readPackedSpriteDescriptor(file);

    if (descriptor !== null && descriptor.frames.length > 1) {
      return await createSheet([file], descriptor);
    }

    const image = await sharp(file)
      .ensureAlpha()
      .webp({ lossless: true })
      .toBuffer();

    return { image };
  }

  const descriptor = parseSpriteDescriptor(await vfs.text(`${path}.txt`));
  const images = await Promise.all(
    descriptor.textures.map((texture) =>
      vfs.file(`${dirname(path)}/${texture.trim()}`),
    ),
  );
  const { image, sheet } = await createSheet(images, descriptor);

  return descriptor.frames.length > 1 ? { image, sheet } : { image };
}

async function loadSprite(document: Document, vfs: AbstractVFS, path: string) {
  if (!sprites.has(document)) sprites.set(document, new Map());

  const loaded = sprites.get(document)!;

  if (!loaded.has(path)) {
    const { image, sheet }: SpriteImage = await readSprite(vfs, path);
    const texture = document
      .createTexture(path)
      .setMimeType("image/webp")
      .setImage(image);

    loaded.set(path, { texture, sheet });
  }

  return loaded.get(path)!;
}

export async function addParticleEffect(
  document: Document,
  vfs: AbstractVFS,
  node: Node,
  effect: BlitzkitParticleEffectDef<string>,
) {
  const paths = uniq(listParticleSprites(effect));
  const loaded = new Map<string, Sprite>();

  for (const path of paths) {
    const sprite = await loadSprite(document, vfs, path);

    loaded.set(path, sprite);
  }

  const emitters = effect.emitters.map((emitter) => ({
    ...emitter,

    layers: emitter.layers.map((layer) => ({
      ...layer,

      sheet: loaded.get(layer.sprite)!.sheet,
    })),
  }));
  const particleEffect = document
    .createExtension(BlitzkitParticleEffectExtension)
    .createBlitzkitParticleEffect()
    .setEffect(
      mapParticleSprites({ ...effect, emitters }, (path) =>
        paths.indexOf(path),
      ),
    );

  for (const { texture } of loaded.values()) particleEffect.addSprite(texture);

  node.setExtension(BLITZKIT_PARTICLE_EFFECT_EXTENSION, particleEffect);
}
