import { BlitzTankFilterDefinitionCategory } from "@blitzkit/core";
import {
  Consumable,
  ConsumableCategory,
  ConsumableDefinitions,
  I18nString,
} from "@blitzkit/protos";
import { Cache } from "../cache";
import { ServerBlitzKitAPI5 } from "./5_equipments";

const CATEGORIES = new Map([
  ["free", ConsumableCategory.CONSUMABLE_CATEGORY_FREE],
  ["common", ConsumableCategory.CONSUMABLE_CATEGORY_COMMON],
  ["potent", ConsumableCategory.CONSUMABLE_CATEGORY_POTENT],
  ["radical", ConsumableCategory.CONSUMABLE_CATEGORY_RADICAL],
]);

export abstract class ServerBlitzKitAPI6 extends ServerBlitzKitAPI5 {
  @Cache()
  async consumables() {
    const consumableDefinitions = ConsumableDefinitions.create();

    Object.entries(this.consumablesCommon).forEach(([key, consumable]) => {
      const includeRaw = consumable.vehicleFilter?.include.vehicle;
      const excludeRaw = consumable.vehicleFilter?.exclude?.vehicle;
      // event-only consumables granted by scripts (like on respawn) skip the
      // gameModeFilter and instead lock out every tank with an empty tier range
      // these are the consumables the new tier 11's mount to go goblin mode
      const game_mode_exclusive =
        "gameModeFilter" in consumable ||
        (includeRaw !== undefined &&
          "minLevel" in includeRaw &&
          includeRaw.minLevel > includeRaw.maxLevel);
      const category =
        consumable.category === undefined
          ? ConsumableCategory.CONSUMABLE_CATEGORY_FREE
          : CATEGORIES.get(consumable.category);

      if (category === undefined) {
        throw new SyntaxError(
          `Unhandled consumable category ${consumable.category}`,
        );
      }

      const entry: Consumable = {
        id: consumable.id,
        game_mode_exclusive,
        category,
        // TODO: some items have no name, like rechargeableNitro
        name: this.getString(consumable.userString) ?? I18nString.create(),
        description: this.getString(consumable.description),
        display_params: this.parseDisplayParams(consumable),
        exclude: [],
        include: [],
      };
      consumableDefinitions.consumables[consumable.id] = entry;

      if (includeRaw) {
        entry.include = [];

        if ("minLevel" in includeRaw) {
          entry.include.push({
            filter_type: {
              $case: "tiers",
              value: {
                min: includeRaw.minLevel,
                max: includeRaw.maxLevel,
              },
            },
          });
        } else if ("name" in includeRaw) {
          entry.include.push({
            filter_type: {
              $case: "ids",
              value: {
                ids: this.getTankFilterIds(includeRaw.name, key, "include"),
              },
            },
          });
        } else throw new SyntaxError("Unhandled include type");

        if (consumable.vehicleFilter?.include.nations) {
          entry.include.push({
            filter_type: {
              $case: "nations",
              value: {
                nations: consumable.vehicleFilter.include.nations.split(" "),
              },
            },
          });
        }
      }

      if (excludeRaw) {
        entry.exclude = [];

        if ("name" in excludeRaw) {
          entry.exclude!.push({
            filter_type: {
              $case: "ids",
              value: {
                ids: this.getTankFilterIds(excludeRaw.name, key, "exclude"),
              },
            },
          });
        } else if ("extendedTags" in excludeRaw) {
          entry.exclude!.push({
            filter_type: {
              $case: "categories",
              value: {
                categories: excludeRaw.extendedTags
                  .split(" ")
                  .map(
                    (item) =>
                      this.blitzTankFilterDefinitionCategoryToBlitzkit[
                        item as BlitzTankFilterDefinitionCategory
                      ],
                  ),
              },
            },
          });
        } else throw new SyntaxError("Unhandled exclude type");

        if (consumable.vehicleFilter?.exclude?.nations) {
          entry.exclude!.push({
            filter_type: {
              $case: "nations",
              value: {
                nations: consumable.vehicleFilter.exclude.nations.split(" "),
              },
            },
          });
        }
      }
    });

    return consumableDefinitions;
  }
}
