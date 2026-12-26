import {
  CamouflageVisualType,
  type Camouflage,
  type CamouflageDecalTile,
  type CamouflageFashionNode,
} from "@blitzkit/protos";
import type { Vector2Tuple, Vector4Tuple } from "three";

// the slots of CamouflageFashion's textures, tile colors and tile transforms
export enum CamouflageSlot {
  Hull,
  Turret,
  Mask,
  Gun,
}

export interface CamouflageTileTransform {
  shear: Vector2Tuple;
  scale: Vector2Tuple;
  // degrees
  rotation: number;
  offset: Vector2Tuple;
}

export interface CamouflageAnimationParams {
  isAnimated: boolean;
  aniMask: boolean;
  aniAmplitude: number;
  middle: number;
  power: number;
  smooth: number;
  speed: number;
  waveLength: number;
  waveSpeed: number;
  width: number;
}

export interface CamouflageEmissionParams {
  useBaseColorAlphaAsEmissive: boolean;
  emissiveColor: Vector4Tuple;
}

export interface CamouflageSpreadingParams {
  mode: number;
  borderColor: Vector4Tuple;
  borderSize: number;
  noiseSize: number;
  duration: number;
  progressPower: number;
  start: number;
  axis: number;
}

/**
 * The game's CamouflageFashion, a camouflage's visuals once resolved for one
 * tank. Slots are indexed by CamouflageSlot. The game keeps the general tile
 * transform as the first of its tile transforms, ahead of the slots' own.
 */
export interface CamouflageFashion {
  visualType: CamouflageVisualType;
  decalTextures: (string | null)[];
  decalColorMaps: (string | null)[];
  decalNormalMaps: (string | null)[];
  decalRmMaps: (string | null)[];
  decalNormalBlend: number;
  overrideTankNormalMap: boolean;
  overrideTankRmMap: boolean;
  skinPreset: string;
  decalTileColors: Vector4Tuple[];
  albedoFlatColor?: Vector4Tuple;
  albedoFlatColorTrack?: Vector4Tuple;
  scale: Vector2Tuple;
  specularity: number;
  generalTileTransform: CamouflageTileTransform;
  tileTransforms: CamouflageTileTransform[];
  animation: CamouflageAnimationParams;
  emission: CamouflageEmissionParams;
  spreading: CamouflageSpreadingParams;
}

const SLOTS = 4;

function createTileTransform() {
  return {
    shear: [0, 0],
    scale: [1, 1],
    rotation: 0,
    offset: [0, 0],
  } satisfies CamouflageTileTransform;
}

// the CamouflageFashion constructor
function createCamouflageFashion() {
  return {
    visualType: CamouflageVisualType.CAMOUFLAGE_VISUAL_TYPE_DECAL_MASK,
    decalTextures: Array(SLOTS).fill(null),
    decalColorMaps: Array(SLOTS).fill(null),
    decalNormalMaps: Array(SLOTS).fill(null),
    decalRmMaps: Array(SLOTS).fill(null),
    decalNormalBlend: 0,
    overrideTankNormalMap: false,
    overrideTankRmMap: false,
    skinPreset: "",
    decalTileColors: Array.from(
      { length: SLOTS },
      () => [1, 1, 1, 1] satisfies Vector4Tuple,
    ),
    scale: [0, 0],
    specularity: 0.2,
    generalTileTransform: createTileTransform(),
    tileTransforms: Array.from({ length: SLOTS }, createTileTransform),
    animation: {
      isAnimated: false,
      aniMask: false,
      aniAmplitude: 0.5,
      middle: 0.5,
      power: 1,
      smooth: 0.3,
      speed: 1,
      waveLength: 1,
      waveSpeed: 2,
      width: 0.1,
    },
    emission: {
      useBaseColorAlphaAsEmissive: false,
      emissiveColor: [1, 1, 1, 1],
    },
    spreading: {
      mode: 0,
      borderColor: [1, 1, 1, 1],
      borderSize: 0.1,
      noiseSize: 0.5,
      duration: 4,
      progressPower: 1,
      start: 0,
      axis: 1,
    },
  } satisfies CamouflageFashion;
}

function readSlots(slots: (string | null)[], values: (string | undefined)[]) {
  values.forEach((value, slot) => {
    if (value !== undefined) slots[slot] = value;
  });
}

function readTile(
  transform: CamouflageTileTransform,
  tile: CamouflageDecalTile | undefined,
) {
  if (tile === undefined) return;

  if (tile.shear !== undefined) transform.shear = [tile.shear.x, tile.shear.y];

  if (tile.scale !== undefined) transform.scale = [tile.scale.x, tile.scale.y];

  if (tile.rotation !== undefined) transform.rotation = tile.rotation;

  if (tile.offset !== undefined) {
    transform.offset = [tile.offset.x, tile.offset.y];
  }
}

// a 3 component color keeps the alpha it had
function readTileColor(
  fashion: CamouflageFashion,
  slot: CamouflageSlot,
  color: number[],
) {
  switch (color.length) {
    case 0:
      return;

    case 3:
      fashion.decalTileColors[slot] = [
        color[0],
        color[1],
        color[2],
        fashion.decalTileColors[slot][3],
      ];

      return;

    case 4:
      fashion.decalTileColors[slot] = [color[0], color[1], color[2], color[3]];

      return;

    default:
      throw new Error(`Unexpected ${color.length} component tile color`);
  }
}

// each map's textures, by CamouflageSlot
export function fashionNodeTextures(node: CamouflageFashionNode) {
  return {
    texture: [
      node.texture,
      node.texture_turret,
      node.texture_mask,
      node.texture_gun,
    ],
    colorMap: [
      node.color_map,
      node.color_map_turret,
      node.color_map_mask,
      node.color_map_gun,
    ],
    normalMap: [
      node.normal_map,
      node.normal_map_turret,
      node.normal_map_mask,
      node.normal_map_gun,
    ],
    rmMap: [node.rm_map, node.rm_map_turret, node.rm_map_mask, node.rm_map_gun],
  };
}

// CamoFashionStorageReader::ReadOverrideNode, onto a copy of the parent's
function readOverrideNode(
  fashion: CamouflageFashion,
  node: CamouflageFashionNode,
) {
  const { animation, emission, spreading } = fashion;
  const textures = fashionNodeTextures(node);

  if (node.type !== undefined) fashion.visualType = node.type;

  readSlots(fashion.decalTextures, textures.texture);
  readSlots(fashion.decalColorMaps, textures.colorMap);
  readSlots(fashion.decalNormalMaps, textures.normalMap);
  readSlots(fashion.decalRmMaps, textures.rmMap);

  if (node.decal_normal_blend !== undefined) {
    fashion.decalNormalBlend = node.decal_normal_blend;
  }

  if (node.override_tank_normal_map !== undefined) {
    fashion.overrideTankNormalMap = node.override_tank_normal_map;
  }

  if (node.override_tank_rm_map !== undefined) {
    fashion.overrideTankRmMap = node.override_tank_rm_map;
  }

  if (node.preset !== undefined) fashion.skinPreset = node.preset;

  readTileColor(fashion, CamouflageSlot.Hull, node.decal_tile_color);
  readTileColor(fashion, CamouflageSlot.Turret, node.decal_tile_turret_color);
  // the game writes a 3 component mask color into the gun's slot
  readTileColor(
    fashion,
    node.decal_tile_mask_color.length === 3
      ? CamouflageSlot.Gun
      : CamouflageSlot.Mask,
    node.decal_tile_mask_color,
  );
  readTileColor(fashion, CamouflageSlot.Gun, node.decal_tile_gun_color);

  // TODO: port which of `alpha` and a 4 component color wins in one node
  if (node.alpha !== undefined) {
    fashion.decalTileColors[CamouflageSlot.Hull][3] = node.alpha;
  }

  if (node.albedo_flat_color !== undefined) {
    const { x, y, z, w } = node.albedo_flat_color;

    fashion.albedoFlatColor = [x, y, z, w];
  }

  if (node.albedo_flat_color_track !== undefined) {
    const { x, y, z } = node.albedo_flat_color_track;

    fashion.albedoFlatColorTrack = [x, y, z, 1];
  }

  if (node.scale !== undefined) fashion.scale = [node.scale.x, node.scale.y];

  if (node.specularity !== undefined) fashion.specularity = node.specularity;

  // TODO: port which of the top level keys and `general` wins in one node
  readTile(fashion.generalTileTransform, node.tile);
  readTile(fashion.generalTileTransform, node.general);
  readTile(fashion.tileTransforms[CamouflageSlot.Hull], node.hull);
  readTile(fashion.tileTransforms[CamouflageSlot.Turret], node.turret);
  readTile(fashion.tileTransforms[CamouflageSlot.Mask], node.mask);
  readTile(fashion.tileTransforms[CamouflageSlot.Gun], node.gun);

  if (node.animation !== undefined) {
    const raw = node.animation;

    animation.isAnimated = raw.is_animated ?? animation.isAnimated;
    animation.aniMask = raw.ani_mask ?? animation.aniMask;
    animation.aniAmplitude = raw.ani_amplitude ?? animation.aniAmplitude;
    animation.middle = raw.middle ?? animation.middle;
    animation.power = raw.power ?? animation.power;
    animation.smooth = raw.smooth ?? animation.smooth;
    animation.speed = raw.speed ?? animation.speed;
    animation.waveLength = raw.wave_length ?? animation.waveLength;
    animation.waveSpeed = raw.wave_speed ?? animation.waveSpeed;
    animation.width = raw.width ?? animation.width;
  }

  if (node.emission !== undefined) {
    const raw = node.emission;

    emission.useBaseColorAlphaAsEmissive =
      raw.use_base_color_alpha_as_emissive ??
      emission.useBaseColorAlphaAsEmissive;

    if (raw.emissive_color !== undefined) {
      const { x, y, z, w } = raw.emissive_color;

      emission.emissiveColor = [x, y, z, w];
    }
  }

  if (node.spreading !== undefined) {
    const raw = node.spreading;

    spreading.mode = raw.mode ?? spreading.mode;
    spreading.borderSize = raw.border_size ?? spreading.borderSize;
    spreading.noiseSize = raw.noise_size ?? spreading.noiseSize;
    spreading.duration = raw.duration ?? spreading.duration;
    spreading.progressPower = raw.progress_power ?? spreading.progressPower;
    spreading.start = raw.start ?? spreading.start;
    spreading.axis = raw.axis ?? spreading.axis;

    if (raw.border_color !== undefined) {
      const { x, y, z, w } = raw.border_color;

      spreading.borderColor = [x, y, z, w];
    }
  }
}

/**
 * CamoFashionStorage::GetCamouflageFashion: the camouflage's own keys, then
 * its nation's on top, then the tank's (its bare key, like `E-100`) on top
 * of those. A camouflage without visuals gets the defaults.
 */
export function resolveCamouflageFashion(
  camouflage: Camouflage,
  nation: string,
  tankKey: string,
) {
  const fashion: CamouflageFashion = createCamouflageFashion();

  if (camouflage.fashion === undefined) return fashion;

  readOverrideNode(fashion, camouflage.fashion);

  if (!(nation in camouflage.overrides)) return fashion;

  const override = camouflage.overrides[nation];

  if (override.fashion !== undefined) {
    readOverrideNode(fashion, override.fashion);
  }

  if (!(tankKey in override.tanks)) return fashion;

  readOverrideNode(fashion, override.tanks[tankKey]);

  return fashion;
}

// every fashion a camouflage resolves to: without overrides, then for each
// nation's and tank's
export function camouflageFashions(camouflage: Camouflage) {
  const fashions: CamouflageFashion[] = [
    resolveCamouflageFashion(camouflage, "", ""),
  ];

  for (const [nation, override] of Object.entries(camouflage.overrides)) {
    fashions.push(resolveCamouflageFashion(camouflage, nation, ""));

    for (const tankKey of Object.keys(override.tanks)) {
      fashions.push(resolveCamouflageFashion(camouflage, nation, tankKey));
    }
  }

  return fashions;
}
