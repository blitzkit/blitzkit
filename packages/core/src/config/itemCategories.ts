import {
  ConsumableCategory,
  ConsumableTankCategoryFilterCategory,
} from "@blitzkit/protos";

export const CONSUMABLE_CATEGORIES = new Map([
  ["free", ConsumableCategory.CONSUMABLE_CATEGORY_FREE],
  ["common", ConsumableCategory.CONSUMABLE_CATEGORY_COMMON],
  ["potent", ConsumableCategory.CONSUMABLE_CATEGORY_POTENT],
  ["radical", ConsumableCategory.CONSUMABLE_CATEGORY_RADICAL],
]);

// By the `extendedTags` of a vehicle filter
export const TANK_FILTER_CATEGORIES = new Map([
  [
    "clip",
    ConsumableTankCategoryFilterCategory.CONSUMABLE_TANK_CATEGORY_FILTER_CATEGORY_CLIP,
  ],
]);
