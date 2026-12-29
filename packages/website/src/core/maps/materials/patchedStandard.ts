import {
  MeshStandardMaterial,
  type IUniform,
  type WebGLProgramParametersWithUniforms,
} from "three";
import { NO_PATCHES, patchShaderParameters } from "./patchShaderParameters";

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
    patchShaderParameters(parameters, this.patches, this.uniforms);
  }

  override customProgramCacheKey() {
    return this.patches.key;
  }
}
