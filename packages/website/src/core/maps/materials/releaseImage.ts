import { CompressedTexture, type Texture } from "three";

const pending = new WeakMap<Texture["source"], Set<string>>();

function handleUpdate(texture: Texture) {
  const colorSpaces = pending.get(texture.source)!;

  colorSpaces.delete(texture.colorSpace);

  if (texture instanceof CompressedTexture) texture.mipmaps = [];

  if (colorSpaces.size === 0 && texture.source.data instanceof ImageBitmap) {
    texture.source.data.close();
  }
}

// Frees the texture's decoded image once the GPU has it, or a map would take
// twice its textures' size. Textures that share an image are uploaded once per
// color space, so every one has to come here before the first is drawn.
export function releaseImage(texture: Texture) {
  if (!pending.has(texture.source)) pending.set(texture.source, new Set());

  pending.get(texture.source)!.add(texture.colorSpace);
  texture.onUpdate = handleUpdate;
}
