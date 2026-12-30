import { MapEntityType } from "@blitzkit/core";
import {
  MAP_SPAWN_CLASSES,
  MAP_SPAWN_TANK_PATH,
} from "../../../config/mapSpawns";
import type { MapNodeExtras, MapSceneExtras, MapSpawn } from "../extras";
import { addExtras, type MapContext } from "./context";
import { findMapEntities } from "./entities";
import { buildObject, loadObject } from "./objects";

// Every game mode shares the same spawns
export async function addSpawns(context: MapContext, tags: string | undefined) {
  const { document, scene, sc2 } = context;
  const tank = await loadObject(context, MAP_SPAWN_TANK_PATH);
  const spawns: MapSpawn[] = [];

  for (const { properties, position, rotation } of findMapEntities(sc2, tags)) {
    switch (properties.type) {
      case MapEntityType.SpawnPoint: {
        const node = document
          .createNode("spawn")
          .setTranslation(position as [number, number, number])
          .setRotation(rotation as [number, number, number, number])
          .setExtras({ spawn: spawns.length } satisfies MapNodeExtras);

        // The client gives it a shadow volume, which isn't ported
        addExtras(node, { castShadow: true });
        buildObject(tank, node);
        scene.addChild(node);

        spawns.push({
          team: properties.team,
          class:
            MAP_SPAWN_CLASSES.get(properties.SpawnPreferredVehicleType) ?? null,
          position,
        });
        break;
      }

      // TODO: port the bots of the tutorial, which are placed by their scripts
      case MapEntityType.BotSpawn:
      case MapEntityType.ControlPoint:
      case MapEntityType.StrategicPoint:
      case undefined: {
        break;
      }
    }
  }

  addExtras(scene, { spawns } satisfies MapSceneExtras);
}
