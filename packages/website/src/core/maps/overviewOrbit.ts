import { Vector3, type Box3 } from "three";
import { MAP_INITIAL_PHI } from "../../config/mapCamera";
import type { Orbit } from "../../types/orbit";

// Fits the depth of the map in view
export function overviewOrbit(bounds: Box3, ground: number) {
  const center = bounds.getCenter(new Vector3()).setY(ground);
  const depth = bounds.max.z - bounds.min.z;

  return {
    angles: { phi: MAP_INITIAL_PHI, theta: 0 },
    r: depth / 2 / Math.sin(MAP_INITIAL_PHI),
    center,
  } satisfies Orbit;
}
