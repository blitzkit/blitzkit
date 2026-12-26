import type { CamouflageSlot } from "@blitzkit/core";
import type { ThreeEvent } from "@react-three/fiber";
import type { Object3D } from "three";
import { stopPropagation } from "../../core/three/stopPropagation";
import { useBatchGroups } from "../../hooks/useBatchGroups";
import type { Camouflage } from "../../hooks/useCamouflage";
import { useCamouflageMaterials } from "../../hooks/useCamouflageMaterials";
import { useSilhouette } from "../../hooks/useSilhouette";
import type { Skin } from "../../hooks/useSkin";
import { useTrackScroll } from "../../hooks/useTrackScroll";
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
  onPointerDown = stopPropagation,
}: TankModelSectionProps) {
  const { groups, parts, materials } = useBatchGroups(nodes, skins);

  useTrackScroll(materials, trackSide);
  // also fades emissive parts with the lights
  useSilhouette(silhouette, materials);
  useCamouflageMaterials(groups, camouflageSlot, camouflage);

  return (
    <group onPointerDown={onPointerDown}>
      {groups.map(({ material, items }) => (
        <Batch
          key={material.uuid}
          items={items}
          material={material}
          castShadow
          receiveShadow
        />
      ))}

      {parts.map(({ part, matrix }) => (
        <group key={part.uuid} matrix={matrix} matrixAutoUpdate={false}>
          <primitive object={part} />
        </group>
      ))}
    </group>
  );
}
