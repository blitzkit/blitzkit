import type { ShopCamouflage, ShopCamouflageGroup } from "@blitzkit/core";

export function filterCamouflageGroups(
  groups: ShopCamouflageGroup[],
  predicate: (item: ShopCamouflage) => boolean,
) {
  return groups
    .map(({ group, camouflages }) => ({
      group,
      camouflages: camouflages.filter(predicate),
    }))
    .filter(
      ({ camouflages }) => camouflages.length > 0,
    ) satisfies ShopCamouflageGroup[];
}
