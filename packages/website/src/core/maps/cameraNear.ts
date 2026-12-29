import type { PerspectiveCamera } from "three";
import {
  MAP_CAMERA_NEAR,
  MAP_CAMERA_NEAR_DISTANCE_SCALE,
  MAP_CAMERA_NEAR_HEIGHT_SCALE,
} from "../../config/maps";
import type { OrbitRig } from "../three/orbitRig";

// Depth loses precision with the square of the distance over this, which makes
// surfaces close to each other flicker from afar
export function cameraNear({ position }: PerspectiveCamera, rig: OrbitRig) {
  if (rig.ground === null) return MAP_CAMERA_NEAR;

  const height = position.y - rig.ground(position.x, position.z);

  return Math.max(
    MAP_CAMERA_NEAR,
    Math.min(
      rig.displayed.r * MAP_CAMERA_NEAR_DISTANCE_SCALE,
      height * MAP_CAMERA_NEAR_HEIGHT_SCALE,
    ),
  );
}
