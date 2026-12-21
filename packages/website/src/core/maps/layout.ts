import type { Vector3Tuple } from "three";

// The `type` of an entity's CustomPropertiesComponent in a map scene
export enum MapEntityType {
  SpawnPoint = "spawnpoint",
  ControlPoint = "controlpoint",
  StrategicPoint = "strategicpoint",
  BotSpawn = "botspawn",
}

// SpawnPreferredVehicleType; 0 marks the points other modes use. Only 2 to 4
// appear on the current maps, so light is inferred from the class order.
export enum MapSpawnVehicleType {
  Any = 0,
  Light = 1,
  Medium = 2,
  Heavy = 3,
  TankDestroyer = 4,
}

export interface MapSpawnPoint {
  name: string;
  team: number;
  // The numbered spawn on the game's minimap; absent on the extra points
  pointNumber?: number;
  preferredVehicleType: MapSpawnVehicleType;
  position: Vector3Tuple;
}

// The encounter base
export interface MapControlPoint {
  team: number;
  pointsPerSecond: number;
  maxPointsPerSecond: number;
  position: Vector3Tuple;
}

// A supremacy base
export interface MapStrategicPoint {
  baseId: number;
  radius: number;
  capturePoints: number;
  pointsPerSecond: number;
  maxPointsPerSecond: number;
  incomeVictoryPoints: number;
  spawnVictoryPointsTime: number;
  bonusCapture: number;
  penaltyLoss: number;
  position: Vector3Tuple;
}

export interface MapLayout {
  // minX, minY, maxX, maxY in game units
  playableBounds: number[];
  spawnPoints: MapSpawnPoint[];
  controlPoints: MapControlPoint[];
  strategicPoints: MapStrategicPoint[];
}
