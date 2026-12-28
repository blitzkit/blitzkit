import {
  MeshStandardMaterial,
  type IUniform,
  type WebGLProgramParametersWithUniforms,
} from "three";
import { patchShader } from "../../../three/patchShader";

export interface ShaderPatches {
  // Tells three which programs it can share
  key: string;
  vertex: Map<string, string>;
  fragment: Map<string, string>;
}

const NO_PATCHES: ShaderPatches = {
  key: "none",
  vertex: new Map(),
  fragment: new Map(),
};

// A stock material whose shader is changed only where three can't express the
// game's data
export class PatchedStandardMaterial extends MeshStandardMaterial {
  uniforms: Record<string, IUniform> = {};
  patches = NO_PATCHES;

  override copy(source: MeshStandardMaterial) {
    super.copy(source);

    // Three resets them
    this.defines = { ...source.defines };

    if (source instanceof PatchedStandardMaterial) {
      this.uniforms = source.uniforms;
      this.patches = source.patches;
    }

    return this;
  }

  override onBeforeCompile(parameters: WebGLProgramParametersWithUniforms) {
    Object.assign(parameters.uniforms, this.uniforms);

    parameters.vertexShader = patchShader(
      parameters.vertexShader,
      this.patches.vertex,
    );
    parameters.fragmentShader = patchShader(
      parameters.fragmentShader,
      this.patches.fragment,
    );
  }

  override customProgramCacheKey() {
    return this.patches.key;
  }
}
