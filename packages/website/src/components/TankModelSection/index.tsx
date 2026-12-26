import type { CamouflageSlot } from "@blitzkit/core";
import type { ThreeEvent } from "@react-three/fiber";
import type { BatchedMesh, Object3D } from "three";
import { stopPropagation } from "../../core/three/stopPropagation";
import { useBatchGroups } from "../../hooks/useBatchGroups";
import type { Camouflage } from "../../hooks/useCamouflage";
import { useCamouflageMaterials } from "../../hooks/useCamouflageMaterials";
import { useSilhouette } from "../../hooks/useSilhouette";
import type { Skin } from "../../hooks/useSkin";
import { useTrackScroll } from "../../hooks/useTrackScroll";
import {
  useTrackSuspension,
  type TrackSuspension,
} from "../../hooks/useTrackSuspension";
import { useWheelRotation } from "../../hooks/useWheelRotation";
import type { TrackSide } from "../../types/trackSide";
import { Batch } from "../Batch";

interface TankModelSectionProps {
  nodes: Object3D[];
  skins: Skin[];
  silhouette: boolean;
  camouflage?: Camouflage;
  // the part's slot in the game's HullSkeleton, which takes camouflages
  // differently from the wheels and chassis
  camouflageSlot?: CamouflageSlot;
  // scrolls the textures along with the tracks of a side
  trackSide?: TrackSide;
  // rolls the nodes as wheels, by the track texture heights per meter
  wheelTextureScale?: number;
  // bends the nodes as tracks
  trackSuspension?: TrackSuspension;
  onPointerDown?: (event: ThreeEvent<PointerEvent>) => void;
}

// Part of a tank's visual model, batched by material
export function TankModelSection({
  nodes,
  skins,
  silhouette,
  camouflage,
  camouflageSlot,
  trackSide,
  wheelTextureScale,
  trackSuspension,
  onPointerDown = stopPropagation,
}: TankModelSectionProps) {
  const batchGroups = useBatchGroups(nodes, skins);
  const { parts, materials } = batchGroups;
  const { groups, batchRefs: trackBatchRefs } = useTrackSuspension(
    batchGroups.groups,
    trackSuspension,
  );
  const { batchRefs, partRefs } = useWheelRotation(
    groups,
    parts,
    wheelTextureScale,
  );

  useTrackScroll(materials, trackSide);
  // also fades emissive parts with the lights
  useSilhouette(silhouette, materials);
  useCamouflageMaterials(batchGroups.groups, camouflageSlot, camouflage);

  return (
    <group onPointerDown={onPointerDown}>
      {groups.map(({ material, items }, index) => (
        <Batch
          key={material.uuid}
          ref={(batch: BatchedMesh | null) => {
            batchRefs.current[index] = batch;
            trackBatchRefs.current[index] = batch;
          }}
          items={items}
          material={material}
          castShadow
          receiveShadow
        />
      ))}

      {parts.map(({ part, matrix }, index) => (
        <group
          key={part.uuid}
          ref={(group) => {
            partRefs.current[index] = group;
          }}
          matrix={matrix}
          matrixAutoUpdate={false}
        >
          <primitive object={part} />
        </group>
      ))}
    </group>
  );
}
