import {
  DataTexture,
  MeshStandardMaterial,
  type Node,
  type Texture,
  type UniformNode,
} from "three/webgpu";
import {
  cos,
  dot,
  float,
  materialColor,
  materialEmissive,
  materialMetalness,
  materialReference,
  materialRoughness,
  mix,
  normalMap,
  positionGeometry,
  reference,
  saturate,
  select,
  sin,
  sRGBTransferEOTF,
  sRGBTransferOETF,
  texture,
  uniform,
  uv,
  varying,
  vec3,
  vec4,
} from "three/tsl";
import type { CamouflageShader, CamouflageUniforms } from "../camouflageShader";

/**
 * The WebGPU copy of camouflageShader's GLSL. The game's material flags
 * either become constants, one pipeline per combination like the GLSL
 * defines, or uniforms, one pipeline for every camouflage, so switching
 * camouflages never builds one.
 */

type Flag = boolean | UniformNode<"bool">;
type FlagName = keyof CamouflageShader;

// stands in for maps a camouflage doesn't have, which a uniform flag skips
const PLACEHOLDER = new DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);

PLACEHOLDER.needsUpdate = true;

const FLAG_NAMES = [
  "pbr",
  "blendNormal",
  "overrideRoughnessMetallic",
  "animated",
  "animationMask",
  "emissiveColor",
] satisfies FlagName[];

// a constant flag picks its side while building, a uniform one while drawing
function branch<TNodeType>(
  flag: Flag,
  whenSet: Node<TNodeType>,
  otherwise: Node<TNodeType>,
) {
  if (typeof flag === "boolean") return flag ? whenSet : otherwise;

  return select(flag, whenSet, otherwise);
}

function createTextureNode(value: Texture | null) {
  return texture(value ?? PLACEHOLDER);
}

interface CamouflageNodes {
  unified: boolean;
  flags: Map<FlagName, UniformNode<"bool">>;
  sync: (uniforms: CamouflageUniforms, shader: CamouflageShader) => void;
  material: Partial<MeshStandardNodeProperties>;
}

interface MeshStandardNodeProperties {
  colorNode: Node | null;
  roughnessNode: Node | null;
  metalnessNode: Node | null;
  normalNode: Node | null;
  emissiveNode: Node | null;
}

const EMPTY_NODES = {
  colorNode: null,
  roughnessNode: null,
  metalnessNode: null,
  normalNode: null,
  emissiveNode: null,
} satisfies MeshStandardNodeProperties;

function createCamouflageNodes(
  material: MeshStandardMaterial,
  uniforms: CamouflageUniforms,
  shader: CamouflageShader,
  unified: boolean,
) {
  const map = material.map!;
  const mapUv = uv(map.channel);

  const colorMap = createTextureNode(uniforms.camouflageColorMap.value);
  const alphaMap = createTextureNode(uniforms.camouflageAlphaMap.value);
  const mask = createTextureNode(uniforms.camouflageMask.value);
  const camouflageNormalMap = createTextureNode(
    uniforms.camouflageNormalMap.value,
  );
  const roughnessMetallicMap = createTextureNode(
    uniforms.camouflageRoughnessMetallicMap.value,
  );
  const scale = uniform(uniforms.camouflageScale.value);
  const transform = uniform(uniforms.camouflageTransform.value);
  const tileColor = uniform(uniforms.camouflageTileColor.value);
  const normalBlend = uniform(uniforms.camouflageNormalBlend.value);
  const emissiveColor = uniform(uniforms.camouflageEmissiveColor.value);
  const amplitude = uniform(uniforms.camouflageAnimationAmplitude.value);
  const middle = uniform(uniforms.camouflageAnimationMiddle.value);
  const power = uniform(uniforms.camouflageAnimationPower.value);
  const smooth = uniform(uniforms.camouflageAnimationSmooth.value);
  const speed = uniform(uniforms.camouflageAnimationSpeed.value);
  const waveLength = uniform(uniforms.camouflageAnimationWaveLength.value);
  const waveSpeed = uniform(uniforms.camouflageAnimationWaveSpeed.value);
  const width = uniform(uniforms.camouflageAnimationWidth.value);
  const time = reference("value", "float", uniforms.camouflageTime);

  const flags = new Map<FlagName, UniformNode<"bool">>();

  if (unified) {
    for (const name of FLAG_NAMES) flags.set(name, uniform(shader[name]));
  }

  function flag(name: FlagName) {
    return unified ? flags.get(name)! : shader[name];
  }

  // pbr-vp.sl's aniCamoParams. The game's models are z up, so its y is -z here
  const window = amplitude.mul(sin(time.mul(speed)));
  const inverseSmooth = float(1).div(smooth);
  const animation = varying(
    vec4(
      middle.sub(width.mul(0.5)).add(window).sub(smooth).mul(inverseSmooth),
      middle.add(width.mul(0.5)).add(window).mul(inverseSmooth),
      inverseSmooth,
      power
        .mul(0.5)
        .mul(
          cos(
            positionGeometry.z
              .negate()
              .mul(waveLength)
              .add(time.mul(waveSpeed)),
          ).add(1),
        ),
    ),
  );

  // the game's UV0 times decalTileCoordScale, then a row vector times the
  // tile transform around 0.5
  const camouflageUv = vec3(mapUv.mul(scale).sub(0.5), 1)
    .mul(transform)
    .xy.add(0.5);
  // still sRGB, which the game animates in
  const sampledColor = vec4(
    colorMap.sample(camouflageUv).rgb,
    alphaMap.sample(camouflageUv).r,
  );
  // TODO: port the gamma space lighting of lit-materials-fp.sl
  const color = branch(flag("pbr"), sampledColor, sampledColor.mul(tileColor));
  // maskMap.r * maskMap.a, or decalmask without PBR, baked into red
  const maskValue = mask.sample(mapUv).r;

  // the color's alpha lights it up or masks its animation instead of
  // masking it
  const amount = branch(
    flag("emissiveColor"),
    maskValue,
    branch(flag("animationMask"), maskValue, maskValue.mul(color.a)),
  );
  const colorEmission = branch(
    flag("emissiveColor"),
    emissiveColor.mul(maskValue.mul(color.a)),
    vec3(0),
  );

  const brightness = dot(color.rgb, vec3(1 / 3));
  const selector = saturate(brightness.mul(animation.z).sub(animation.x)).sub(
    saturate(brightness.mul(animation.z).sub(animation.y)),
  );
  const animationMask = branch(
    flag("animationMask"),
    branch(flag("pbr"), color.a, color.a.mul(amount)),
    amount,
  );
  const animationColor = branch(
    flag("animated"),
    color.rgb.mul(animationMask.mul(animation.w).mul(selector)),
    vec3(0),
  );

  // lit-materials-fp.sl adds it to the lit color instead of the albedo
  const animatedColor = branch(
    flag("pbr"),
    color.rgb.add(animationColor),
    color.rgb,
  );
  const emission = branch(
    flag("pbr"),
    colorEmission,
    colorEmission.add(sRGBTransferEOTF(animationColor) as Node<"vec3">),
  );

  // typed vec3, but a mapped material's color is a vec4 with its map's alpha
  const albedo = materialColor as unknown as Node<"vec4">;
  // lit-materials-fp.sl blends the albedo in gamma space
  const diffuse = branch(
    flag("pbr"),
    mix(albedo.rgb, sRGBTransferEOTF(animatedColor) as Node<"vec3">, amount),
    sRGBTransferEOTF(
      mix(sRGBTransferOETF(albedo.rgb) as Node<"vec3">, animatedColor, amount),
    ) as Node<"vec3">,
  );

  const roughnessMetallic = roughnessMetallicMap.sample(camouflageUv);
  const roughness = branch(
    flag("overrideRoughnessMetallic"),
    mix(materialRoughness, roughnessMetallic.g, amount),
    materialRoughness,
  );
  const metalness = branch(
    flag("overrideRoughnessMetallic"),
    mix(materialMetalness, roughnessMetallic.b, amount),
    materialMetalness,
  );

  const nodes: Partial<MeshStandardNodeProperties> = {
    colorNode: vec4(diffuse, albedo.a),
    roughnessNode: roughness,
    metalnessNode: metalness,
    emissiveNode: materialEmissive.add(emission),
  };

  // the game blends before it applies the normal scale
  if (material.normalMap !== null) {
    const tankNormal = texture(
      material.normalMap,
      uv(material.normalMap.channel),
    )
      .xyz.mul(2)
      .sub(1);
    const camouflageNormal = camouflageNormalMap
      .sample(camouflageUv)
      .xyz.mul(2)
      .sub(1);
    const blended = vec3(
      tankNormal.xy.add(camouflageNormal.xy),
      tankNormal.z,
    ).normalize();
    const normalAmount = normalBlend.mul(amount);
    const halfBlended = mix(tankNormal, blended, saturate(normalAmount.mul(2)));
    const fullyBlended = mix(
      halfBlended,
      camouflageNormal,
      saturate(normalAmount.sub(0.5).mul(2)),
    );
    const finalNormal = branch(flag("blendNormal"), fullyBlended, tankNormal);
    const normal = normalMap(
      finalNormal.mul(0.5).add(0.5),
      materialReference("normalScale", "vec2"),
    );

    normal.normalMapType = material.normalMapType;
    nodes.normalNode = normal;
  }

  function sync(uniforms: CamouflageUniforms, shader: CamouflageShader) {
    colorMap.value = uniforms.camouflageColorMap.value ?? PLACEHOLDER;
    alphaMap.value = uniforms.camouflageAlphaMap.value ?? PLACEHOLDER;
    mask.value = uniforms.camouflageMask.value ?? PLACEHOLDER;
    camouflageNormalMap.value =
      uniforms.camouflageNormalMap.value ?? PLACEHOLDER;
    roughnessMetallicMap.value =
      uniforms.camouflageRoughnessMetallicMap.value ?? PLACEHOLDER;
    scale.value = uniforms.camouflageScale.value;
    transform.value = uniforms.camouflageTransform.value;
    tileColor.value = uniforms.camouflageTileColor.value;
    normalBlend.value = uniforms.camouflageNormalBlend.value;
    emissiveColor.value = uniforms.camouflageEmissiveColor.value;
    amplitude.value = uniforms.camouflageAnimationAmplitude.value;
    middle.value = uniforms.camouflageAnimationMiddle.value;
    power.value = uniforms.camouflageAnimationPower.value;
    smooth.value = uniforms.camouflageAnimationSmooth.value;
    speed.value = uniforms.camouflageAnimationSpeed.value;
    waveLength.value = uniforms.camouflageAnimationWaveLength.value;
    waveSpeed.value = uniforms.camouflageAnimationWaveSpeed.value;
    width.value = uniforms.camouflageAnimationWidth.value;

    for (const [name, node] of flags) node.value = shader[name];
  }

  return { unified, flags, sync, material: nodes } satisfies CamouflageNodes;
}

const camouflageNodes = new WeakMap<MeshStandardMaterial, CamouflageNodes>();
const flagKeys = new WeakMap<MeshStandardMaterial, string>();

function cacheKeyOf(shader: CamouflageShader, unified: boolean) {
  if (unified) return "camouflage-unified";

  return ["camouflage", ...FLAG_NAMES.filter((name) => shader[name])].join(":");
}

/**
 * three converts the classic material into a node material when it builds
 * it, copying these nodes over, so they go on the classic one. The cache key
 * keeps differently flagged builds apart, since nodes all compare equal there.
 */
export function applyCamouflageNodes(
  material: MeshStandardMaterial,
  uniforms: CamouflageUniforms,
  shader: CamouflageShader,
  unified: boolean,
) {
  // the GLSL only blends into a mapped base color, see USE_MAP
  if (material.map === null) return;

  const key = cacheKeyOf(shader, unified);
  const existing = camouflageNodes.get(material);

  if (existing !== undefined && existing.unified && unified) {
    existing.sync(uniforms, shader);

    return;
  }

  if (existing !== undefined && flagKeys.get(material) === key) {
    existing.sync(uniforms, shader);

    return;
  }

  const nodes = createCamouflageNodes(material, uniforms, shader, unified);

  camouflageNodes.set(material, nodes);
  flagKeys.set(material, key);
  Object.assign(material, nodes.material);
  material.customProgramCacheKey = () => key;
  material.needsUpdate = true;
}

export function removeCamouflageNodes(material: MeshStandardMaterial) {
  if (!camouflageNodes.has(material)) return;

  camouflageNodes.delete(material);
  flagKeys.delete(material);
  Object.assign(material, EMPTY_NODES);
  material.customProgramCacheKey =
    MeshStandardMaterial.prototype.customProgramCacheKey;
  material.needsUpdate = true;
}
