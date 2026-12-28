import type { MapGameMode, MapTeam } from "@blitzkit/core";
import type { TankClass } from "@blitzkit/protos";

export type MapMaterialKind =
  | "object"
  | "speedTree"
  | "sky"
  | "water"
  | "terrain"
  | "grass"
  | "border"
  | "collision";

export interface MapFog {
  enabled: boolean;
  linear: boolean;
  atmosphere: boolean;
  halfspace: boolean;
  halfspaceLinear: boolean;
  color: number[];
  limit: number;
  start: number;
  end: number;
  density: number;
  atmosphereDistance: number;
  atmosphereColorSun: number[];
  atmosphereColorSky: number[];
  atmosphereScattering: number;
  halfspaceHeight: number;
  halfspaceFalloff: number;
  halfspaceDensity: number;
  halfspaceLimit: number;
  toLightDirection: number[];
}

export interface MapMaterialExtras {
  kind: MapMaterialKind;
  // What the material overrides of the scene's fog
  fog?: Partial<MapFog>;
  lightmap?: boolean;
  lightmapTransform?: boolean;
  detailScale?: number[];
  flow?: { speed: number; offset: number };
  alphaTest?: number;
  alphaStep?: number;
  alphaBlend?: boolean;
  alphaMask?: boolean;
  depthWrite?: boolean;
  shadowReceiver?: boolean;
  blendByAngle?: { bounds: number[]; power: number; inversion: number };
  flatColor?: number[];
  flatAlbedo?: number[];
  textureShift?: number[];
  textureShiftPerSecond?: number[];
  doubleSided?: boolean;
  poster?: boolean;
  renderObject?: boolean;
  normal0Scale?: number;
  normal1Scale?: number;
  normal0ShiftPerSecond?: number[];
  normal1ShiftPerSecond?: number[];
  texCoordTransform?: number[];
  tangent?: number[];
  fresnelBias?: number;
  fresnelPower?: number;
  reflectionTint?: number[];
  reflectionDistortion?: number;
  distortionFallSquareDist?: number;
  refractionDistortion?: number;
  refractionTint?: number[];
  shadowTint?: number[];
  specular?: { glossiness: number; specularity: number };
  textureTiling?: number[];
  separateLightmap?: boolean;
  tileColors?: number[][];
  tileScales?: number[];
  heightBlend?: {
    scale: number[];
    offset: number[];
    softness: number[];
    weight: number;
  };
  baseColorMultiplier?: number;
  // Squared: where the grass is gone, and where it starts to shrink
  visibilityDistance?: number[];
  // How far ahead of the camera the grass is centered
  cameraBias?: number;
  mapBounds?: number[];
}

export type TextureSlot =
  | "baseColor"
  | "occlusion"
  | "emissive"
  | "normal"
  | "metallicRoughness"
  | "clearcoat";

export const TEXTURE_SLOTS = {
  albedo: "baseColor",
  lightmap: "occlusion",
  detail: "emissive",
  flowmap: "metallicRoughness",
  waterNormal: "normal",
  alphaMask: "normal",
  grassColor: "occlusion",
  grassDensity: "emissive",
  terrainColor: "baseColor",
  terrainMask: "emissive",
  terrainMaskAuxiliary: "normal",
  terrainTiles: "occlusion",
  terrainTilesAuxiliary: "metallicRoughness",
  terrainTileHeights: "clearcoat",
} satisfies Record<string, TextureSlot>;

export type TextureRole = keyof typeof TEXTURE_SLOTS;

export interface MapAnimationInfo {
  clip: string;
  duration: number;
  delay: number;
  delayVariation: number;
  repeats: number | null;
  speed: number;
  rewind?: boolean;
  absolute?: boolean;
  group?: string;
}

export interface MapVisibility {
  initial: boolean;
  changes: [time: number, visible: boolean][];
}

export interface MapWind {
  leafAmplitude: number;
  leafSpeed: number;
  trunkAmplitude: number;
  trunkSpring: number;
  trunkDamping: number;
}

// The client's billboardType
export enum MapBillboardType {
  Spherical = 0,
  Cylindrical = 1,
}

export interface MapNodeExtras {
  lod?: number;
  billboard?: MapBillboardType;
  // Base circles are drawn on it, this far above
  baseCircleDistance?: number;
  // Holds the flag of the base at this index
  base?: number;
  // Holds the tank of the spawn at this index
  spawn?: number;
}

export interface MapBaseCircle {
  radius: number;
  sectorCount: number;
  // How far above and below the base to look for the ground
  maxHeight: number;
  maxDepth: number;
  pointsToDiscardThreshold: number;
}

export interface MapBase {
  mode: MapGameMode;
  // Among the bases of its mode
  index: number;
  position: number[];
  circle: MapBaseCircle;
  iconOffset: number[];
}

export interface MapSpawn {
  team: MapTeam;
  // Null when any class starts there
  class: TankClass | null;
  position: number[];
}

export interface MapSceneExtras {
  mapBounds?: number[];
  sunDirection?: number[];
  shadowColor?: number[];
  fog?: MapFog;
  playableBounds?: number[];
  bases?: MapBase[];
  spawns?: MapSpawn[];
}
