import type {
  CamouflagesYamlCustomEntity,
  CamouflagesYamlEntry,
} from "../types/camouflagesYaml";

const NO_CUSTOM_ENTITIES: Record<string, CamouflagesYamlCustomEntity> = {};

/**
 * CamoFashionStorageReader::ReadOverrideNode swaps in a node's whole
 * customEntities list rather than merging it, so the tank's list beats its
 * nation's, which beats the camouflage's own
 */
export function resolveCustomEntities(
  entry: CamouflagesYamlEntry,
  nation: string,
  tankKey: string,
) {
  let entities = entry.customEntities;

  if (entry.override !== undefined && nation in entry.override) {
    const nationOverride = entry.override[nation];

    entities = nationOverride.customEntities ?? entities;

    if (
      nationOverride.override !== undefined &&
      tankKey in nationOverride.override
    ) {
      entities = nationOverride.override[tankKey].customEntities ?? entities;
    }
  }

  return entities ?? NO_CUSTOM_ENTITIES;
}

// every list resolveCustomEntities can pick, whichever tank it is for
export function customEntityLists(entry: CamouflagesYamlEntry) {
  const lists: Record<string, CamouflagesYamlCustomEntity>[] = [];

  if (entry.customEntities !== undefined) lists.push(entry.customEntities);

  for (const nationOverride of Object.values(entry.override ?? {})) {
    if (nationOverride.customEntities !== undefined) {
      lists.push(nationOverride.customEntities);
    }

    for (const tankOverride of Object.values(nationOverride.override ?? {})) {
      if (tankOverride.customEntities !== undefined) {
        lists.push(tankOverride.customEntities);
      }
    }
  }

  return lists;
}
