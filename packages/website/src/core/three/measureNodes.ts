import { Box3, type Object3D } from "three";

export function measureNodes(nodes: Object3D[]) {
  const box = new Box3();

  for (const node of nodes) box.expandByObject(node);

  return box;
}
