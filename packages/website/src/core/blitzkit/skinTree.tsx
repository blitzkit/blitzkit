import type { Object3D } from "three";

// names get sanitized and made unique on load
export function nameOf(object3d: Object3D): string {
  return object3d.userData.name ?? object3d.name;
}
