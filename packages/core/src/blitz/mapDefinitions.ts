import { type I18nString, MapDefinitions } from "@blitzkit/protos";
import type { MapsYaml } from "../types/mapsYaml";

export function createMapDefinitions(
  { maps }: MapsYaml,
  getString: (name: string) => I18nString,
) {
  const definitions = MapDefinitions.create();

  for (const [key, map] of Object.entries(maps)) {
    const name = getString(`#maps:${key}:${map.localName}`);
    definitions.maps[map.id] = { id: map.id, name };
  }

  return definitions;
}
