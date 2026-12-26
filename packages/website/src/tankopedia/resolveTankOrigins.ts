import { toThreeVector } from "../three/toThreeVector";
import type { TankModels } from "./resolveTankModels";

export function resolveTankOrigins(models: TankModels) {
  const hull = toThreeVector(models.track.origin);
  const turret = toThreeVector(models.tank.turret_origin);
  const gun = toThreeVector(models.turret.gun_origin);
  const pivot = hull.clone().add(turret).add(gun);

  return { hull, turret, gun, pivot };
}
