import { CamouflageDefinitions } from "@blitzkit/protos";
import {
  CAMOUFLAGE_SLOT_NAMES,
  camouflageFashionNode,
  camouflageKinds,
  camouflageOverrides,
  camouflageVehicleFilterEntries,
  readCustomizationParts,
  readSkinPresets,
  resolveCustomEntities,
  type CamoSortConfigurationYaml,
} from "@blitzkit/core";
import { Cache } from "../cache";
import { ServerBlitzKitAPI1 } from "./1_tanks";

export abstract class ServerBlitzKitAPI2 extends ServerBlitzKitAPI1 {
  @Cache()
  async camouflages() {
    const camouflageDefinitions = CamouflageDefinitions.create();
    const parts = await readCustomizationParts(this.vfs);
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

    for (const [kind, slot] of CAMOUFLAGE_SLOT_NAMES) {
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
        include && !Array.isArray(include) && "vehicle" in include
          ? include.vehicle?.name
          : undefined;
      // only camos for one tank can carry its parts
      const vehicle = typeof vehicleName === "string" ? vehicleName : undefined;
      let tankId: number | undefined = undefined;

      if (
        yamlEntry !== undefined &&
        vehicle &&
        vehicle in this.tankStringIdMap
      ) {
        const [nation, tankKey] = vehicle.split(":");
        const entities = resolveCustomEntities(yamlEntry, nation, tankKey);
        const hasParts = Object.values(entities).some(({ item }) =>
          parts.has(item),
        );
        // some unique camos only set the preset for their one tank
        const preset =
          yamlEntry.preset ??
          yamlEntry.override?.[nation]?.override?.[tankKey]?.preset;
        let hasPreset = false;

        if (preset !== undefined) {
          if (!skinPresets.has(vehicle)) {
            skinPresets.set(vehicle, readSkinPresets(this.vfs, vehicle));
          }

          hasPreset = (await skinPresets.get(vehicle)!).has(preset);
        }

        if (hasParts || hasPreset) {
          tankId = this.tankStringIdMap[vehicle];
        }
      }

      const name = this.getString(camo.userString);
      const kinds = camouflageKinds(camo.kind);
      const vehicle_filter = {
        include: camouflageVehicleFilterEntries(camo.vehicleFilter.include),
        exclude: camouflageVehicleFilterEntries(camo.vehicleFilter.exclude),
      };
      const fashion =
        yamlEntry === undefined ? undefined : camouflageFashionNode(yamlEntry);
      const overrides =
        yamlEntry === undefined ? {} : camouflageOverrides(yamlEntry);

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
      };
    }

    return camouflageDefinitions;
  }
}
