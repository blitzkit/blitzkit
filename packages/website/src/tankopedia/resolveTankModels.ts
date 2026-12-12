import type { TankState } from "./tankState";

// Turns the ids held in a tank state into their model definitions
export function resolveTankModels(state: TankState) {
  const tank = state.model;
  const turret = tank.turrets[state.turret];
  const gun = turret.guns[state.gun];
  const track = tank.tracks[state.track];

  return { tank, turret, gun, track };
}

export type TankModels = ReturnType<typeof resolveTankModels>;
