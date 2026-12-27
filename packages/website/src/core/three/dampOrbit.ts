import { damp, lerp } from "three/src/math/MathUtils.js";
import {
  ANGLE_DAMPING,
  ANGLE_DAMPING_MAX_DELTA,
  ORBIT_DAMPING_EPSILON,
} from "../../config/angleDamping";
import type { Orbit } from "../../types/orbit";
import { dampAngles } from "./dampAngles";

/**
 * Eases `current` toward `target`, with its distance and center closing in at
 * the same rate as its angles. Returns whether anything moved.
 */
export function dampOrbit(current: Orbit, target: Orbit, delta: number) {
  const dt = Math.min(delta, ANGLE_DAMPING_MAX_DELTA);
  const alpha = damp(0, 1, ANGLE_DAMPING, dt);

  let moved = dampAngles(current.angles, target.angles, delta);

  if (current.r !== target.r) {
    if (Math.abs(target.r - current.r) < ORBIT_DAMPING_EPSILON) {
      current.r = target.r;
    } else {
      current.r = lerp(current.r, target.r, alpha);
    }

    moved = true;
  }

  if (!current.center.equals(target.center)) {
    if (current.center.distanceTo(target.center) < ORBIT_DAMPING_EPSILON) {
      current.center.copy(target.center);
    } else {
      current.center.lerp(target.center, alpha);
    }

    moved = true;
  }

  return moved;
}
