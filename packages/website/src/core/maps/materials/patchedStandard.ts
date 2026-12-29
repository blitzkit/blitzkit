import {
  MeshStandardMaterial,
  type IUniform,
  type Vector2,
  type WebGLProgramParametersWithUniforms,
} from "three";
import { mapTime } from "./common";
import { NO_PATCHES, patchShaderParameters } from "./patchShaderParameters";

// A stock material whose shader is changed only where three can't express the
// game's data
export class PatchedStandardMaterial extends MeshStandardMaterial {
  uniforms: Record<string, IUniform> = {};
  patches = NO_PATCHES;
  // Moves every texture but the baked light, which has coordinates of its own
  textureShiftPerSecond: Vector2 | null = null;

  override copy(source: MeshStandardMaterial) {
    super.copy(source);

    // Three resets them
    this.defines = { ...source.defines };

    if (source instanceof PatchedStandardMaterial) {
      this.uniforms = source.uniforms;
      this.patches = source.patches;
      this.textureShiftPerSecond = source.textureShiftPerSecond;
    }

    return this;
  }

  override onBeforeRender() {
    if (this.textureShiftPerSecond === null) return;

    const maps = [
      this.map,
      this.normalMap,
      this.roughnessMap,
      this.metalnessMap,
    ];

    for (const map of maps) {
      if (map === null) continue;

      map.offset.copy(this.textureShiftPerSecond).multiplyScalar(mapTime.value);
      map.offset.set(map.offset.x % 1, map.offset.y % 1);
    }
  }

  override onBeforeCompile(parameters: WebGLProgramParametersWithUniforms) {
    patchShaderParameters(parameters, this.patches, this.uniforms);
  }

  override customProgramCacheKey() {
    return this.patches.key;
  }
}
