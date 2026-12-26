import { Vector2, Vector3, type Camera } from "three";

// Pixels a point moves by on the canvas, positive down, per unit of a motion in
// world space
export function screenMotion(
  camera: Camera,
  canvas: HTMLElement,
  point: Vector3,
  motion: Vector3,
) {
  const position = point.clone().applyMatrix4(camera.matrixWorldInverse);
  const velocity = motion
    .clone()
    .transformDirection(camera.matrixWorldInverse)
    .multiplyScalar(motion.length());

  const depth = -position.z;
  const scaleX =
    (camera.projectionMatrix.elements[0] * canvas.clientWidth) / 2 / depth;
  const scaleY =
    (camera.projectionMatrix.elements[5] * canvas.clientHeight) / 2 / depth;
  const approach = velocity.z / depth;

  return new Vector2(
    scaleX * (velocity.x + position.x * approach),
    -scaleY * (velocity.y + position.y * approach),
  );
}
