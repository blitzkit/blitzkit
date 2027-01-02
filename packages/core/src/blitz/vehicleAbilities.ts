import {
  AbilitySource,
  type I18nString,
  type VehicleAbility,
} from "@blitzkit/protos";
import type { ConsumablesCommon } from "../types/consumablesCommon";
import type { ProvisionsCommon } from "../types/provisionsCommon";
import type { VehicleAbilityItem } from "../types/vehicleAbilityItem";
import type { VehicleDefinitions } from "../types/vehicleDefinitions";
import { createGunDefinition } from "./gunDefinitions";
import type { NationVehicles } from "./nationVehicles";

// The hidden provisions and consumables the game marks as vehicle abilities, by
// the key a tank's `extras` names them with
export function listVehicleAbilityItems(
  consumables: ConsumablesCommon,
  provisions: ProvisionsCommon,
) {
  const items = new Map<string, VehicleAbilityItem>();
  const groups = [
    [AbilitySource.ABILITY_SOURCE_CONSUMABLE, consumables],
    [AbilitySource.ABILITY_SOURCE_PROVISION, provisions],
  ] as const;

  for (const [source, group] of groups) {
    for (const [key, item] of Object.entries(group)) {
      if (!("isVehicleAbility" in item)) continue;

      const vehicle = item.vehicleFilter?.include.vehicle;
      let vehicleNames: string[] | undefined;

      if (vehicle !== undefined && "name" in vehicle) {
        vehicleNames = vehicle.name.trim().split(/\s+/);
      }

      items.set(key, {
        source,
        id: item.id,
        vehicleNames,
        gun: item.script?.gun,
      });
    }
  }

  return items;
}

// The abilities a tank has, from the hidden items its own `extras` names
export function createVehicleAbilities(
  nations: Map<string, NationVehicles>,
  vehicle: string,
  definitions: VehicleDefinitions,
  items: Map<string, VehicleAbilityItem>,
  getString: (name: string) => I18nString,
) {
  const abilities: VehicleAbility[] = [];

  // Guns name none in the game files today, so one is an error, not a gap
  for (const turret of Object.values(definitions.turrets0)) {
    for (const gun of Object.values(turret.guns)) {
      for (const key of Object.keys(gun.extras ?? {})) {
        if (!items.has(key)) continue;

        throw new Error(
          `Gun extra ${key} on ${vehicle} is a vehicle ability, which is only linked for tanks`,
        );
      }
    }
  }

  for (const key of Object.keys(definitions.extras ?? {})) {
    if (!items.has(key)) continue;

    const item = items.get(key)!;

    if (
      item.vehicleNames !== undefined &&
      !item.vehicleNames.includes(vehicle)
    ) {
      throw new Error(
        `${key} is on ${vehicle}, which its vehicle filter does not include`,
      );
    }

    let gun: VehicleAbility["gun"];

    if (item.gun !== undefined) {
      gun = createPlaceholderGun(nations, item.gun, getString);
    }

    abilities.push({ source: item.source, id: item.id, gun });
  }

  return abilities;
}

// The gun an ability fires, as `nation:gun`. It has no turret, so its shared
// entry is all its data
function createPlaceholderGun(
  nations: Map<string, NationVehicles>,
  reference: string,
  getString: (name: string) => I18nString,
) {
  const [nation, key] = reference.trim().split(":");

  if (!nations.has(nation) || !(key in nations.get(nation)!.guns.shared)) {
    throw new Error(`Vehicle ability gun ${reference} is not in guns.xml`);
  }

  const vehicles = nations.get(nation)!;

  return createGunDefinition(
    vehicles,
    key,
    vehicles.guns.shared[key],
    getString,
  );
}
