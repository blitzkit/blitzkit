import type { Vector3 } from "three";
import { MAP_FLAG_PHI, MAP_FLAG_R } from "../../config/mapCamera";
import type { Orbit } from "../../types/orbit";

// Looks at a flag from the side of the middle of the map
export function flagOrbit(flag: Vector3, middle: Vector3) {
  return {
    angles: {
      phi: MAP_FLAG_PHI,
      theta: Math.atan2(middle.x - flag.x, middle.z - flag.z),
    },
    r: MAP_FLAG_R,
    center: flag,
  } satisfies Orbit;
}
