import type { AbstractVFS } from "@blitzkit/vfs";
import type { Document, Node, Texture } from "@gltf-transform/core";
import { uniq } from "lodash-es";
import { dirname } from "path/posix";
import sharp from "sharp";
import { BLITZKIT_PARTICLE_EFFECT_EXTENSION } from "../../config/gltfExtensions";
import { BlitzkitParticleEffectExtension } from "./extension";
import { listParticleSprites, mapParticleSprites } from "./sprites";
import type { BlitzkitParticleEffectDef } from "./types";

const sprites = new WeakMap<Document, Map<string, Texture>>();

// The image a sprite is in and its frame there: the first one of an atlas, or null
// for a texture of its own
export async function findSprite(vfs: AbstractVFS, path: string) {
  if ((await vfs.resolve(`${path}.txt`)) === null) {
    return { image: `${path}.packed.webp`, frame: null };
  }

  const text = await vfs.text(`${path}.txt`);
  const lines = text.split(/\r?\n/);
  const textureCount = Number(lines[0]);
  const [left, top, width, height, , , texture] = lines[textureCount + 3]
    .split(" ")
    .map(Number);

  return {
    image: `${dirname(path)}/${lines[texture + 1].trim()}`,
    frame: { left, top, width, height },
  };
}

async function readSprite(vfs: AbstractVFS, path: string) {
  const { image, frame } = await findSprite(vfs, path);
  const bytes = await vfs.file(image);
  let sprite = sharp(bytes);

  if (frame !== null) sprite = sprite.extract(frame);

  return await sprite.ensureAlpha().webp({ lossless: true }).toBuffer();
}

async function spriteTexture(
  document: Document,
  vfs: AbstractVFS,
  sprite: string,
) {
  if (!sprites.has(document)) sprites.set(document, new Map());

  const textures = sprites.get(document)!;

  if (!textures.has(sprite)) {
    const image = await readSprite(vfs, sprite);

    textures.set(
      sprite,
      document.createTexture(sprite).setMimeType("image/webp").setImage(image),
    );
  }

  return textures.get(sprite)!;
}

export async function addParticleEffect(
  document: Document,
  vfs: AbstractVFS,
  node: Node,
  effect: BlitzkitParticleEffectDef<string>,
) {
  const paths = uniq(listParticleSprites(effect));
  const particleEffect = document
    .createExtension(BlitzkitParticleEffectExtension)
    .createBlitzkitParticleEffect()
    .setEffect(mapParticleSprites(effect, (path) => paths.indexOf(path)));

  for (const path of paths) {
    const texture = await spriteTexture(document, vfs, path);

    particleEffect.addSprite(texture);
  }

  node.setExtension(BLITZKIT_PARTICLE_EFFECT_EXTENSION, particleEffect);
}
