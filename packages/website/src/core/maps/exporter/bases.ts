import {
  MapEntityType,
  MapGameMode,
  type MapControlPoint,
  type MapStrategicPoint,
  type SC2,
} from "@blitzkit/core";
import {
  MAP_BASE_CIRCLE_MAX_DEPTH,
  MAP_BASE_CIRCLE_MAX_HEIGHT,
  MAP_BASE_CIRCLE_POINTS_TO_DISCARD_THRESHOLD,
  MAP_BASE_CIRCLE_SECTOR_COUNT,
  MAP_BASE_FLAG_PATH,
  MAP_BASE_ICON_NODE,
  MAP_BASE_RADIUS,
} from "../../../config/mapBases";
import type {
  MapBase,
  MapBaseCircle,
  MapNodeExtras,
  MapSceneExtras,
} from "../extras";
import { addExtras, type MapContext } from "./context";
import { findMapEntities } from "./entities";
import {
  findComponent,
  hierarchyComponents,
  visitHierarchies,
} from "./hierarchy";
import { buildObject, loadObject } from "./objects";

interface BaseEntity {
  mode: MapGameMode;
  index: number;
  position: number[];
  properties: MapControlPoint | MapStrategicPoint;
}

function findBaseEntities(sc2: SC2, tags: string | undefined) {
  const entities: BaseEntity[] = [];

  for (const { properties, position } of findMapEntities(sc2, tags)) {
    switch (properties.type) {
      case MapEntityType.ControlPoint: {
        entities.push({
          mode: MapGameMode.Encounter,
          index: 0,
          position,
          properties,
        });
        break;
      }

      case MapEntityType.StrategicPoint: {
        entities.push({
          mode: MapGameMode.Supremacy,
          index: properties.baseID,
          position,
          properties,
        });
        break;
      }

      case MapEntityType.SpawnPoint:
      case MapEntityType.BotSpawn:
      case undefined: {
        break;
      }
    }
  }

  return entities;
}

function readCircle(properties: MapControlPoint | MapStrategicPoint) {
  return {
    radius: properties.radius ?? MAP_BASE_RADIUS,
    sectorCount:
      properties.baseCircleSectorCount ?? MAP_BASE_CIRCLE_SECTOR_COUNT,
    maxHeight: properties.baseCircleMaxHeight ?? MAP_BASE_CIRCLE_MAX_HEIGHT,
    maxDepth: properties.baseCircleMaxDepth ?? MAP_BASE_CIRCLE_MAX_DEPTH,
    pointsToDiscardThreshold:
      properties.baseCirclePointsToDiscardThreshold ??
      MAP_BASE_CIRCLE_POINTS_TO_DISCARD_THRESHOLD,
  } satisfies MapBaseCircle;
}

function findIconOffset(sc2: SC2) {
  const offsets: number[][] = [];

  visitHierarchies(sc2["#hierarchy"], (hierarchy) => {
    if (hierarchy.name !== MAP_BASE_ICON_NODE) return;

    const components = hierarchyComponents(hierarchy);
    const transform = findComponent(components, "TransformComponent")!;

    offsets.push(transform["tc.worldTranslation"]);
  });

  if (offsets.length === 0) {
    throw new Error(`Base flag has no ${MAP_BASE_ICON_NODE}`);
  }

  return offsets[0];
}

async function loadFlag(context: MapContext, path: string) {
  const object = await loadObject(context, path);

  return { object, iconOffset: findIconOffset(object.context.sc2) };
}

// The scene only marks where the bases are; the client puts a flag on each
export async function addBases(context: MapContext, tags: string | undefined) {
  const { document, scene, sc2 } = context;
  const flags = new Map<string, Awaited<ReturnType<typeof loadFlag>>>();
  const bases: MapBase[] = [];

  for (const entity of findBaseEntities(sc2, tags)) {
    const path = entity.properties.flagPath ?? MAP_BASE_FLAG_PATH;

    if (!flags.has(path)) {
      const loaded = await loadFlag(context, path);

      flags.set(path, loaded);
    }

    const flag = flags.get(path)!;
    const node = document
      .createNode("base")
      .setTranslation(entity.position as [number, number, number])
      .setExtras({ base: bases.length } satisfies MapNodeExtras);

    buildObject(flag.object, node);
    scene.addChild(node);

    bases.push({
      mode: entity.mode,
      index: entity.index,
      position: entity.position,
      circle: readCircle(entity.properties),
      iconOffset: flag.iconOffset,
    });
  }

  addExtras(scene, { bases } satisfies MapSceneExtras);
}
