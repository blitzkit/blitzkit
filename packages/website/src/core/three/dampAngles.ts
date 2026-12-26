import { normalizeAngleRad } from "@blitzkit/core";
import { damp } from "three/src/math/MathUtils.js";
import {
  ANGLE_DAMPING,
  ANGLE_DAMPING_EPSILON,
  ANGLE_DAMPING_MAX_DELTA,
} from "../../config/angleDamping";

/**
 * Eases every angle of `current`, in radians, toward `target` along the
 * shortest way around. Returns whether anything moved.
 */
export function dampAngles<Key extends string>(
  current: Record<Key, number>,
  target: Record<Key, number>,
  delta: number,
) {
  // frames render on demand, so the first delta spans the whole idle time
  const dt = Math.min(delta, ANGLE_DAMPING_MAX_DELTA);
  let moved = false;

  for (const key in target) {
    if (current[key] === target[key]) continue;

    const difference = normalizeAngleRad(target[key] - current[key]);

    if (Math.abs(difference) < ANGLE_DAMPING_EPSILON) {
      current[key] = target[key];
    } else {
      current[key] = damp(
        current[key],
        current[key] + difference,
        ANGLE_DAMPING,
        dt,
      );
    }

    moved = true;
  }

  return moved;
}
