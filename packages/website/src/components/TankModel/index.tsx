import { CamouflageSlot, type CamouflageFashion } from "@blitzkit/core";
import { useMemo, useRef } from "react";
import type { Object3D } from "three";
import { Group } from "three";
import { useBatchGroups } from "../../hooks/useBatchGroups";
import { useCamouflage } from "../../hooks/useCamouflage";
import { useCamouflageMaterials } from "../../hooks/useCamouflageMaterials";
import { useDuelModules } from "../../hooks/useDuelModules";
import { useModelNodes } from "../../hooks/useModelNodes";
import { useParticleIntensity } from "../../hooks/useParticleIntensity";
import { useSilhouette } from "../../hooks/useSilhouette";
import { useSkin, type Skin } from "../../hooks/useSkin";
import { useSkinAnimation } from "../../hooks/useSkinAnimation";
import { useTankDrag } from "../../hooks/useTankDrag";
import { useTankTransform } from "../../hooks/useTankTransform";
import { Tankopedia } from "../../stores/tankopedia";
import { DuelSide } from "../../types/duelSide";
import { Batch } from "../Batch";

interface SectionProps {
  nodes: Object3D[];
  skins: Skin[];
  silhouette: boolean;
  // dragging scrolls the track textures
  tracks?: boolean;
  // dragging turns the turret
  yaw?: boolean;
  // dragging raises and lowers the gun
  pitch?: boolean;
  // the part's slot in the game's HullSkeleton, which takes camouflages
  // differently from the wheels and chassis
  camouflageSlot?: CamouflageSlot;
  camouflage?: CamouflageFashion;
}

function Section({
  nodes,
  skins,
  silhouette,
  tracks,
  yaw,
  pitch,
  camouflageSlot,
  camouflage,
}: SectionProps) {
  const { groups, parts, materials } = useBatchGroups(nodes, skins);
  const batchMaterials = useMemo(
    () => groups.map(({ material }) => material),
    [groups],
  );
  const handlePointerDown = useTankDrag({ tracks, yaw, pitch });

  // also fades emissive parts with the lights
  useSilhouette(silhouette, materials);
  useCamouflageMaterials(batchMaterials, camouflageSlot, camouflage);

  return (
    <group onPointerDown={handlePointerDown}>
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

interface TankModelProps {
  // while the lights are down, draws the tank as a flat light shape
  silhouette?: boolean;
}

export function TankModel({ silhouette = false }: TankModelProps) {
  const protagonistTank = Tankopedia.use(
    (state) => state.members[DuelSide.Protagonist].tank,
  );
  const protagonist = useDuelModules(DuelSide.Protagonist);

  const turretContainer = useRef<Group>(null!);
  const gunContainer = useRef<Group>(null!);

  const nodes = useModelNodes();
  const skinGltf = useSkin(protagonistTank);
  const attachmentGltf = useSkin(protagonistTank, "attachment");
  const skins = useMemo(
    () => [skinGltf, attachmentGltf].filter((skin) => skin !== undefined),
    [skinGltf, attachmentGltf],
  );
  const camouflage = useCamouflage();

  useTankTransform(
    protagonist.track,
    protagonist.turret,
    turretContainer,
    gunContainer,
  );
  useSkinAnimation(skins);
  useParticleIntensity(skins);

  return (
    <>
      <Section
        nodes={nodes.tracks}
        skins={skins}
        silhouette={silhouette}
        camouflage={camouflage}
        tracks
      />
      <Section
        nodes={nodes.hull}
        skins={skins}
        silhouette={silhouette}
        camouflage={camouflage}
        camouflageSlot={CamouflageSlot.Hull}
      />
      <Section
        nodes={nodes.wheels}
        skins={skins}
        silhouette={silhouette}
        camouflage={camouflage}
      />

      <group ref={turretContainer}>
        <Section
          nodes={nodes.turret}
          skins={skins}
          silhouette={silhouette}
          camouflage={camouflage}
          yaw
          camouflageSlot={CamouflageSlot.Turret}
        />

        <group ref={gunContainer}>
          <Section
            nodes={nodes.gun}
            skins={skins}
            silhouette={silhouette}
            camouflage={camouflage}
            yaw
            pitch
            camouflageSlot={CamouflageSlot.Gun}
          />
          <Section
            nodes={nodes.mask}
            skins={skins}
            silhouette={silhouette}
            camouflage={camouflage}
            yaw
            pitch
            camouflageSlot={CamouflageSlot.Mask}
          />
        </group>
      </group>
    </>
  );
}
