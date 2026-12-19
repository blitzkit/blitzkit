import { toThreeVector } from "../three/toThreeVector";
import type { TankModels } from "./resolveTankModels";

export function resolveTankOrigins(models: TankModels) {
  const hullOrigin = toThreeVector(models.track.origin);
  const turretOrigin = toThreeVector(models.tank.turret_origin);
  const gunOrigin = toThreeVector(models.turret.gun_origin);
  const gunPivot = hullOrigin.clone().add(turretOrigin).add(gunOrigin);

  return { hullOrigin, turretOrigin, gunOrigin, gunPivot };
}
