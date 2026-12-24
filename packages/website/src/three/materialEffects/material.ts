import {
  MeshDepthMaterial,
  MeshStandardMaterial,
  Vector3,
  type CubeTexture,
  type Material,
  type MeshStandardMaterialParameters,
  type Texture,
  type WebGLProgramParametersWithUniforms,
} from "three";

export interface Reflection {
  cubemap: CubeTexture;
  mask?: Texture;
  fresnel: Vector3;
  intensity: number;
}

interface EffectMaterialParameters extends MeshStandardMaterialParameters {
  reflection?: Reflection;
}

// materials-vertex-processing.slh's USE_VERTEX_DISPLACEMENT
function displace(shader: WebGLProgramParametersWithUniforms) {
  shader.vertexShader = `
    attribute float _displacement;

    ${shader.vertexShader}
  `.replace(
    "#include <displacementmap_vertex>",

    `
      #ifdef USE_DISPLACEMENTMAP
        transformed += normalize(objectNormal)
          * texture2D(displacementMap, vDisplacementMapUv).r
          * displacementScale
          * _displacement;
      #endif
    `,
  );
}

/**
 * ENVIRONMENT_MAPPING of materials-fp.sl with a mask and of
 * lit-materials-fp.sl without; it's part of the emissive so it fades with the
 * lights
 */
function reflect(
  shader: WebGLProgramParametersWithUniforms,
  { cubemap, mask, fresnel, intensity }: Reflection,
) {
  shader.uniforms.reflectionCubemap = { value: cubemap };
  shader.uniforms.reflectionMask = { value: mask };
  shader.uniforms.reflectionFresnel = { value: fresnel };
  shader.uniforms.reflectionIntensity = { value: intensity };

  let blend = `
    totalEmissiveRadiance =
      emissive * reflected * reflectionFresnelOut * diffuseColor.a;
  `;

  // TODO: port the light's own highlight on masked materials
  if (mask !== undefined) {
    blend = `
      float reflectionMaskValue = texture2D(reflectionMask, vEmissiveMapUv).r;
      vec3 environment = reflected
        * dot(reflectionFresnelOut, vec3(0.33))
        * reflectionIntensity
        * min(100.0 * reflectionMaskValue, 1.0);

      totalEmissiveRadiance = mix(
        totalEmissiveRadiance,
        emissive * environment,
        min(0.5 * reflectionMaskValue, 1.0)
      );
    `;
  }

  shader.fragmentShader = `
    uniform samplerCube reflectionCubemap;
    uniform sampler2D reflectionMask;
    uniform vec3 reflectionFresnel;
    uniform float reflectionIntensity;

    ${shader.fragmentShader}
  `.replace(
    "#include <emissivemap_fragment>",

    `
      #include <emissivemap_fragment>

      #ifdef USE_EMISSIVEMAP
        vec3 toCamera = normalize(vViewPosition);
        vec3 reflectionFresnelOut = mix(
          reflectionFresnel,
          vec3(1.0),
          pow(1.0 - max(dot(normal, toCamera), 0.0), 5.0)
        );
        // from view to world space, then to SC2's axes
        vec3 direction = reflect(-toCamera, normal) * mat3(viewMatrix);
        vec3 reflected = textureCube(
          reflectionCubemap,
          vec3(direction.x, -direction.z, direction.y)
        ).rgb;

        ${blend}
      #endif
    `,
  );
}

export class EffectMaterial extends MeshStandardMaterial {
  reflection: Reflection | null = null;
  readonly depthMaterial = new MeshDepthMaterial();

  constructor(parameters?: EffectMaterialParameters) {
    super();

    this.depthMaterial.onBeforeCompile = displace;

    if (parameters !== undefined) this.setValues(parameters);
  }

  copy(source: EffectMaterial) {
    super.copy(source);

    this.reflection = source.reflection;

    return this;
  }

  dispose() {
    super.dispose();
    this.depthMaterial.dispose();
  }

  onBeforeCompile(shader: WebGLProgramParametersWithUniforms) {
    displace(shader);

    if (this.reflection !== null) reflect(shader, this.reflection);
  }

  customProgramCacheKey() {
    return `effect:${this.reflection !== null}:${this.reflection?.mask !== undefined}`;
  }
}

// three's own depth material would move every vertex alike
export function getDepthMaterial(material: Material | Material[]) {
  if (!(material instanceof EffectMaterial)) return;

  return material.depthMaterial;
}
