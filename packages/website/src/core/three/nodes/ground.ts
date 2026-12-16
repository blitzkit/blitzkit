import { MeshStandardNodeMaterial, type Node } from "three/webgpu";
import {
  output,
  positionWorld,
  sRGBTransferEOTF,
  uniform,
  vec3,
  vec4,
} from "three/tsl";

/**
 * The WebGPU copy of SceneProps' ground. The GLSL falloff scales the color
 * after tone mapping and sRGB encoding, which WebGPU does later for the whole
 * frame, so this scales the linear color by the decoded falloff instead. It
 * matches where tone mapping is close to linear, which the dark ground is.
 */
export function createGroundMaterial(color: string, size: number) {
  const material = new MeshStandardNodeMaterial({ color, roughness: 1 });
  const radius = positionWorld.xz.div(uniform(size / 2)).length();
  const falloff = sRGBTransferEOTF(
    vec3(radius.oneMinus().pow2()),
  ) as Node<"vec3">;

  // TODO: port dithering, which node materials don't have
  material.maskNode = radius.lessThan(1);
  material.outputNode = output.mul(vec4(falloff, 1));

  return material;
}
