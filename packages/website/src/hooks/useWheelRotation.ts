import { invalidate } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import {
  Matrix4,
  type Vector3,
  type BatchedMesh,
  type Group,
  type Object3D,
} from "three";
import { trackScrollEvents } from "../core/blitzkit/trackScroll";
import { measureTrackSide } from "../core/three/measureTrackSide";
import { measureWheel } from "../core/three/measureWheel";
import { sceneChangeEvent } from "../core/three/sceneChange";
import type { TrackSide } from "../types/trackSide";
import type { BatchGroup, SkinPart } from "./useBatchGroups";

interface Wheel {
  center: Vector3;
  radius: number;
  side: TrackSide;
  rotation: Matrix4;
}

/**
 * Rolls wheels along with the scrolled tracks of their side like the client's `TankVisual`,
 * which turns each wheel by distance / radius and scrolls the track by
 * distance * textureScale. The scale is undefined when the nodes aren't wheels.
 */
export function useWheelRotation(
  groups: BatchGroup[],
  parts: SkinPart[],
  textureScale: number | undefined,
) {
  const batchRefs = useRef<(BatchedMesh | null)[]>([]);
  const partRefs = useRef<(Group | null)[]>([]);

  useEffect(() => {
    if (textureScale === undefined) return;

    const distancePerScroll = 1 / textureScale;
    const wheels = new Map<Object3D, Wheel>();
    const matrix = new Matrix4();

    for (const { root } of [
      ...groups.flatMap(({ items }) => items),
      ...parts,
    ]) {
      if (wheels.has(root)) continue;

      const { center, radius } = measureWheel(root);

      const side = measureTrackSide(root);
      const rotation = new Matrix4();

      wheels.set(root, { center, radius, side, rotation });
    }

    function rotate() {
      for (const { center, radius, side, rotation } of wheels.values()) {
        const scroll = trackScrollEvents.get(side)!.last!;
        // the texture moves against its offset
        const distance = -scroll * distancePerScroll;

        rotation
          .makeRotationX(distance / radius)
          .multiply(matrix.makeTranslation(-center.x, -center.y, -center.z))
          .premultiply(matrix.makeTranslation(center.x, center.y, center.z));
      }

      groups.forEach(({ items }, groupIndex) => {
        const batch = batchRefs.current[groupIndex]!;

        // instance ids follow the order of the items
        items.forEach((item, instanceId) => {
          const { rotation } = wheels.get(item.root)!;

          batch.setMatrixAt(
            instanceId,
            matrix.multiplyMatrices(rotation, item.matrix),
          );
        });
      });

      parts.forEach((part, index) => {
        const group = partRefs.current[index]!;
        const { rotation } = wheels.get(part.root)!;

        group.matrix.multiplyMatrices(rotation, part.matrix);
        group.matrixWorldNeedsUpdate = true;
      });

      invalidate();
      sceneChangeEvent.dispatch();
    }

    rotate();
    for (const event of trackScrollEvents.values()) event.on(rotate);

    return () => {
      for (const event of trackScrollEvents.values()) event.off(rotate);
    };
  }, [groups, parts, textureScale]);

  return { batchRefs, partRefs };
}
