import { CamouflageSlot } from "@blitzkit/core";
import type { ThreeEvent } from "@react-three/fiber";
import { partition } from "lodash-es";
import { Suspense, useMemo, useRef } from "react";
import type { Group } from "three";
import { measureTrackSide } from "../../core/three/measureTrackSide";
import { useCamouflage } from "../../hooks/useCamouflage";
import { useDuelAimDrag } from "../../hooks/useDuelAimDrag";
import { useDuelModel } from "../../hooks/useDuelModel";
import { useDuelModules } from "../../hooks/useDuelModules";
import { useModelNodes } from "../../hooks/useModelNodes";
import { useParticleIntensity } from "../../hooks/useParticleIntensity";
import { useSkin } from "../../hooks/useSkin";
import { useSkinAnimation } from "../../hooks/useSkinAnimation";
import { useTankTransform } from "../../hooks/useTankTransform";
import { useTrackDrag } from "../../hooks/useTrackDrag";
import { Tankopedia } from "../../stores/tankopedia";
import { TankopediaPersistent } from "../../stores/tankopediaPersistent";
import { TankopediaGraphics } from "../../stores/tankopediaPersistent/constants";
import { DuelSide } from "../../types/duelSide";
import { TrackSide } from "../../types/trackSide";
import { TankModelSection } from "../TankModelSection";
import { TankModelTracks } from "../TankModelTracks";

interface TankModelProps {
  // while the lights are down, draws the tank as a flat light shape
  silhouette?: boolean;
}

export function TankModel({ silhouette = false }: TankModelProps) {
  const protagonistTank = Tankopedia.use(
    (state) => state.members[DuelSide.Protagonist].tank,
  );
  const protagonist = useDuelModules(DuelSide.Protagonist);
  const model = useDuelModel(DuelSide.Protagonist);
  const rollWheels = TankopediaPersistent.use(
    (state) => state.graphics !== TankopediaGraphics.Low,
  );

  // Bent and moved on their own, which costs a batch per side
  const moveTracksApart = TankopediaPersistent.use(
    (state) => state.graphics === TankopediaGraphics.High,
  );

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
  const trackNodes = useMemo(() => {
    const [left, right] = partition(
      nodes.tracks,
      (node) => measureTrackSide(node) === TrackSide.Left,
    );

    return new Map([
      [TrackSide.Left, left],
      [TrackSide.Right, right],
    ]);
  }, [nodes]);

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
      {moveTracksApart ? (
        [...trackNodes].map(([side, nodesOfSide]) => {
          const props = {
            nodes: nodesOfSide,
            trackSide: side,
            skins,
            silhouette,
            camouflage,
            onPointerDown: (event: ThreeEvent<PointerEvent>) =>
              dragTrack(event, side),
          };

          return (
            <Suspense key={side} fallback={<TankModelSection {...props} />}>
              <TankModelTracks
                {...props}
                key={protagonistTank}
                tank={protagonistTank}
                wheels={nodes.wheels}
              />
            </Suspense>
          );
        })
      ) : (
        <TankModelSection
          nodes={nodes.tracks}
          // Both scroll together, so either side's will do
          trackSide={TrackSide.Left}
          skins={skins}
          silhouette={silhouette}
          camouflage={camouflage}
          onPointerDown={dragTrack}
        />
      )}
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
        wheelTextureScale={rollWheels ? model.track_texture_scale : undefined}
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
