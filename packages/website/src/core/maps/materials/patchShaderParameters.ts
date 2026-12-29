import type { IUniform, WebGLProgramParametersWithUniforms } from "three";
import { patchShader } from "../../../three/patchShader";

export interface ShaderPatches {
  // Tells three which programs it can share
  key: string;
  vertex: Map<string, string>;
  fragment: Map<string, string>;
}

export const NO_PATCHES: ShaderPatches = {
  key: "none",
  vertex: new Map(),
  fragment: new Map(),
};

export function patchShaderParameters(
  parameters: WebGLProgramParametersWithUniforms,
  patches: ShaderPatches,
  uniforms: Record<string, IUniform>,
) {
  Object.assign(parameters.uniforms, uniforms);

  parameters.vertexShader = patchShader(
    parameters.vertexShader,
    patches.vertex,
  );
  parameters.fragmentShader = patchShader(
    parameters.fragmentShader,
    patches.fragment,
  );
}
