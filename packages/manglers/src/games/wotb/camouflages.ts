import {
  CAMOUFLAGE_SLOT_NAMES,
  camouflageFashionNode,
  camouflageKinds,
  camouflageOverrides,
  camouflageVehicleFilterEntries,
  type CamoSortConfigurationYaml,
  CUSTOMIZATION_PATH,
  listCustomizationParts,
  readCustomizationParts,
  readTankModelPath,
  tankListPath,
  tankParametersPath,
} from "@blitzkit/core";
import { CamouflageDefinitions, type I18nString } from "@blitzkit/protos";
import type { AbstractVFS } from "@blitzkit/vfs";
import { AssetMangler } from "../../abstractions/assetMangler";
import {
  CAMOUFLAGE_SORT_PATH,
  CAMOUFLAGES_XML_PATH,
  CAMOUFLAGES_YAML_PATH,
  NATIONS_PATH,
} from "../../config/wotbFiles";
import {
  camouflagePreset,
  camouflageTank,
  changesModel,
  isAttachment,
  readCamouflagesXml,
  readCamouflagesYaml,
} from "../../core/camouflageFiles";
import { GameStrings } from "../../core/gameStrings";
import { readNations, readTankIds } from "../../core/nations";

export class CamouflagesMangler extends AssetMangler<null> {
  name = "camouflages";
  version = 3;

  protected async paths() {
    return [{ path: "definitions/camouflages.pb", props: null }];
  }

  protected async inputs(_: null, vfs: AbstractVFS) {
    const nations = await readNations(vfs);
    const tankIds = await readTankIds(vfs);
    const xml = await readCamouflagesXml(vfs);
    const yaml = await readCamouflagesYaml(vfs);

    const inputs = new Set([
      NATIONS_PATH,
      CAMOUFLAGES_XML_PATH,
      CAMOUFLAGES_YAML_PATH,
      CAMOUFLAGE_SORT_PATH,
      CUSTOMIZATION_PATH,
      ...nations.map((nation) => tankListPath(nation)),
      ...GameStrings.paths(),
    ]);

    for (const key in xml.camouflages) {
      if (!(key in yaml)) continue;

      const vehicle = camouflageTank(xml.camouflages[key]);

      if (vehicle === null || !tankIds.has(vehicle)) continue;
      if (camouflagePreset(yaml[key], vehicle) === undefined) continue;

      const modelPath = await readTankModelPath(vfs, vehicle);

      inputs.add(tankParametersPath(vehicle));
      inputs.add(modelPath);
    }

    return inputs;
  }

  protected override async existenceInputs(_: null, vfs: AbstractVFS) {
    const parts = await listCustomizationParts(vfs);
    return new Set(parts.flatMap(({ sc2, scg }) => [sc2, scg]));
  }

  protected async output(_: null, vfs: AbstractVFS) {
    const definitions = CamouflageDefinitions.create();
    const xml = await readCamouflagesXml(vfs);
    const yaml = await readCamouflagesYaml(vfs);
    const sorting =
      await vfs.yaml<CamoSortConfigurationYaml>(CAMOUFLAGE_SORT_PATH);

    const strings = await GameStrings.read(vfs);
    const tankIds = await readTankIds(vfs);
    const parts = await readCustomizationParts(vfs);

    for (const key in xml.groups) {
      const group = xml.groups[key];

      definitions.groups[key] = {
        name: strings.get(group.userString),
        rarity: group.rarity,
      };
    }

    for (const category in xml.invisibility.categories) {
      const bonus = xml.invisibility.categories[category];

      definitions.invisibility[category] = {
        light_tank: bonus.lightTank,
        medium_tank: bonus.mediumTank,
        heavy_tank: bonus.heavyTank,
        tank_destroyer: bonus["AT-SPG"],
      };
    }

    for (const [kind, slot] of CAMOUFLAGE_SLOT_NAMES) {
      definitions.slot_names[kind] = strings.get(`#camouflages:Slots/${slot}`);
    }

    for (const state in sorting.sortingParams) {
      definitions.sort_priorities[state] = sorting.sortingParams[state];
    }

    for (const key in xml.camouflages) {
      const camouflage = xml.camouflages[key];
      const entry = key in yaml ? yaml[key] : null;
      const vehicle = camouflageTank(camouflage);

      const fullName = this.text(entry?.userString);
      const tankName = this.text(entry?.shortUserString) ?? fullName;
      let tank_name: I18nString | undefined;
      let tank_name_full: I18nString | undefined;
      let tankId: number | undefined;

      if (tankName !== undefined) tank_name = strings.get(tankName);

      if (fullName !== undefined && fullName !== tankName) {
        tank_name_full = strings.get(fullName);
      }

      if (entry !== null && vehicle !== null && tankIds.has(vehicle)) {
        if (await changesModel(vfs, entry, vehicle, parts)) {
          tankId = tankIds.get(vehicle)!;
        }
      }

      const { include, exclude } = camouflage.vehicleFilter;
      const vehicle_filter = {
        include: camouflageVehicleFilterEntries(include),
        exclude: camouflageVehicleFilterEntries(exclude),
      };

      definitions.camouflages[camouflage.id] = {
        id: camouflage.id,
        name: strings.get(camouflage.userString),
        tank_name,
        tank_name_full,
        tank_id: tankId,
        attachment: isAttachment(camouflage),
        key,
        category: camouflage.category,
        group: camouflage.group,
        kinds: camouflageKinds(camouflage.kind),
        not_in_shop: camouflage.notInShop,
        unlock_cost_category: camouflage.unlockCostCategory,
        vehicle_filter,
        fashion: entry === null ? undefined : camouflageFashionNode(entry),
        overrides: entry === null ? {} : camouflageOverrides(entry),
        icon: camouflage.icon,
        // Empty tags, there when the camouflage unlocks that way
        unlock_shop_bundle: camouflage.unlockShopBundle !== undefined,
        unlock_quest: camouflage.unlockQuest !== undefined,
        unlock_premium: camouflage.unlockPremium !== undefined,
        unlock_clan_level: camouflage.unlockClanLevel,
        unlock_tank_rank: camouflage.unlockTankRank,
        unlock_event_stages: camouflage.unlockEventStages,
      };
    }

    return CamouflageDefinitions.encode(definitions).finish();
  }

  // Some texts are there but empty
  private text(key?: string) {
    return key === "" ? undefined : key;
  }
}
