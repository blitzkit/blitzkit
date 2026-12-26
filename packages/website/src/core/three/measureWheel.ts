import { Box3, Vector3, type Object3D } from "three";

// Wheel nodes all sit at the tank's origin, so the axle is the middle of the
// geometry
export function measureWheel(wheel: Object3D) {
  const box = new Box3().setFromObject(wheel);

  return {
    box,
    center: box.getCenter(new Vector3()),
    radius: (box.max.y - box.min.y) / 2,
  };
}
