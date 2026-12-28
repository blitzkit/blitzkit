// Data/3d/Maps/*/*.sc2, the properties of a gameplay entity's
// CustomPropertiesComponent
export enum MapEntityType {
  ControlPoint = "controlpoint",
  StrategicPoint = "strategicpoint",
  SpawnPoint = "spawnpoint",
  BotSpawn = "botspawn",
}

// The IDs of `availableModes` in Data/maps.yaml
export enum MapGameMode {
  // Called domination in the game's files
  Encounter = 0,
  Supremacy = 1,
}

interface MapBaseEntity {
  radius?: number;
  pointsPerSecond: number;
  maxPointsPerSecond: number;
  flagPath?: string;

  baseCircleSectorCount?: number;
  baseCircleMaxHeight?: number;
  baseCircleMaxDepth?: number;
  baseCirclePointsToDiscardThreshold?: number;
}

// The base of an Encounter battle
export interface MapControlPoint extends MapBaseEntity {
  type: MapEntityType.ControlPoint;
  team?: number;
}

// A base of a Supremacy battle
export interface MapStrategicPoint extends MapBaseEntity {
  type: MapEntityType.StrategicPoint;
  baseID: number;
  capturePoints: number;
  incomeVictoryPoints: number;
  spawnVictoryPointsTime: number;
  bonusCapture: number;
  penaltyLoss: number;
}

// TODO: port the properties of spawn points
export interface MapSpawnPoint {
  type: MapEntityType.SpawnPoint | MapEntityType.BotSpawn;
}

// Scenery that base circles are drawn on top of, by how far above it
export interface MapBaseCircleSurface {
  type?: undefined;
  baseCircleDist?: number;
}

export type MapEntity =
  MapControlPoint | MapStrategicPoint | MapSpawnPoint | MapBaseCircleSurface;
