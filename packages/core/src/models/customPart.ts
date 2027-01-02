import { resolveCustomEntities } from "../blitz/customEntities";
import type { CamouflagesYamlEntry } from "../types/camouflagesYaml";

// A part that a skin or an attachment puts in a slot of a tank
export interface CustomPart {
  slot: string;
  item: string;
  // The part's model, without its extension. null if the client doesn't ship it
  path: string | null;
}

// `paths` are those of `readCustomizationParts`
export function resolveCustomParts(
  entry: CamouflagesYamlEntry,
  vehicle: string,
  paths: Map<string, string>,
) {
  const [nation, tankKey] = vehicle.split(":");
  const entities = resolveCustomEntities(entry, nation, tankKey);

  return Object.entries(entities).map(([slot, { item }]) => ({
    slot,
    item,
    path: paths.has(item) ? paths.get(item)! : null,
  })) satisfies CustomPart[];
}
