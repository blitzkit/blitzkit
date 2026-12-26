import { CamouflageSlot } from "@blitzkit/core";
import { useMemo, useRef } from "react";
import type { Group } from "three";
import { useCamouflage } from "../../hooks/useCamouflage";
import { useDuelAimDrag } from "../../hooks/useDuelAimDrag";
import { useDuelModules } from "../../hooks/useDuelModules";
import { useModelNodes } from "../../hooks/useModelNodes";
import { useParticleIntensity } from "../../hooks/useParticleIntensity";
import { useSkin } from "../../hooks/useSkin";
import { useSkinAnimation } from "../../hooks/useSkinAnimation";
import { useTankTransform } from "../../hooks/useTankTransform";
import { useTrackDrag } from "../../hooks/useTrackDrag";
import { Tankopedia } from "../../stores/tankopedia";
import { DuelSide } from "../../types/duelSide";
import { TrackSide } from "../../types/trackSide";
import { TankModelSection } from "../TankModelSection";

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
  const { dragTurret, dragGun } = useDuelAimDrag(turretContainer, gunContainer);
  const dragTrack = useTrackDrag();

  useSkinAnimation(skins);
  useParticleIntensity(skins);

  return (
    <>
      <TankModelSection
        nodes={nodes.tracks}
        // Both sides scroll together, so either one's will do
        trackSide={TrackSide.Left}
        skins={skins}
        silhouette={silhouette}
        camouflage={camouflage}
        onPointerDown={dragTrack}
      />
      <TankModelSection
        nodes={nodes.hull}
        skins={skins}
        silhouette={silhouette}
        camouflage={camouflage}
        camouflageSlot={CamouflageSlot.Hull}
      />
      <TankModelSection
        nodes={nodes.wheels}
        skins={skins}
        silhouette={silhouette}
        camouflage={camouflage}
      />

      <group ref={turretContainer}>
        <TankModelSection
          nodes={nodes.turret}
          skins={skins}
          silhouette={silhouette}
          camouflage={camouflage}
          camouflageSlot={CamouflageSlot.Turret}
          onPointerDown={dragTurret}
        />

        <group ref={gunContainer}>
          <TankModelSection
            nodes={nodes.gun}
            skins={skins}
            silhouette={silhouette}
            camouflage={camouflage}
            camouflageSlot={CamouflageSlot.Gun}
            onPointerDown={dragGun}
          />
          <TankModelSection
            nodes={nodes.mask}
            skins={skins}
            silhouette={silhouette}
            camouflage={camouflage}
            camouflageSlot={CamouflageSlot.Mask}
            onPointerDown={dragGun}
          />
        </group>
      </group>
    </>
  );
}
