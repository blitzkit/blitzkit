import { useMemo, useRef } from "react";
import type { Object3D } from "three";
import { Group } from "three";
import { useBatchGroups } from "../../hooks/useBatchGroups";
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
}

function Section({
  nodes,
  skins,
  silhouette,
  tracks,
  yaw,
  pitch,
}: SectionProps) {
  const { groups, parts, materials } = useBatchGroups(nodes, skins);
  const handlePointerDown = useTankDrag({ tracks, yaw, pitch });

  // also fades emissive parts with the lights
  useSilhouette(silhouette, materials);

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
  const hullNodes = useMemo(() => [...nodes.hull, ...nodes.wheels], [nodes]);
  const gunNodes = useMemo(() => [...nodes.gun, ...nodes.mask], [nodes]);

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
        tracks
      />
      <Section nodes={hullNodes} skins={skins} silhouette={silhouette} />

      <group ref={turretContainer}>
        <Section
          nodes={nodes.turret}
          skins={skins}
          silhouette={silhouette}
          yaw
        />

        <group ref={gunContainer}>
          <Section
            nodes={gunNodes}
            skins={skins}
            silhouette={silhouette}
            yaw
            pitch
          />
        </group>
      </group>
    </>
  );
}
