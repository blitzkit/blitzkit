import { Box3, type Object3D } from "three";

export function topCenter(object: Object3D) {
  const { min, max } = new Box3().setFromObject(object);

  return min.clone().add(max).divideScalar(2).setY(max.y);
}
