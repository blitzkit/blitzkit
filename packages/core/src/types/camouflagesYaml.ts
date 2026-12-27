// Data/camouflages.yaml

export type CamouflagesYaml = Record<string, CamouflagesYamlEntry>;

export interface CamouflagesYamlEntry extends CamouflagesYamlParameters {
  userString?: string;
  shortUserString?: string;
  iconBig?: string;
  // `nation:tankKey`
  previewWith?: string;
  override?: Record<string, CamouflagesYamlNationOverride>;
}

export interface CamouflagesYamlNationOverride extends CamouflagesYamlParameters {
  override?: Record<string, CamouflagesYamlParameters>;
}

export interface CamouflagesYamlParameters {
  // CamouflageFashion::eVisualType
  type?: number;
  preset?: string;
  customEntities?: Record<string, CamouflagesYamlCustomEntity>;

  texture?: string;
  textureGun?: string;
  textureTurret?: string;
  textureMask?: string;
  colorMap?: string;
  colorMapGun?: string;
  colorMapTurret?: string;
  colorMapMask?: string;
  normalMap?: string;
  normalMapGun?: string;
  normalMapTurret?: string;
  normalMapMask?: string;
  rmMap?: string;
  rmMapGun?: string;
  rmMapTurret?: string;
  rmMapMask?: string;
  overrideTankNormalMap?: boolean;
  overrideTankRmMap?: boolean;
  decalNormalBlend?: number;

  scale?: [number, number];
  alpha?: number;
  specularity?: number;
  albedoFlatColor?: [number, number, number, number];
  albedoFlatColorTrack?: [number, number, number];
  decalTileColor?: number[];
  decalTileGunColor?: number[];
  decalTileTurretColor?: number[];
  decalTileMaskColor?: number[];

  decalTileShear?: [number, number];
  decalTileScale?: [number, number];
  decalTileRotation?: number;
  decalTileOffset?: [number, number];
  general?: CamouflagesYamlDecalTile;
  hull?: CamouflagesYamlDecalTile;
  gun?: CamouflagesYamlDecalTile;
  turret?: CamouflagesYamlDecalTile;
  mask?: CamouflagesYamlDecalTile;

  animation?: CamouflagesYamlAnimation;
  spreading?: CamouflagesYamlSpreading;
  emission?: CamouflagesYamlEmission;
  gunMarksOverride?: Record<string, CamouflagesYamlGunMark>;
}

export interface CamouflagesYamlCustomEntity {
  item: string;
  hangarOnly?: boolean;
}

export interface CamouflagesYamlDecalTile {
  decalTileRotation?: number;
  decalTileScale?: [number, number];
  decalTileOffset?: [number, number];
  decalTileShear?: [number, number];
}

export interface CamouflagesYamlAnimation {
  isAnimated?: boolean;
  aniMask?: boolean;
  aniAmplitude?: number;
  middle?: number;
  power?: number;
  smooth?: number;
  speed?: number;
  waveLength?: number;
  waveSpeed?: number;
  width?: number;
}

export interface CamouflagesYamlSpreading {
  spreadingMode?: number;
  spreadingAxis?: number;
  spreadingStart?: number;
  spreadingDuration?: number;
  spreadingNoiseSize?: number;
  spreadingBorderSize?: number;
  spreadingBorderColor?: [number, number, number, number];
  progressPower?: number;
}

export interface CamouflagesYamlEmission {
  emissiveColor?: [number, number, number, number];
  useBaseColorAlphaAsEmissive?: boolean;
}

export interface CamouflagesYamlGunMark {
  gunMark: string;
  isEnabled: boolean;
  position: number;
  markWidth: number;
  gapWidth: number;
  ignoreAllAttachments: boolean;
  ignoreMask?: boolean;
  extensionAmount?: number;
  overrideExtensionAmount?: boolean;
}
