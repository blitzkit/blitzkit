import { Vector3 } from "three";
import {
  MAP_INITIAL_CAMERA_DISTANCE,
  MAP_INITIAL_CAMERA_HEIGHT,
} from "../../config/maps";

export function initialCamera(extent: number) {
  return new Vector3(
    0,
    extent * MAP_INITIAL_CAMERA_HEIGHT,
    extent * MAP_INITIAL_CAMERA_DISTANCE,
  );
}
