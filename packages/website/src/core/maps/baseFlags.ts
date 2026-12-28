import type { MapGameMode } from "@blitzkit/core";
import type { Object3D } from "three";
import type { MapBatches } from "./batching";
import type { MapNodeExtras, MapSceneExtras } from "./extras";

// Shows only the flags of the given mode's bases, or none for null
export function showBaseFlags(
  scene: Object3D,
  batches: MapBatches,
  mode: MapGameMode | null,
) {
  const { bases } = scene.userData as MapSceneExtras;

  for (const node of scene.children) {
    const { base } = node.userData as MapNodeExtras;

    if (base === undefined) continue;

    batches.setHidden(node, bases![base].mode !== mode);
  }
}
