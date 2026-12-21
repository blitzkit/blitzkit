import { Sc2ReadStream } from "@blitzkit/core";
import type { Vector3Tuple } from "three";
import { vfs } from "../blitzkit/vfs";
import { findPlayableBorder } from "./exporter/border";
import { findComponent, hierarchyComponents } from "./exporter/hierarchy";
import { MapEntityType, type MapLayout } from "./layout";
import { mapsYamlEntry } from "./mapsYamlEntry";

export async function readMapLayout(id: number) {
  const map = await mapsYamlEntry(id);
  const file = await vfs.file(`Data/3d/Maps/${map.localName}`);
  const sc2 = new Sc2ReadStream(file.buffer as ArrayBuffer).sc2();
  const layout: MapLayout = {
    playableBounds: findPlayableBorder(sc2, map.tags)!.rect,
    spawnPoints: [],
    controlPoints: [],
    strategicPoints: [],
  };

  for (const hierarchy of sc2["#hierarchy"]) {
    const components = hierarchyComponents(hierarchy);
    const properties = findComponent(components, "CustomPropertiesComponent")?.[
      "cpc.properties.archive"
    ];

    if (properties === undefined) continue;

    // Like the border, entities labelled for another variant of the scene
    // belong to a different map in maps.yaml
    const labels: string[] =
      findComponent(components, "LabelComponent")?.["lc.labels"] ?? [];

    if (
      labels.length > 0 &&
      map.tags !== undefined &&
      !labels.includes(map.tags)
    ) {
      continue;
    }

    const transform = findComponent(components, "TransformComponent")!;
    const position: Vector3Tuple = transform["tc.worldTranslation"];

    switch (properties.type as MapEntityType) {
      case MapEntityType.SpawnPoint: {
        layout.spawnPoints.push({
          name: hierarchy.name,
          team: properties.team,
          pointNumber: properties.pointNumber,
          preferredVehicleType: properties.SpawnPreferredVehicleType,
          position,
        });

        continue;
      }

      case MapEntityType.ControlPoint: {
        layout.controlPoints.push({
          team: properties.team,
          pointsPerSecond: properties.pointsPerSecond,
          maxPointsPerSecond: properties.maxPointsPerSecond,
          position,
        });

        continue;
      }

      case MapEntityType.StrategicPoint: {
        layout.strategicPoints.push({
          baseId: properties.baseID,
          radius: properties.radius,
          capturePoints: properties.capturePoints,
          pointsPerSecond: properties.pointsPerSecond,
          maxPointsPerSecond: properties.maxPointsPerSecond,
          incomeVictoryPoints: properties.incomeVictoryPoints,
          spawnVictoryPointsTime: properties.spawnVictoryPointsTime,
          bonusCapture: properties.bonusCapture,
          penaltyLoss: properties.penaltyLoss,
          position,
        });

        continue;
      }

      case MapEntityType.BotSpawn: {
        // TODO: port performance test bots, which only the client's
        // benchmark reads
        continue;
      }
    }
  }

  return layout;
}
