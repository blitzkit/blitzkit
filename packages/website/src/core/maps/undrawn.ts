import { Bone, Mesh, type Object3D } from "three";
import type { MapBatches } from "./batching";
import type { MapMaterialExtras } from "./extras";

export interface UndrawnNodes {
  restore(): void;
}

// Takes the nodes that draw nothing themselves out of the scene, since the
// renderer walks all of it every frame. They still point to their parents, so
// their place can be looked up, and are left whole, so they can be walked from
// themselves.
export function detachUndrawn(scene: Object3D, batches: MapBatches) {
  const drawn = new Set<Object3D>();
  const detached: Object3D[] = [];

  function isDrawn(object: Object3D) {
    if (object instanceof Bone) return true;
    if (!(object instanceof Mesh) || batches.has(object)) return false;

    const { kind } = object.material.userData as MapMaterialExtras;

    return kind !== "collision";
  }

  function detach(parent: Object3D) {
    const kept: Object3D[] = [];

    for (const child of parent.children) {
      if (drawn.has(child)) {
        kept.push(child);
        detach(child);
      } else {
        detached.push(child);
      }
    }

    parent.children = kept;
  }

  scene.traverse((object) => {
    if (!isDrawn(object)) return;

    let current: Object3D | null = object;

    while (current !== null && !drawn.has(current)) {
      drawn.add(current);
      current = current.parent;
    }
  });

  detach(scene);

  return {
    restore() {
      for (const object of detached) object.parent!.children.push(object);
    },
  } satisfies UndrawnNodes;
}
