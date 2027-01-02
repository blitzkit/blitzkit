import {
  type CamouflageDecalTile,
  type CamouflageFashionNode,
  type CamouflageFashionOverride,
  CamouflageKind,
  type CamouflageVehicleFilterEntry,
  CamouflageVisualType,
  type ProtoVector2,
  type ProtoVector3,
  type ProtoVector4,
} from "@blitzkit/protos";
import type { CamouflagesVehicleFilterEntry } from "../types/camouflagesXml";
import type {
  CamouflagesYamlDecalTile,
  CamouflagesYamlEntry,
  CamouflagesYamlParameters,
} from "../types/camouflagesYaml";

// a list separated by spaces, which some tags also repeat
function splitList(list: string | string[] | undefined) {
  if (list === undefined) return [];

  return [list]
    .flat()
    .flatMap((items) => items.split(/\s+/))
    .filter((item) => item !== "");
}

function vector2(value: [number, number] | undefined) {
  if (value === undefined) return undefined;

  return { x: value[0], y: value[1] } satisfies ProtoVector2;
}

function vector3(value: [number, number, number] | undefined) {
  if (value === undefined) return undefined;

  return { x: value[0], y: value[1], z: value[2] } satisfies ProtoVector3;
}

// the game ignores colors that aren't 4 components where it wants 4
function vector4(value: number[] | undefined) {
  if (value === undefined || value.length !== 4) return undefined;

  return {
    x: value[0],
    y: value[1],
    z: value[2],
    w: value[3],
  } satisfies ProtoVector4;
}

function visualType(type: number | undefined) {
  switch (type) {
    case undefined:
      return undefined;

    case 0:
      return CamouflageVisualType.CAMOUFLAGE_VISUAL_TYPE_DECAL_MASK;

    case 1:
      return CamouflageVisualType.CAMOUFLAGE_VISUAL_TYPE_SKIN;

    case 2:
      return CamouflageVisualType.CAMOUFLAGE_VISUAL_TYPE_CUSTOM_ENTITY;

    default:
      throw new Error(`Unknown camouflage visual type ${type}`);
  }
}

function decalTile(tile: CamouflagesYamlDecalTile | undefined) {
  if (tile === undefined) return undefined;

  return {
    shear: vector2(tile.decalTileShear),
    scale: vector2(tile.decalTileScale),
    rotation: tile.decalTileRotation,
    offset: vector2(tile.decalTileOffset),
  } satisfies CamouflageDecalTile;
}

// the game sets a bit for each word it finds anywhere in the kind
export function camouflageKinds(kind: string) {
  const kinds: CamouflageKind[] = [];

  for (const name of splitList(kind)) {
    switch (name) {
      case "winter":
        kinds.push(CamouflageKind.CAMOUFLAGE_KIND_WINTER);
        continue;

      case "summer":
        kinds.push(CamouflageKind.CAMOUFLAGE_KIND_SUMMER);
        continue;

      case "desert":
        kinds.push(CamouflageKind.CAMOUFLAGE_KIND_DESERT);
        continue;

      case "customization":
        kinds.push(CamouflageKind.CAMOUFLAGE_KIND_CUSTOMIZATION);
        continue;

      case "universal":
        kinds.push(CamouflageKind.CAMOUFLAGE_KIND_UNIVERSAL);
        continue;

      case "voiceover":
        kinds.push(CamouflageKind.CAMOUFLAGE_KIND_VOICEOVER);
        continue;

      default:
        throw new Error(`Unknown camouflage kind "${name}"`);
    }
  }

  return kinds;
}

export function camouflageVehicleFilterEntries(
  raw: CamouflagesVehicleFilterEntry | CamouflagesVehicleFilterEntry[] = [],
) {
  const entries = Array.isArray(raw) ? raw : [raw];

  return entries.map(
    ({ nations, vehicle, engine }) =>
      ({
        nations: splitList(nations),
        names: splitList(vehicle?.name),
        tags: splitList(vehicle?.tags),
        extended_tags: splitList(vehicle?.extendedTags),
        engine_tags: splitList(engine?.tags),
        min_level: vehicle?.minLevel ?? 0,
        max_level: vehicle?.maxLevel ?? 0,
      }) satisfies CamouflageVehicleFilterEntry,
  );
}

export function camouflageFashionNode(parameters: CamouflagesYamlParameters) {
  const { animation, emission, spreading } = parameters;
  const hasTile =
    parameters.decalTileShear !== undefined ||
    parameters.decalTileScale !== undefined ||
    parameters.decalTileRotation !== undefined ||
    parameters.decalTileOffset !== undefined;

  return {
    type: visualType(parameters.type),
    texture: parameters.texture,
    texture_turret: parameters.textureTurret,
    texture_mask: parameters.textureMask,
    texture_gun: parameters.textureGun,
    color_map: parameters.colorMap,
    color_map_turret: parameters.colorMapTurret,
    color_map_mask: parameters.colorMapMask,
    color_map_gun: parameters.colorMapGun,
    normal_map: parameters.normalMap,
    normal_map_turret: parameters.normalMapTurret,
    normal_map_mask: parameters.normalMapMask,
    normal_map_gun: parameters.normalMapGun,
    rm_map: parameters.rmMap,
    rm_map_turret: parameters.rmMapTurret,
    rm_map_mask: parameters.rmMapMask,
    rm_map_gun: parameters.rmMapGun,
    override_tank_normal_map: parameters.overrideTankNormalMap,
    override_tank_rm_map: parameters.overrideTankRmMap,
    decal_normal_blend: parameters.decalNormalBlend,
    preset: parameters.preset,
    decal_tile_color: parameters.decalTileColor ?? [],
    decal_tile_turret_color: parameters.decalTileTurretColor ?? [],
    decal_tile_mask_color: parameters.decalTileMaskColor ?? [],
    decal_tile_gun_color: parameters.decalTileGunColor ?? [],
    alpha: parameters.alpha,
    albedo_flat_color: vector4(parameters.albedoFlatColor),
    albedo_flat_color_track: vector3(parameters.albedoFlatColorTrack),
    scale: vector2(parameters.scale),
    specularity: parameters.specularity,
    tile: hasTile ? decalTile(parameters) : undefined,
    general: decalTile(parameters.general),
    hull: decalTile(parameters.hull),
    turret: decalTile(parameters.turret),
    mask: decalTile(parameters.mask),
    gun: decalTile(parameters.gun),
    animation:
      animation === undefined
        ? undefined
        : {
            is_animated: animation.isAnimated,
            ani_mask: animation.aniMask,
            ani_amplitude: animation.aniAmplitude,
            middle: animation.middle,
            power: animation.power,
            smooth: animation.smooth,
            speed: animation.speed,
            wave_length: animation.waveLength,
            wave_speed: animation.waveSpeed,
            width: animation.width,
          },
    emission:
      emission === undefined
        ? undefined
        : {
            use_base_color_alpha_as_emissive:
              emission.useBaseColorAlphaAsEmissive,
            emissive_color: vector4(emission.emissiveColor),
          },
    spreading:
      spreading === undefined
        ? undefined
        : {
            mode: spreading.spreadingMode,
            border_color: vector4(spreading.spreadingBorderColor),
            border_size: spreading.spreadingBorderSize,
            noise_size: spreading.spreadingNoiseSize,
            duration: spreading.spreadingDuration,
            progress_power: spreading.progressPower,
            start: spreading.spreadingStart,
            axis: spreading.spreadingAxis,
          },
  } satisfies CamouflageFashionNode;
}

export function camouflageOverrides(entry: CamouflagesYamlEntry) {
  const overrides: Record<string, CamouflageFashionOverride> = {};

  for (const nation in entry.override) {
    const { override, ...parameters } = entry.override[nation];
    const tanks: Record<string, CamouflageFashionNode> = {};

    for (const tankKey in override) {
      tanks[tankKey] = camouflageFashionNode(override[tankKey]);
    }

    overrides[nation] = {
      fashion: camouflageFashionNode(parameters),
      tanks,
    };
  }

  return overrides;
}
