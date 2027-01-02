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

// the first frame of an atlas, or a texture of its own
async function readSprite(vfs: AbstractVFS, path: string) {
  if ((await vfs.resolve(`${path}.txt`)) === null) {
    return await sharp(await vfs.file(`${path}.packed.webp`))
      .ensureAlpha()
      .webp({ lossless: true })
      .toBuffer();
  }

  const lines = (await vfs.text(`${path}.txt`)).split(/\r?\n/);
  const textureCount = Number(lines[0]);
  const [left, top, width, height, , , texture] = lines[textureCount + 3]
    .split(" ")
    .map(Number);
  const image = await vfs.file(`${dirname(path)}/${lines[texture + 1].trim()}`);

  return await sharp(image)
    .extract({ left, top, width, height })
    .ensureAlpha()
    .webp({ lossless: true })
    .toBuffer();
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
