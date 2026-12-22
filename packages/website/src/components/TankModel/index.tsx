import { CamouflageSlot, type CamouflageFashion } from "@blitzkit/core";
import { invalidate, useThree, type ThreeEvent } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import type { Object3D, Texture } from "three";
import { Group, Mesh, MeshStandardMaterial, Vector2 } from "three";
import { applyPitchYawLimits } from "../../core/blitz/applyPitchYawLimits";
import { modelTransformEvent } from "../../core/blitzkit/modelTransform";
import { controlsEnabledEvent } from "../../core/controlsEnabled";
import { useBatchGroups } from "../../hooks/useBatchGroups";
import { useCamouflage } from "../../hooks/useCamouflage";
import { useCamouflageMaterials } from "../../hooks/useCamouflageMaterials";
import { useDuelModels } from "../../hooks/useDuelModels";
import { getDuelModules, useDuelModules } from "../../hooks/useDuelModules";
import { hasEquipment } from "../../hooks/useEquipment";
import { useModelNodes } from "../../hooks/useModelNodes";
import { useParticleIntensity } from "../../hooks/useParticleIntensity";
import { useSilhouette } from "../../hooks/useSilhouette";
import { SkinLoader, useSkin, type Skin } from "../../hooks/useSkin";
import { useSkinAnimation } from "../../hooks/useSkinAnimation";
import { useTankTransform } from "../../hooks/useTankTransform";
import { Tankopedia } from "../../stores/tankopedia";
import { TankopediaDisplay } from "../../stores/tankopediaPersistent/constants";
import { Batch } from "../Batch";

interface SectionProps {
  nodes: Object3D[];
  skins: Skin[];
  silhouette: boolean;
  // dragging scrolls the track textures
  scrollTracks?: boolean;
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
  scrollTracks,
  yaw,
  pitch,
  camouflageSlot,
  camouflage,
}: SectionProps) {
  const models = useDuelModels("protagonist");

  const { groups, parts, materials } = useBatchGroups(nodes, skins);
  const batchMaterials = useMemo(
    () => groups.map(({ material }) => material),
    [groups],
  );

  const position = useRef(new Vector2());
  const delta = useRef(new Vector2());
  const pitchAngle = useRef(0);
  const yawAngle = useRef(0);
  const textures = useRef(new Set<Texture | null>());

  const canvas = useThree((state) => state.gl.domElement);
  const rotates = yaw || pitch;

  function handlePointerMove(event: PointerEvent) {
    delta.current.set(event.clientX, event.clientY).sub(position.current);
    position.current.set(event.clientX, event.clientY);

    if (scrollTracks) {
      const offset =
        delta.current.x / window.innerWidth +
        delta.current.y / window.innerHeight;

      for (const texture of textures.current) {
        if (!texture) continue;
        texture.offset.y += offset;
      }

      invalidate();
    }

    if (rotates) {
      const protagonist = getDuelModules("protagonist").tank;
      const hasImprovedVerticalStabilizer = hasEquipment(
        122,
        protagonist.equipment_preset,
        Tankopedia.state.protagonist.equipment,
      );
      const hasDownImprovedVerticalStabilizer = hasEquipment(
        124,
        protagonist.equipment_preset,
        Tankopedia.state.protagonist.equipment,
      );
      const boundingRect = canvas.getBoundingClientRect();
      const pitchDelta = pitch
        ? delta.current.y * (Math.PI / boundingRect.height)
        : 0;
      const yawDelta = yaw
        ? delta.current.x * (Math.PI / boundingRect.width)
        : 0;

      [pitchAngle.current, yawAngle.current] = applyPitchYawLimits(
        pitchAngle.current - pitchDelta,
        yawAngle.current + yawDelta,
        models.gun.pitch!,
        models.turret.yaw,
        hasImprovedVerticalStabilizer,
        hasDownImprovedVerticalStabilizer,
      );
      modelTransformEvent.dispatch({
        pitch: pitchAngle.current,
        yaw: yawAngle.current,
      });
    }
  }
  function handlePointerUp() {
    controlsEnabledEvent.dispatch(true);

    window.removeEventListener("pointermove", handlePointerMove);
    window.removeEventListener("pointerup", handlePointerUp);
  }
  function handlePointerDown(event: ThreeEvent<PointerEvent>) {
    // tracks only scroll while looking at the model, not the armor
    if (
      scrollTracks &&
      Tankopedia.state.loaders.display.loaded !== TankopediaDisplay.Model
    ) {
      return;
    }

    event.stopPropagation();

    if (!scrollTracks && !rotates) return;

    if (scrollTracks) {
      const material = (event.object as Mesh).material as MeshStandardMaterial;

      textures.current = new Set([
        material.map,
        material.aoMap,
        material.normalMap,
        material.roughnessMap,
        material.metalnessMap,
      ]);
    }

    if (rotates) {
      Tankopedia.mutate((draft) => {
        draft.shot = undefined;
        draft.highlightArmor = undefined;
      });

      pitchAngle.current = modelTransformEvent.last!.pitch;
      yawAngle.current = modelTransformEvent.last!.yaw;
    }

    position.current.set(event.clientX, event.clientY);
    controlsEnabledEvent.dispatch(false);

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
  }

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
  const protagonistTank = Tankopedia.use((state) => state.protagonist.tank);
  const protagonist = useDuelModules("protagonist");

  const turretContainer = useRef<Group>(null!);
  const gunContainer = useRef<Group>(null!);

  const nodes = useModelNodes();
  const skinGltf = useSkin(protagonistTank, SkinLoader.Skin);
  const attachmentGltf = useSkin(protagonistTank, SkinLoader.Attachment);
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
        scrollTracks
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
