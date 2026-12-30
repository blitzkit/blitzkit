import {
  MeshBasicMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  Vector2,
  type IUniform,
  type MeshBasicMaterialParameters,
  type MeshStandardMaterial,
  type WebGLProgramParametersWithUniforms,
} from "three";
import { MAP_STORED_DOUBLE } from "../../../config/maps";
import { slotTexture } from "./common";
import {
  patchShaderParameters,
  type ShaderPatches,
} from "./patchShaderParameters";

const fragmentPars = /* glsl */ `
  #include <common>

  uniform sampler2D detail;
  uniform vec2 detailScale;
  uniform float detailIntensity;
`;

// Ports MATERIAL_DETAIL of materials-fp.sl
const multiplyDetail = /* glsl */ `
  #include <map_fragment>

  diffuseColor.rgb *=
    texture2D(detail, vMapUv * detailScale).rgb * detailIntensity;
`;

const patches: ShaderPatches = {
  key: "detail-unlit-object",
  vertex: new Map(),
  fragment: new Map([
    ["#include <common>", fragmentPars],
    ["#include <map_fragment>", multiplyDetail],
  ]),
};

// three has no slot for a second texture that repeats over the first
export class DetailUnlitObjectMaterial extends MeshBasicMaterial {
  uniforms: Record<string, IUniform> = {};

  override copy(source: MeshBasicMaterial) {
    super.copy(source);

    if (source instanceof DetailUnlitObjectMaterial) {
      this.uniforms = source.uniforms;
    }

    return this;
  }

  override onBeforeCompile(parameters: WebGLProgramParametersWithUniforms) {
    patchShaderParameters(parameters, patches, this.uniforms);
  }

  override customProgramCacheKey() {
    return patches.key;
  }
}

export function createDetailUnlitObjectMaterial(
  source: MeshStandardMaterial,
  parameters: MeshBasicMaterialParameters,
  scale: number[],
) {
  const material = new DetailUnlitObjectMaterial(parameters);
  const detail = slotTexture(source, "detail", SRGBColorSpace)!;

  detail.wrapS = RepeatWrapping;
  detail.wrapT = RepeatWrapping;

  material.uniforms = {
    detail: { value: detail },
    detailScale: { value: new Vector2(...scale) },
    detailIntensity: { value: MAP_STORED_DOUBLE },
  };

  return material;
}
