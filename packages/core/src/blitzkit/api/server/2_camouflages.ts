import {
  CamouflageDefinitions,
  CamouflageKind,
  type CamouflageDecalTile,
  type CamouflageFashionNode,
  type CamouflageFashionOverride,
  type CamouflageVehicleFilterEntry,
  CamouflageVisualType,
  type ProtoVector2,
  type ProtoVector3,
  type ProtoVector4,
} from "@blitzkit/protos";
import {
  resolveCustomEntities,
  Sc2ReadStream,
  type CamoSortConfigurationYaml,
  type CamouflagesVehicleFilterEntry,
  type CamouflagesYamlDecalTile,
  type CamouflagesYamlEntry,
  type CamouflagesYamlParameters,
  type CustomizationYaml,
  type TankParameters,
} from "@blitzkit/core";
import { isEqual, times } from "lodash-es";
import { Cache } from "../cache";
import { ServerBlitzKitAPI1 } from "./1_tanks";

// TODO: port the custom set slot's name
const CAMOUFLAGE_SLOTS = new Map([
  [CamouflageKind.CAMOUFLAGE_KIND_WINTER, "Winter"],
  [CamouflageKind.CAMOUFLAGE_KIND_SUMMER, "Summer"],
  [CamouflageKind.CAMOUFLAGE_KIND_DESERT, "Desert"],
  [CamouflageKind.CAMOUFLAGE_KIND_UNIVERSAL, "Universal"],
  [CamouflageKind.CAMOUFLAGE_KIND_VOICEOVER, "Voiceover"],
]);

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
  }

  throw new Error(`Unknown camouflage visual type ${type}`);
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

export abstract class ServerBlitzKitAPI2 extends ServerBlitzKitAPI1 {
  private async skinPresets(vehicle: string) {
    const [nation, tankKey] = vehicle.split(":");
    const parameters = await this.vfs.yaml<TankParameters>(
      `Data/3d/Tanks/Parameters/${nation}/${tankKey}.yaml`,
    );
    const sc2 = new Sc2ReadStream(
      (
        await this.vfs.file(
          `Data/3d/${parameters.resourcesPath.blitzModelPath}`,
        )
      ).buffer as ArrayBuffer,
    ).sc2();
    const presets = new Set<string>();

    for (const node of sc2["#dataNodes"]) {
      if (typeof node.configCount !== "number") continue;

      times(node.configCount, (index) => node[`configArchive_${index}`])
        .filter(
          (archive) =>
            !isEqual(archive.textures, node.configArchive_0.textures),
        )
        .forEach((archive) => presets.add(archive.configName));
    }

    return presets;
  }

  // the game sets a bit for each word it finds anywhere in the kind
  private camouflageKinds(kind: string) {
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
      }

      throw new Error(`Unknown camouflage kind "${name}"`);
    }

    return kinds;
  }

  private camouflageVehicleFilterEntries(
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

  private camouflageFashionNode(parameters: CamouflagesYamlParameters) {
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

  private camouflageOverrides(entry: CamouflagesYamlEntry) {
    const overrides: Record<string, CamouflageFashionOverride> = {};

    for (const nation in entry.override) {
      const { override, ...parameters } = entry.override[nation];
      const tanks: Record<string, CamouflageFashionNode> = {};

      for (const tankKey in override) {
        tanks[tankKey] = this.camouflageFashionNode(override[tankKey]);
      }

      overrides[nation] = {
        fashion: this.camouflageFashionNode(parameters),
        tanks,
      };
    }

    return overrides;
  }

  @Cache()
  async camouflages() {
    const camouflageDefinitions = CamouflageDefinitions.create();
    const customization = await this.vfs.yaml<CustomizationYaml>(
      "Data/3d/Customization.yaml",
    );
    const items = new Map(
      Object.values(customization).map(({ Name, Path }) => [
        Name,
        Path.replace(/\.sc2$/, ""),
      ]),
    );
    const skinPresets = new Map<string, Promise<Set<string>>>();
    const { groups, invisibility } = this.camouflagesXml!.root;

    for (const groupKey in groups) {
      const group = groups[groupKey];

      camouflageDefinitions.groups[groupKey] = {
        name: this.getString(group.userString),
        rarity: group.rarity,
      };
    }

    for (const category in invisibility.categories) {
      const bonus = invisibility.categories[category];

      camouflageDefinitions.invisibility[category] = {
        light_tank: bonus.lightTank,
        medium_tank: bonus.mediumTank,
        heavy_tank: bonus.heavyTank,
        tank_destroyer: bonus["AT-SPG"],
      };
    }

    for (const [kind, slot] of CAMOUFLAGE_SLOTS) {
      camouflageDefinitions.slot_names[kind] = this.getString(
        `#camouflages:Slots/${slot}`,
      );
    }

    const sorting = await this.vfs.yaml<CamoSortConfigurationYaml>(
      "Data/camoSort_configuration.yaml",
    );

    for (const state in sorting.sortingParams) {
      camouflageDefinitions.sort_priorities[state] =
        sorting.sortingParams[state];
    }

    for (const camoKey in this.camouflagesXml!.root.camouflages) {
      const camo = this.camouflagesXml!.root.camouflages[camoKey];
      const yamlEntry =
        camoKey in this.camouflagesYaml!
          ? this.camouflagesYaml![camoKey]
          : undefined;
      const fullName =
        yamlEntry?.userString !== undefined && yamlEntry.userString !== ""
          ? this.getString(yamlEntry.userString)
          : undefined;
      const shortName =
        yamlEntry?.shortUserString !== undefined &&
        yamlEntry.shortUserString !== ""
          ? this.getString(yamlEntry.shortUserString)
          : undefined;
      const resolvedTankName = shortName ?? fullName;
      const resolvedTankNameFull =
        resolvedTankName === fullName ? undefined : fullName;
      const include = camo.vehicleFilter.include;
      const vehicleName =
        include !== undefined && !Array.isArray(include) && "vehicle" in include
          ? include.vehicle?.name
          : undefined;
      // only camos for one tank can carry its parts
      const vehicle = typeof vehicleName === "string" ? vehicleName : undefined;
      let tankId: number | undefined = undefined;

      if (
        yamlEntry !== undefined &&
        vehicle !== undefined &&
        vehicle in this.tankStringIdMap
      ) {
        const [nation, tankKey] = vehicle.split(":");
        const resolvedParts = await Promise.all(
          Object.values(resolveCustomEntities(yamlEntry, nation, tankKey)).map(
            async ({ item }) => {
              const path = items.get(item);

              return (
                path !== undefined &&
                (await this.vfs.resolve(`${path}.sc2`)) &&
                (await this.vfs.resolve(`${path}.scg`))
              );
            },
          ),
        );

        // some unique camos only set the preset for their one tank
        const preset =
          yamlEntry.preset ??
          yamlEntry.override?.[nation]?.override?.[tankKey]?.preset;
        let hasPreset = false;

        if (preset !== undefined) {
          if (!skinPresets.has(vehicle)) {
            skinPresets.set(vehicle, this.skinPresets(vehicle));
          }

          hasPreset = (await skinPresets.get(vehicle)!).has(preset);
        }

        if (resolvedParts.some(Boolean) || hasPreset) {
          tankId = this.tankStringIdMap[vehicle];
        }
      }

      const name = this.getString(camo.userString);
      const kinds = this.camouflageKinds(camo.kind);
      const vehicle_filter = {
        include: this.camouflageVehicleFilterEntries(
          camo.vehicleFilter.include,
        ),
        exclude: this.camouflageVehicleFilterEntries(
          camo.vehicleFilter.exclude,
        ),
      };
      const fashion =
        yamlEntry === undefined
          ? undefined
          : this.camouflageFashionNode(yamlEntry);
      const overrides =
        yamlEntry === undefined ? {} : this.camouflageOverrides(yamlEntry);

      camouflageDefinitions.camouflages[camo.id] = {
        id: camo.id,
        name,
        tank_name: resolvedTankName,
        tank_name_full: resolvedTankNameFull,
        tank_id: tankId,
        attachment: camo.kind === "customization",
        key: camoKey,
        category: camo.category,
        group: camo.group,
        kinds,
        not_in_shop: camo.notInShop,
        unlock_cost_category: camo.unlockCostCategory,
        vehicle_filter,
        fashion,
        overrides,
        icon: camo.icon,
        // empty tags, there when the camouflage unlocks that way
        unlock_shop_bundle: camo.unlockShopBundle !== undefined,
        unlock_quest: camo.unlockQuest !== undefined,
        unlock_premium: camo.unlockPremium !== undefined,
        unlock_clan_level: camo.unlockClanLevel,
        unlock_tank_rank: camo.unlockTankRank,
        unlock_event_stages: camo.unlockEventStages,
        skin_number_allowed: camo.isSkinNumberAllowed === true,
      };
    }

    return camouflageDefinitions;
  }
}
