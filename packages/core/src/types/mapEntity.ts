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

export enum MapTeam {
  First = 1,
  Second = 2,
}

// Only the numbers are in the game's files. The names are inferred from their
// order and from where the spawns are
export enum MapVehicleType {
  Any = 0,
  Light = 1,
  Medium = 2,
  Heavy = 3,
  TankDestroyer = 4,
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
  team?: MapTeam;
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

// Where a player's tank starts, in every game mode
export interface MapSpawnPoint {
  type: MapEntityType.SpawnPoint;
  team: MapTeam;
  // The part of the team that starts together
  pointNumber?: number;
  SpawnPreferredVehicleType: MapVehicleType;
  TutorialSpawn?: boolean;
}

// Where a bot of the tutorial or of a performance test starts
export interface MapBotSpawn {
  type: MapEntityType.BotSpawn;
  team: MapTeam;
  pointNumber?: number;
  // Like ussr:T-43
  vehicle: string;
  botname?: string;
  performanceTestBot?: boolean;
  group?: number;
  script?: string;
}

// Scenery that base circles are drawn on top of, by how far above it
export interface MapBaseCircleSurface {
  type?: undefined;
  baseCircleDist?: number;
}

export type MapEntity =
  | MapControlPoint
  | MapStrategicPoint
  | MapSpawnPoint
  | MapBotSpawn
  | MapBaseCircleSurface;
