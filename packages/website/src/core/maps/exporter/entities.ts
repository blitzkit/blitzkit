import type { MapEntity, SC2 } from "@blitzkit/core";
import {
  findComponent,
  hierarchyComponents,
  visitHierarchies,
} from "./hierarchy";

export interface PlacedMapEntity {
  properties: MapEntity;
  position: number[];
  // A quaternion
  rotation: number[];
}

export function findMapEntities(sc2: SC2, tags: string | undefined) {
  const entities: PlacedMapEntity[] = [];

  visitHierarchies(sc2["#hierarchy"], (hierarchy) => {
    const components = hierarchyComponents(hierarchy);
    const customProperties = findComponent(
      components,
      "CustomPropertiesComponent",
    );
    const properties: MapEntity | undefined =
      customProperties?.["cpc.properties.archive"];

    if (properties === undefined) return;

    const transform = findComponent(components, "TransformComponent");
    const labels: string[] =
      findComponent(components, "LabelComponent")?.["lc.labels"] ?? [];

    if (transform === undefined) return;

    // Scenes shared by several maps label what belongs to each
    if (labels.length > 0 && (tags === undefined || !labels.includes(tags))) {
      return;
    }

    entities.push({
      properties,
      position: transform["tc.worldTranslation"],
      rotation: transform["tc.worldRotation"],
    });
  });

  return entities;
}
