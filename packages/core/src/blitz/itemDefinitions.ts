import {
  type Consumable,
  ConsumableCategory,
  I18nString,
  type Provision,
  type TankInclusivityFilter,
} from "@blitzkit/protos";
import {
  CONSUMABLE_CATEGORIES,
  TANK_FILTER_CATEGORIES,
} from "../config/itemCategories";
import type { ConsumablesCommon } from "../types/consumablesCommon";
import type {
  ConsumablesVehicleFilter,
  ConsumablesVehicleFilterSide,
} from "../types/consumablesVehicleFilter";
import type { ProvisionsCommon } from "../types/provisionsCommon";
import { resolveItemDescription } from "./itemDescription";

export interface ItemDefinitionContext {
  // By `nation:tankKey`
  tankIds: Map<string, number>;
  getString: (name: string) => I18nString;
}

export function createConsumable(
  key: string,
  item: ConsumablesCommon[string],
  context: ItemDefinitionContext,
) {
  const vehicle = item.vehicleFilter?.include.vehicle;
  let category = ConsumableCategory.CONSUMABLE_CATEGORY_FREE;

  if (item.category !== undefined) {
    if (!CONSUMABLE_CATEGORIES.has(item.category)) {
      throw new Error(
        `Consumable ${key} has unknown category ${item.category}`,
      );
    }

    category = CONSUMABLE_CATEGORIES.get(item.category)!;
  }

  return {
    ...createItem(key, item, context),

    category,
    // event-only consumables granted by scripts (like on respawn) skip the
    // gameModeFilter and instead lock out every tank with an empty tier range
    // these are the consumables the new tier 11's mount to go goblin mode
    game_mode_exclusive:
      "gameModeFilter" in item ||
      (isSet(vehicle) && hasEmptyTierRange(vehicle)),
  } satisfies Consumable;
}

export function createProvision(
  key: string,
  item: ProvisionsCommon[string],
  context: ItemDefinitionContext,
) {
  return createItem(key, item, context) satisfies Provision;
}

// What consumables and provisions have in common
function createItem(
  key: string,
  item: ConsumablesCommon[string] | ProvisionsCommon[string],
  { tankIds, getString }: ItemDefinitionContext,
) {
  // TODO: some items have no name, like rechargeableNitro and burstMode
  let name = I18nString.create();
  let description = undefined;

  if (item.userString !== undefined) name = getString(item.userString);

  if (item.description !== undefined) {
    description = resolveItemDescription(item, getString(item.description));
  }

  return {
    id: item.id,
    game_mode_exclusive: "gameModeFilter" in item,
    name,
    description,
    include: createFilters(key, item.vehicleFilter?.include, tankIds),
    exclude: createFilters(key, item.vehicleFilter?.exclude, tankIds),
  };
}

// An empty tag parses to an empty string
function isSet(
  vehicle?: ConsumablesVehicleFilter | "",
): vehicle is ConsumablesVehicleFilter {
  return vehicle !== undefined && vehicle !== "";
}

function hasEmptyTierRange(vehicle: ConsumablesVehicleFilter) {
  return "minLevel" in vehicle && vehicle.minLevel > vehicle.maxLevel;
}

function createFilters(
  key: string,
  side: ConsumablesVehicleFilterSide | undefined,
  tankIds: Map<string, number>,
) {
  const filters: TankInclusivityFilter[] = [];

  // TODO: port filters that only list nations
  if (side === undefined || !isSet(side.vehicle)) return filters;

  if ("minLevel" in side.vehicle) {
    filters.push({
      filter_type: {
        $case: "tiers",
        value: { min: side.vehicle.minLevel, max: side.vehicle.maxLevel },
      },
    });
  } else if ("name" in side.vehicle) {
    filters.push({
      filter_type: {
        $case: "ids",
        value: { ids: readTankIds(key, side.vehicle.name, tankIds) },
      },
    });
  } else if ("extendedTags" in side.vehicle) {
    filters.push({
      filter_type: {
        $case: "categories",
        value: { categories: readCategories(key, side.vehicle.extendedTags) },
      },
    });
  } else {
    throw new Error(`${key} has an unknown vehicle filter`);
  }

  if (side.nations !== undefined && side.nations !== "") {
    filters.push({
      filter_type: {
        $case: "nations",
        value: { nations: side.nations.split(" ") },
      },
    });
  }

  return filters;
}

function readTankIds(key: string, names: string, tankIds: Map<string, number>) {
  const ids: number[] = [];

  for (const name of names.split(/\s+/)) {
    if (name === "") continue;

    if (!tankIds.has(name)) {
      console.warn(`Skipping unavailable tank ${name} in the filter of ${key}`);
      continue;
    }

    ids.push(tankIds.get(name)!);
  }

  return ids;
}

function readCategories(key: string, tags: string) {
  return tags.split(" ").map((tag) => {
    if (!TANK_FILTER_CATEGORIES.has(tag)) {
      throw new Error(`${key} filters by unknown tag ${tag}`);
    }

    return TANK_FILTER_CATEGORIES.get(tag)!;
  });
}
