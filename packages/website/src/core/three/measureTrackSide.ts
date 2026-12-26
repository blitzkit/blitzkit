import { Vector3, type Object3D } from "three";
import { TrackSide } from "../../types/trackSide";
import { measureNodes } from "./measureNodes";

// The side a track or wheel node is on. The model faces -Z, so its left is -X.
export function measureTrackSide(node: Object3D) {
  const { x } = measureNodes([node]).getCenter(new Vector3());

  return x < 0 ? TrackSide.Left : TrackSide.Right;
}
