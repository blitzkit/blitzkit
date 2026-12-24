import { Bone, type Object3D } from "three";

// a skeleton's bones sit right under whatever it moves
export function isAnimated(object: Object3D) {
  return object.children.some((child) => child instanceof Bone);
}
