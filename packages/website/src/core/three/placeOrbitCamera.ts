import { I_HAT, J_HAT } from "@blitzkit/core";
import { Quaternion, Vector3, type Object3D } from "three";

const HALF_PI = Math.PI / 2;

const offset = new Vector3();
const tilt = new Quaternion();

// puts the camera on a sphere around the center, looking at it
export function placeOrbitCamera(
  camera: Object3D,
  center: Vector3,
  r: number,
  phi: number,
  theta: number,
) {
  offset
    .set(
      Math.sin(phi) * Math.sin(theta),
      Math.cos(phi),
      Math.sin(phi) * Math.cos(theta),
    )
    .multiplyScalar(r);
  camera.position.copy(center).add(offset);

  tilt.setFromAxisAngle(I_HAT, phi - HALF_PI);
  camera.quaternion.setFromAxisAngle(J_HAT, theta).multiply(tilt);
}
