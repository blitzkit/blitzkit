import { I_HAT, J_HAT, K_HAT } from "@blitzkit/core";
import type { ModelDefinition } from "@blitzkit/protos";
import { Euler, Vector3 } from "three";
import { degToRad } from "three/src/math/MathUtils.js";
import { toThreeVector } from "../../three/toThreeVector";

export interface TankTransform {
  turretPosition: Vector3;
  turretRotation: Euler;
  gunPosition: Vector3;
  gunRotation: Euler;
}

// the turret and gun containers' placement for a gun pitch and turret yaw, in rad
export function tankTransform(
  model: ModelDefinition,
  trackId: number,
  turretId: number,
  pitch: number,
  yaw: number,
) {
  const hullOrigin = toThreeVector(model.tracks[trackId].origin);
  const turretOrigin = toThreeVector(model.turret_origin);
  const gunOrigin = toThreeVector(model.turrets[turretId].gun_origin);
  const gunPosition = new Vector3()
    .sub(hullOrigin)
    .sub(turretOrigin)
    .sub(gunOrigin)
    .applyAxisAngle(I_HAT, pitch)
    .add(gunOrigin)
    .add(turretOrigin)
    .add(hullOrigin);
  const gunRotation = new Euler(pitch, 0, 0);
  const turretPosition = new Vector3()
    .sub(hullOrigin)
    .sub(turretOrigin)
    .applyAxisAngle(J_HAT, yaw);
  const turretRotation = new Euler(0, yaw, 0);

  if (model.initial_turret_rotation) {
    const initialPitch = -degToRad(model.initial_turret_rotation.pitch);
    const initialYaw = -degToRad(model.initial_turret_rotation.yaw);
    const initialRoll = -degToRad(model.initial_turret_rotation.roll);

    turretPosition
      .applyAxisAngle(I_HAT, initialPitch)
      .applyAxisAngle(J_HAT, initialYaw)
      .applyAxisAngle(K_HAT, initialRoll);
    turretRotation.x += initialPitch;
    turretRotation.y += initialYaw;
    turretRotation.z += initialRoll;
  }

  turretPosition.add(turretOrigin).add(hullOrigin);

  return {
    turretPosition,
    turretRotation,
    gunPosition,
    gunRotation,
  } satisfies TankTransform;
}
