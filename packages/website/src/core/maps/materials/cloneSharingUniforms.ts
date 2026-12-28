import type { ShaderMaterial } from "three";

// A plain clone would lose the uniforms shared between materials and copy every
// texture
export function cloneSharingUniforms(source: ShaderMaterial) {
  const material = source.clone();

  material.uniforms = source.uniforms;

  return material;
}
