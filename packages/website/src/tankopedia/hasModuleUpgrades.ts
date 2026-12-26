import type { TankDefinition } from "@blitzkit/protos";

export function hasModuleUpgrades(tank: TankDefinition) {
  return (
    tank.turrets.length > 1 ||
    tank.turrets[0].guns.length > 1 ||
    tank.engines.length > 1 ||
    tank.tracks.length > 1
  );
}
