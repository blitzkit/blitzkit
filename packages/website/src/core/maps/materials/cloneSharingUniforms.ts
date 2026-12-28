import type { Material } from "three";

// A plain clone would lose the uniforms shared between materials and copy every
// texture. Three's own materials have none and already share their textures.
export function cloneSharingUniforms<Source extends Material>(source: Source) {
  const material = source.clone();

  if ("uniforms" in source && "uniforms" in material) {
    material.uniforms = source.uniforms;
  }

  return material;
}
