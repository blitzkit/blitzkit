import type { MapGameMode } from "@blitzkit/core";
import type { Object3D } from "three";
import type { MapBatches } from "./batching";
import type { MapNodeExtras, MapSceneExtras } from "./extras";

export interface BaseFlag {
  node: Object3D;
  mode: MapGameMode;
}

export function collectBaseFlags(scene: Object3D) {
  const { bases } = scene.userData as MapSceneExtras;
  const flags: BaseFlag[] = [];

  for (const node of scene.children) {
    const { base } = node.userData as MapNodeExtras;

    if (base === undefined) continue;

    flags.push({ node, mode: bases![base].mode });
  }

  return flags;
}

// Shows only the flags of the given mode's bases, or none for null
export function showBaseFlags(
  flags: BaseFlag[],
  batches: MapBatches,
  mode: MapGameMode | null,
) {
  for (const flag of flags) batches.setHidden(flag.node, flag.mode !== mode);
}
