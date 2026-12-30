import type { Object3D } from "three";
import type { MapBatches } from "./batching";
import type { MapNodeExtras } from "./extras";

export function hideSpawnTanks(scene: Object3D, batches: MapBatches) {
  for (const node of scene.children) {
    const { spawn } = node.userData as MapNodeExtras;

    if (spawn !== undefined) batches.setHidden(node, true);
  }
}
