import type { Vector3Tuple, Vector4Tuple } from "three";
import { ScpgReadStream } from "./scpg";

export interface SC2 {
  "#dataNodes": DataNode[];
  "#hierarchy": Hierarchy[];
  "#sceneComponents": SceneComponents;
  "#sceneComponentSets": Record<string, SceneComponentSet>;
}

type DataNode = {
  "##name": "NMaterial";
  "#id": ArrayBuffer;
  materialName: string;
  parentMaterialKey?: bigint;
  qualityGroup?: string;
  fxName?: string;
  textures?: Textures;
  customCullMode?: number;
  enabledPresets?: EnabledPresets;
  flags?: Flags;
  properties?: Properties;
} & (
  | ({
      configCount: number;
    } & Record<`configArchive_${number}`, ConfigArchive>)
  | {
      configCount: undefined;
    }
);

/**
 * a constant, [2, ...channels] where each key is [type, value, time, ...], or
 * [0, source, curve, factor] when bound to something like the vehicle's speed
 */
export type ParticleValue = number | (number | string | number[][])[];

export interface ParticleForce {
  backwardTurbulenceProbability?: number;
  dragForceBoxSize?: Vector3Tuple;
  dragForceInfinityRange?: boolean;
  /** the force's strength, whatever its type */
  dragForceLine?: ParticleValue;
  dragForcePosition?: Vector3Tuple;
  dragForceRadius?: number;
  dragForceRotation?: Vector3Tuple;
  dragForceShape?: string;
  dragForceTimingType?: "const" | "ovr_layer" | "ovr_prt" | "sec";
  endTime?: number;
  forceDirection: ParticleValue;
  forceIsActive: boolean;
  forceName?: string;
  forceType: "drag" | "grav" | "wind" | "pointgr" | "vortex" | "plncoll";
  forceWindBias?: number;
  forceWindFreq?: number;
  isGlobal?: boolean;
  isVelocityTurbulence?: boolean;
  killParticles?: boolean;
  normalAsReflectionVector?: boolean;
  planeScale?: number;
  pointGravityRadius?: number;
  pointGravityUseRandomPointsOnSphere?: boolean;
  randomizeReflectionForce?: boolean;
  reflectionChaos?: number;
  reflectionPercent?: number;
  rndReflectionForceMax?: number;
  rndReflectionForceMin?: number;
  startTime?: number;
  turbulenceLine?: ParticleValue;
  velocityThreshold?: number;
  windTurbulenceFrequency?: ParticleValue;
  worldAlign?: boolean;
}

export interface ParticleSimplifiedForce {
  force: ParticleValue;
  forceOverLife?: ParticleValue;
  worldAlign?: boolean;
}

export interface ParticleLayer {
  activeLODS: boolean[];
  alphaErosionAcceleration?: number;
  /** erodes the sprite when there is one */
  alphaErosionOverLife?: ParticleValue;
  alphaOverLife?: ParticleValue;
  angle3d?: ParticleValue;
  angleVariation3d?: Vector3Tuple;
  animSpeedOverLife?: ParticleValue;
  autoFPS?: boolean;
  blending: number;
  colorOverLife?: ParticleValue;
  colorRandom?: ParticleValue;
  deltaTime: number;
  deltaVariation: number;
  enableAlphaRemap: boolean;
  enableFlow: boolean;
  enableFog: boolean;
  enableFrameBlend?: boolean;
  enableMask: boolean;
  enableNoise: boolean;
  enableUvScroll: boolean;
  endTime: number;
  forces: ParticleForce[];
  frameOverLifeEnabled: boolean;
  frameOverLifeFPS?: number;
  fresToAlphaBias?: number;
  fresToAlphaPower?: number;
  inheritChangesRotation?: boolean;
  inheritPosition: boolean;
  isLong: boolean;
  isLooped: boolean;
  isSingle: boolean;
  layerType: string;
  life?: ParticleValue;
  lifeVariation?: ParticleValue;
  loopEndTime: number;
  loopSpriteAnimation?: boolean;
  loopVariation: number;
  name: string;
  number?: ParticleValue;
  numberVariation?: ParticleValue;
  particleOrientation: number;
  pivotPoint3d: Vector3Tuple;
  randomFrameOnStart?: boolean;
  randomSpinDirection?: boolean;
  scaleVelocityBase?: number;
  scaleVelocityFactor?: number;
  simplifiedForces?: ParticleSimplifiedForce[];
  size3d?: Vector3Tuple;
  sizeOverLife3ds?: ParticleValue;
  sizeVariation3d?: Vector3Tuple;
  spin3d?: Vector3Tuple;
  spinOverLife3d?: ParticleValue;
  spinVariation3d?: Vector3Tuple;
  spritePath?: string;
  startTime: number;
  useFresToAlpha?: boolean;
  velocity?: ParticleValue;
  velocityOverLife?: ParticleValue;
  velocityVariation?: ParticleValue;
}

export interface ParticleEmitterNode {
  "##name": "ParticleEmitterNode";
  "#id": ArrayBuffer;
  clone?: boolean;
  emissionAngle?: ParticleValue;
  emissionRange?: ParticleValue;
  emissionVector?: ParticleValue;
  /** which way particles go, when that isn't the way the emitter faces */
  emissionVelocityVector?: ParticleValue;
  generateOnSurface?: boolean;
  innerRadius?: ParticleValue;
  layers?: ParticleLayer[];
  name?: string;
  radius?: ParticleValue;
  "reference.id"?: number;
  shockwaveMode?: number;
  shortEffect?: boolean;
  size?: ParticleValue;
  type?: number;
}

export interface ConfigArchive {
  configName: string;
  fxName: string;
  properties: Properties;
  textureSampleStates: TextureSampleStates;
  textures: Textures;
  customCullMode?: number;
  enabledPresets?: EnabledPresets;
  flags?: Flags;
}

interface EnabledPresets {
  AlphaTest: boolean;
  AlphaBlend?: boolean;
  AlphaBlendAdditive?: boolean;
}

interface Flags {
  AMBIENT_ATTENUATION_BOX: number;
  BLENDING: number;
  FLATCOLOR?: number;
}

interface Properties {
  alphatestThreshold: ArrayBuffer;
  attenuationBoxHalfSize: ArrayBuffer;
  attenuationBoxSmoothness: ArrayBuffer;
  baseColorFactor?: ArrayBuffer;
  decalTileCoordScale?: ArrayBuffer;
  flatColor?: ArrayBuffer;
  inGlossiness: ArrayBuffer;
  inSpecularity: ArrayBuffer;
  metalFresnelReflectance: ArrayBuffer;
  metallicRoughnessFactor?: ArrayBuffer;
  normalScale?: ArrayBuffer;
}

interface TextureSampleStates {
  albedo: number;
  baseColorMap: number;
  baseNormalMap: number;
  baseRMMap: number;
  decalmask?: number;
  maskMap: number;
  miscMap: number;
  normalmap: number;
}

export interface Textures {
  albedo: string;
  baseColorMap?: string;
  baseNormalMap?: string;
  baseRMMap?: string;
  decalmask?: string;
  maskMap?: string;
  miscMap?: string;
  normalmap?: string;
}

export interface Hierarchy {
  "##name": "Entity";
  "#hierarchy"?: Hierarchy[];
  components: Components;
  flags: number;
  id: bigint;
  name: string;
}

export function parseHierarchies<Parent>(
  hierarchies: Hierarchy[],
  parent: Parent,
  parseHierarchy: (
    hierarchy: Hierarchy,
    components: Component[],
    parent: Parent,
  ) => Parent | undefined,
) {
  for (const hierarchy of hierarchies) {
    const components = Array.from(
      { length: hierarchy.components.count },
      (_, index) => hierarchy.components[index.toString().padStart(4, "0")],
    );
    const child = parseHierarchy(hierarchy, components, parent);

    if (child !== undefined && hierarchy["#hierarchy"]) {
      parseHierarchies(hierarchy["#hierarchy"], child, parseHierarchy);
    }
  }
}

// 0001, 0002, 0003...: Component
type Components = {
  count: number;
} & Record<string, Component>;

// 0001, 0002, 0003...
type RoBatches = Record<
  string,
  {
    "##name": "RenderBatch";
    "rb.aabbox": RbAabbox;
    "rb.classname": "RenderBatch";
    "rb.datasource": bigint;
    "rb.nmatname": bigint;
    "rb.sortingKey": number;
  }
>;

interface RbAabbox {
  minimum: number[];
  maximum: number[];
}

export type ComponentName = Component["comp.typename"];

export type ComponentOf<Name extends ComponentName> = Extract<
  Component,
  { "comp.typename": Name }
>;

export type Component =
  | {
      "comp.typename": "TransformComponent";
      "tc.localRotation": Vector4Tuple;
      "tc.localScale": Vector3Tuple;
      "tc.localTranslation": Vector3Tuple;
      "tc.worldRotation": Vector4Tuple;
      "tc.worldScale": Vector3Tuple;
      "tc.worldTranslation": Vector3Tuple;
    }
  | {
      "comp.typename": "RenderComponent";
      "rc.renderObj": {
        "##name": "Mesh";
        "ro.batchCount": number;
        "ro.batches": RoBatches;
        "ro.debugflags": number;
        "ro.flags": number;
        "ro.notShadowOnly": boolean;
        "ro.sOclCull": boolean;
        "ro.sOclIndex": number;
      } & Record<`rb${number}.${"lodIndex" | "switchIndex"}`, number> &
        Record<
          `skinnedObject.batch${number}.targetsData`,
          ArrayBuffer | undefined
        >;
    }
  | {
      "comp.typename": "SlotComponent";
      "sc.attachmentRotation": number[];
      "sc.attachmentScale": number[];
      "sc.attachmentTranslation": number[];
      "sc.configFilePath": string;
      "sc.slotName": string;
      "sc.template": string;
      "sc.typeFiltersCount": number;
    }
  | {
      "comp.typename": "LodComponent";
      "lc.loddist": Record<`distance${number}`, number>;
    }
  | {
      "comp.typename": "DecorItemComponent";
      drawOrder: number;
      shouldApplyCamo: boolean;
      vanishTargetAlpha: number;
      vanishWhenArmorShown: boolean;
    }
  | {
      "comp.typename": "NewSlotComponent";
      slotItemsCount: number;
      slots: {
        [key: string]: {
          configFilePath: string;
          name: string;
          transform: {
            position: Vector3Tuple;
            scale: Vector3Tuple;
            rotation: Vector4Tuple;
          };
        };
      };
    }
  | {
      "comp.typename": "ScenarioComponent";
      "scenario.scriptId": string;
    }
  | ({
      "comp.typename": "StateSwitcherComponent";
      "ssc.activeState": number;
      "ssc.statesCount": number;
    } & Record<`ssc.state${number}`, string>)
  | {
      "comp.typename": "CustomPropertiesComponent";
      "cpc.properties.archive": {
        "editor.donotremove": number;
      };
    }
  | ({
      "comp.typename": "ActionComponent";
      "ac.actionCount": number;
    } & Record<
      string, // 0000, 0001, ...
      {
        "act.delay": number;
        "act.delayVariation": number;
        "act.entityName": string;
        "act.event": number;
        "act.eventToTrigger": string;
        "act.motionFrameTime": number;
        "act.motionSpeed": number;
        "act.stateActivated": number;
        "act.stopAfterNRepeats": number;
        "act.stopWhenEmpty": boolean;
        "act.switchIndex": number;
        "act.type": number;
        "act.userEventId": string;
      }
    >)
  | {
      "comp.typename": "ParticleEffectComponent";
      "pe.attachementToJoint"?: string;
      "pe.clearOnRestart": boolean;
      "pe.effectDuration": number;
      "pe.emitters": {
        "##name": string;
        "emitter.data": {
          "emitter.id": `${number}`;
          "emitter.quality": string;
        }[];
        "emitter.position": Vector3Tuple;
        "emitter.rotation": Vector4Tuple;
        "emitter.scale": Vector3Tuple;
      }[];
      "pe.inheritScale": boolean;
      "pe.nestedEmitters": boolean;
      "pe.repeatsCount": number;
      "pe.startFromTime": number;
      "pe.stopWhenEmpty": boolean;
      "pe.version": number;
      "ro.flags": number;
    }
  | {
      "comp.typename": "TankElementComponent";
      isDestructible: boolean;
      shouldCastShadow: boolean;
      shouldGenerateSilhouette: boolean;
    }
  | {
      "comp.typename": "MotionComponent";
      // absent on some skins (Oth99_Relic_hull_skin) that only carry playback settings
      "motion.filepath"?: string;
      "motion.playbackRate": number;
      "simpleMotion.repeatsCount": number;
    }
  | {
      "comp.typename": "SkeletonComponent";
      joints: Record<
        string, // 0000, 0001, ...
        {
          "joint.bbox.max": Vector3Tuple;
          "joint.bbox.min": Vector3Tuple;
          "joint.bindPose": [
            Vector4Tuple,
            Vector4Tuple,
            Vector4Tuple,
            Vector4Tuple,
          ];
          "joint.invBindPose": [
            Vector4Tuple,
            Vector4Tuple,
            Vector4Tuple,
            Vector4Tuple,
          ];
          "joint.name": string;
          "joint.parentIndex": number;
          "joint.uid": string;
        }
      >;
      jointsCount: number;
    }
  | {
      "comp.typename": "AnimationComponent";
      animation: bigint;
      animationTimeScale: number;
      repeatsCount: number;
    }
  | {
      "comp.typename": "SkeletonJointBindingComponent";
      count: number;
      map: Record<
        string, // 0000, 0001, ...
        {
          Uid: string;
          jointUid: string;
        }
      >;
    };

interface SceneComponents {
  count: number;
}

// 0, 1, 2...
type SceneComponentSet = Record<string, SceneComponent>;

interface SceneTransformNode {
  transform: {
    position: Vector3Tuple;
    scale: Vector3Tuple;
    rotation: Vector4Tuple;
  };
}

export type SceneComponentName = SceneComponent["comp.typename"];

export type SceneComponentOf<Name extends SceneComponentName> = Extract<
  SceneComponent,
  { "comp.typename": Name }
>;

export type SceneComponent =
  | {
      "comp.typename": "SceneRenderConfigComponent";
      ALLOW_POINT_LIGHTS?: boolean;
      FOG_ATMOSPHERE?: boolean;
      FOG_HALFSPACE?: boolean;
      FOG_HALFSPACE_LINEAR?: boolean;
      FOG_LINEAR?: boolean;
      VERTEX_FOG?: boolean;
      fogAtmosphereColorSky?: Vector4Tuple;
      fogAtmosphereColorSun?: Vector4Tuple;
      fogAtmosphereDistance?: number;
      fogAtmosphereScattering?: number;
      fogColor?: Vector4Tuple;
      fogDensity?: number;
      fogEnd?: number;
      fogHalfspaceDensity?: number;
      fogHalfspaceFalloff?: number;
      fogHalfspaceHeight?: number;
      fogHalfspaceLimit?: number;
      fogLimit?: number;
      fogStart?: number;
    }
  | {
      "comp.typename": "DirectionalLightComponent";
      light: {
        "##name": "Light";
        "ambColor.a": number;
        "ambColor.b": number;
        "ambColor.g": number;
        "ambColor.r": number;
        "color.a": number;
        "color.b": number;
        "color.g": number;
        "color.r": number;
        falloffExponent: number;
        flags: number;
        intensity: number;
        radius: number;
        type: number;
      };
      transformNode: SceneTransformNode;
    }
  | {
      "comp.typename": "WindComponent";
      transformNode: SceneTransformNode;
      "wc.aabbox": RbAabbox;
      "wc.windForce": number;
      "wc.windSpeed": number;
    }
  | {
      "comp.typename": "IBLComponent";
      "ibl.class": number;
      "ibl.diffuse": string;
      "ibl.dimensions": number;
      "ibl.draw.bounds": boolean;
      "ibl.enableIBL": boolean;
      "ibl.environmentGamma": number;
      "ibl.environmentGroundFactor": number;
      "ibl.environmentMultiplier": number;
      "ibl.far.clip.plane": number;
      "ibl.near.clip.plane": number;
      "ibl.output": string;
      "ibl.source": string;
      "ibl.specular": string;
      transformNode: SceneTransformNode;
    }
  | {
      "comp.typename": "MapTreadSettingsComponent";
      "mtsc.color": Vector4Tuple;
      "mtsc.shadowReceiver": boolean;
      "mtsc.treadBlending": number;
    }
  | {
      "comp.typename": "MapEnvHitMarksColorSettingsComponent";
      colorsForHitMaterials: Record<string, Vector4Tuple>;
    }
  // TODO: port the configs of these
  | {
      "comp.typename": "DirectionalShadowComponent";
      shadowConfigHigh: unknown;
      shadowConfigLow: unknown;
      shadowConfigMedium: unknown;
    }
  | {
      "comp.typename": "MapDirtCoverageSettingsComponent";
      "mapDirtCoverageSettingsComponent.config": unknown;
    }
  | {
      "comp.typename": "MapWetnessSettingsComponent";
      "mapWetnessSettingsComponent.wetnessConfig": unknown;
    };

export class Sc2ReadStream extends ScpgReadStream {
  header() {
    return {
      name: this.ascii(4),
      version: this.uint32(),
      nodeCount: this.uint32(),
    };
  }

  versionTags() {
    return this.ka();
  }

  descriptor() {
    const size = this.uint32();
    const fileType = this.uint32();

    // other felids that we don't have any info about
    this.seek(size - 4);

    return { size, fileType };
  }

  sc2() {
    this.header();
    this.versionTags();
    this.descriptor();

    return this.ka() as SC2;
  }
}
