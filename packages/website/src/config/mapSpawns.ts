import { MapTeam, MapVehicleType } from "@blitzkit/core";
import { TankClass } from "@blitzkit/protos";

// The client's stand-in for tanks that aren't downloaded yet
export const MAP_SPAWN_TANK_PATH = "~res:/3d/Objects/env_tankcloth.sc2";

export const MAP_SPAWN_COLORS = new Map([
  [MapTeam.First, "var(--green-9)"],
  [MapTeam.Second, "var(--red-9)"],
]);

export const MAP_SPAWN_CLASSES = new Map([
  [MapVehicleType.Light, TankClass.TANK_CLASS_LIGHT],
  [MapVehicleType.Medium, TankClass.TANK_CLASS_MEDIUM],
  [MapVehicleType.Heavy, TankClass.TANK_CLASS_HEAVY],
  [MapVehicleType.TankDestroyer, TankClass.TANK_CLASS_TANK_DESTROYER],
]);

// In game units, above the tank
export const MAP_SPAWN_ICON_OFFSET = [0, 0, 4];
// In game units, on the 2D map before it is zoomed
export const MAP_SPAWN_ICON_SIZE = 20;
