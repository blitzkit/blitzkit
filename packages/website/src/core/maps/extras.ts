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
  // Drawn by three's own lighting instead of a port of the game's
  standard?: boolean;
  // Made of the game's own PBR textures, on standard materials
  pbr?: boolean;
  // Lies on the terrain, and takes its color and baked light from there
  decal?: boolean;
  // Of its two tiles
  outland?: {
    layers: [base: number, additional: number];
    tileScales: [base: number, additional: number];
    normalScales: [base: number, additional: number];
  };
  // All its light is baked, so neither the sun nor the sky lights it
  unlit?: boolean;
  // What the material overrides of the scene's fog
  fog?: Partial<MapFog>;
  lightmap?: boolean;
  lightmapTransform?: boolean;
  detailScale?: number[];
  // Where its vertices are painted, its detail textures cover the others
  detailPaint?: {
    colorFactor: number[];
    contrast: number;
    normalOffset: number;
  };
  // How much of what it reflects shows
  reflectivity?: number;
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
  | "clearcoat"
  | "clearcoatRoughness";

export const TEXTURE_SLOTS = {
  // On the sky, equirectangular
  environment: "emissive",
  albedo: "baseColor",
  lightmap: "occlusion",
  detail: "emissive",
  detailNormal: "clearcoat",
  // Occlusion in red, and roughness in green
  detailSurface: "clearcoatRoughness",
  // Equirectangular
  reflection: "metallicRoughness",
  reflectionMask: "normal",
  flowmap: "metallicRoughness",
  waterNormal: "normal",
  alphaMask: "normal",
  grassColor: "occlusion",
  grassDensity: "emissive",
  decalColorRoughness: "emissive",
  // Its alpha blends the two tiles, which are in the PBR terrain's slots
  outlandAlbedo: "baseColor",
  terrainColor: "baseColor",
  terrainMask: "emissive",
  terrainMaskAuxiliary: "normal",
  terrainTiles: "occlusion",
  terrainTilesAuxiliary: "metallicRoughness",
  terrainTileHeights: "clearcoat",
  // The brightness of its baked light, whose tint is in its colors
  terrainLight: "clearcoatRoughness",
  // The PBR terrain's. Its tile textures have a layer per tile.
  terrainAlbedo: "baseColor",
  // The normal's x and y, and occlusion
  terrainSurface: "occlusion",
  // Its alpha is height
  terrainTileAlbedos: "metallicRoughness",
  // The normal's x in its color, and y in its alpha
  terrainTileNormals: "clearcoat",
  // Roughness in its color, and occlusion in its alpha
  terrainTileSurfaces: "clearcoatRoughness",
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
  // Linear, the baked light of a tree
  light?: number[];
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

export interface MapSun {
  // Linear
  color: number[];
  intensity: number;
}

export interface MapSceneExtras {
  mapBounds?: number[];
  sun?: MapSun;
  sunDirection?: number[];
  shadowColor?: number[];
  fog?: MapFog;
  playableBounds?: number[];
  bases?: MapBase[];
  spawns?: MapSpawn[];
}
