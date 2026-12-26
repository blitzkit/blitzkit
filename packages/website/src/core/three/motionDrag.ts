import { Vector3, type Camera, type Vector2 } from "three";
import {
  DRAG_DAMPING,
  DRAG_MIN_FORESHORTENING,
} from "../../config/pointerDrag";
import { screenMotion } from "./screenMotion";

// Drives a value so that a grabbed point, which moves by `motion` in world space
// per unit of it, follows the pointer. Returns a function that turns the pixels
// the pointer moved into a change of the value
export function motionDrag(
  camera: Camera,
  canvas: HTMLElement,
  point: Vector3,
  motion: Vector3,
) {
  const sideways = new Vector3()
    .setFromMatrixColumn(camera.matrixWorld, 0)
    .setLength(motion.length());

  const direction = screenMotion(camera, canvas, point, motion);
  const fullSpeed = screenMotion(camera, canvas, point, sideways).length();
  const speed = Math.max(
    direction.length(),
    DRAG_MIN_FORESHORTENING * fullSpeed,
  );

  direction.setLength(speed);

  return (delta: Vector2) =>
    delta.dot(direction) / (speed ** 2 + DRAG_DAMPING ** 2);
}
