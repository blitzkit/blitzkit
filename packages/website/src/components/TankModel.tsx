import {
  invalidate,
  useThree,
  type ObjectMap,
  type ThreeEvent,
} from "@react-three/fiber";
import type { QuicklimeEvent } from "quicklime";
import { useRef } from "react";
import type { Texture } from "three";
import { Group, Mesh, MeshStandardMaterial, Vector2 } from "three";
import { applyPitchYawLimits } from "../core/blitz/applyPitchYawLimits";
import { hasEquipment } from "../core/blitzkit/hasEquipment";
import { modelTransformEvent } from "../core/blitzkit/modelTransform";
import { controlsEnabledEvent } from "../core/controlsEnabled";
import { useBatched } from "../hooks/useBatched";
import { useModel } from "../hooks/useModel";
import { useSkin, type Skin } from "../hooks/useSkin";
import { useSkinAnimation } from "../hooks/useSkinAnimation";
import { useTankModelDefinition } from "../hooks/useTankModelDefinition";
import { useTankTransform } from "../hooks/useTankTransform";
import { Duel } from "../stores/duel";
import { Tankopedia } from "../stores/tankopedia";
import { TankopediaDisplay } from "../stores/tankopediaPersistent/constants";
import { ModelTankWrapper } from "./Armor/components/ModelTankWrapper";
import { transitionEvent } from "./Tankopedia/HeroSection/components/TankSandbox/components/Lighting";

interface SectionProps {
  map: ObjectMap;
  skins: Skin[];
}

// emissive parts fade with the lights instead of glowing in the dark
function fadeEmissive(materials: MeshStandardMaterial[]) {
  const emissiveMaterials = materials.filter(
    (material) => material.emissiveMap
  );

  function applyIntensity(intensity: number) {
    for (const material of emissiveMaterials) {
      material.emissiveIntensity = intensity;
    }
  }

  function handleTransitionEvent(event: QuicklimeEvent<number>) {
    applyIntensity(event.data);
  }

  applyIntensity(transitionEvent.last!);
  transitionEvent.on(handleTransitionEvent);

  return () => {
    transitionEvent.off(handleTransitionEvent);
  };
}

function Tracks({ map, skins }: SectionProps) {
  const Batched = useBatched(map, true, skins);

  const position = useRef(new Vector2());
  const delta = useRef(new Vector2());

  const textures = useRef(new Set<Texture | null>());

  function handlePointerMove(event: PointerEvent) {
    delta.current.set(event.clientX, event.clientY).sub(position.current);
    position.current.set(event.clientX, event.clientY);

    const deltaX = delta.current.x / window.innerWidth;
    const deltaY = delta.current.y / window.innerHeight;

    const offset = deltaX + deltaY;

    for (const texture of textures.current) {
      if (!texture) continue;
      texture.offset.y += offset;
    }

    invalidate();
  }
  function handlePointerUp() {
    controlsEnabledEvent.dispatch(true);

    window.removeEventListener("pointermove", handlePointerMove);
    window.removeEventListener("pointerup", handlePointerUp);
  }
  function handlePointerDown(event: ThreeEvent<PointerEvent>) {
    if (Tankopedia.state.display !== TankopediaDisplay.Model) {
      return;
    }

    const material = (event.object as Mesh).material as MeshStandardMaterial;

    textures.current = new Set([
      material.map,
      material.aoMap,
      material.normalMap,
      material.roughnessMap,
      material.metalnessMap,
    ]);

    position.current.set(event.clientX, event.clientY);
    event.stopPropagation();

    controlsEnabledEvent.dispatch(false);

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
  }

  return (
    <Batched
      onMaterials={fadeEmissive}
      onPointerDown={handlePointerDown}
      slicer={(node) => {
        return node.name.startsWith("chassis_track_");
      }}
    />
  );
}

function Hull({ map, skins }: SectionProps) {
  const Batched = useBatched(map, true, skins);

  function handlePointerDown(event: ThreeEvent<PointerEvent>) {
    event.stopPropagation();
  }

  return (
    <Batched
      onMaterials={fadeEmissive}
      onPointerDown={handlePointerDown}
      slicer={(node) => {
        const isHull = node.name === "hull";
        const isWheel = node.name.startsWith("chassis_wheel_");

        return isHull || isWheel;
      }}
    />
  );
}

function Turret({ map, skins }: SectionProps) {
  const turret = Duel.use((state) => state.protagonist.turret);
  const gun = Duel.use((state) => state.protagonist.gun);

  const tankModelDefinition = useTankModelDefinition();
  const turretModelDefinition = tankModelDefinition.turrets[turret.id];
  const gunModelDefinition = turretModelDefinition.guns[gun.id];

  const Batched = useBatched(map, true, skins);

  const position = useRef(new Vector2());
  const delta = useRef(new Vector2());

  const canvas = useThree((state) => state.gl.domElement);

  function onPointerDown(event: ThreeEvent<PointerEvent>) {
    event.stopPropagation();

    position.current.set(event.clientX, event.clientY);

    controlsEnabledEvent.dispatch(false);
    Tankopedia.mutate((draft) => {
      draft.shot = undefined;
      draft.highlightArmor = undefined;
    });
    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
  }
  function handlePointerMove(event: PointerEvent) {
    const hasImprovedVerticalStabilizer = hasEquipment(
      122,
      Duel.state.protagonist.tank.equipment_preset,
      Duel.state.protagonist.equipmentMatrix
    );
    const hasDownImprovedVerticalStabilizer = hasEquipment(
      124,
      Duel.state.protagonist.tank.equipment_preset,
      Duel.state.protagonist.equipmentMatrix
    );
    const boundingRect = canvas.getBoundingClientRect();

    delta.current.set(event.clientX, event.clientY).sub(position.current);
    position.current.set(event.clientX, event.clientY);

    const [pitch, yaw] = applyPitchYawLimits(
      modelTransformEvent.last!.pitch,
      modelTransformEvent.last!.yaw +
        delta.current.x * (Math.PI / boundingRect.width),
      gunModelDefinition.pitch!,
      turretModelDefinition.yaw,
      hasImprovedVerticalStabilizer,
      hasDownImprovedVerticalStabilizer
    );
    modelTransformEvent.dispatch({ pitch, yaw });
  }
  function handlePointerUp() {
    controlsEnabledEvent.dispatch(true);
    window.removeEventListener("pointermove", handlePointerMove);
    window.removeEventListener("pointerup", handlePointerUp);
  }

  return (
    <Batched
      onMaterials={fadeEmissive}
      onPointerDown={onPointerDown}
      slicer={(node) => {
        const isCurrentTurret =
          node.name ===
          `turret_${turretModelDefinition.model_id
            .toString()
            .padStart(2, "0")}`;

        return isCurrentTurret;
      }}
    />
  );
}

function Gun({ map, skins }: SectionProps) {
  const Batched = useBatched(map, true, skins);

  const turret = Duel.use((state) => state.protagonist.turret);
  const gun = Duel.use((state) => state.protagonist.gun);

  const tankModelDefinition = useTankModelDefinition();
  const turretModelDefinition = tankModelDefinition.turrets[turret.id];
  const gunModelDefinition = turretModelDefinition.guns[gun.id];

  const position = useRef(new Vector2());
  const delta = useRef(new Vector2());
  const pitch = useRef(0);
  const yaw = useRef(0);

  const canvas = useThree((state) => state.gl.domElement);

  function handlePointerMove(event: PointerEvent) {
    const hasImprovedVerticalStabilizer = hasEquipment(
      122,
      Duel.state.protagonist.tank.equipment_preset,
      Duel.state.protagonist.equipmentMatrix
    );
    const hasDownImprovedVerticalStabilizer = hasEquipment(
      124,
      Duel.state.protagonist.tank.equipment_preset,
      Duel.state.protagonist.equipmentMatrix
    );
    const boundingRect = canvas.getBoundingClientRect();
    delta.current.set(event.clientX, event.clientY).sub(position.current);
    position.current.set(event.clientX, event.clientY);

    [pitch.current, yaw.current] = applyPitchYawLimits(
      pitch.current - delta.current.y * (Math.PI / boundingRect.height),
      yaw.current + delta.current.x * (Math.PI / boundingRect.width),
      gunModelDefinition.pitch!,
      turretModelDefinition.yaw,
      hasImprovedVerticalStabilizer,
      hasDownImprovedVerticalStabilizer
    );
    modelTransformEvent.dispatch({ pitch: pitch.current, yaw: yaw.current });
  }
  function handlePointerUp() {
    controlsEnabledEvent.dispatch(true);
    window.removeEventListener("pointermove", handlePointerMove);
    window.removeEventListener("pointerup", handlePointerUp);
  }
  function onPointerDown(event: ThreeEvent<PointerEvent>) {
    event.stopPropagation();

    controlsEnabledEvent.dispatch(false);
    Tankopedia.mutate((draft) => {
      draft.shot = undefined;
      draft.highlightArmor = undefined;
    });

    position.current.set(event.clientX, event.clientY);
    pitch.current = modelTransformEvent.last!.pitch;
    yaw.current = modelTransformEvent.last!.yaw;

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
  }

  return (
    <Batched
      onMaterials={fadeEmissive}
      onPointerDown={onPointerDown}
      slicer={(node) => {
        const isCurrentMantlet =
          node.name ===
          `gun_${gunModelDefinition.model_id.toString().padStart(2, "0")}_mask`;
        const isCurrentGun =
          node.name ===
          `gun_${gunModelDefinition.model_id.toString().padStart(2, "0")}`;

        return isCurrentGun || isCurrentMantlet;
      }}
    />
  );
}

export function TankModel() {
  const protagonist = Duel.use((draft) => draft.protagonist);

  const track = Duel.use((state) => state.protagonist.track);
  const turret = Duel.use((state) => state.protagonist.turret);

  const hullContainer = useRef<Group>(null);
  const turretContainer = useRef<Group>(null!);
  const gunContainer = useRef<Group>(null!);

  const { gltf } = useModel(protagonist.tank.id);
  const skinGltf = useSkin(protagonist.tank.id);
  const attachmentGltf = useSkin(protagonist.tank.id, "attachment");
  const skins = [skinGltf, attachmentGltf].filter((skin) => skin !== undefined);

  useTankTransform(track, turret, turretContainer, gunContainer);
  useSkinAnimation(skins);

  return (
    <ModelTankWrapper ref={hullContainer}>
      <Tracks map={gltf} skins={skins} />
      <Hull map={gltf} skins={skins} />

      <group ref={turretContainer}>
        <Turret map={gltf} skins={skins} />

        <group ref={gunContainer}>
          <Gun map={gltf} skins={skins} />
        </group>
      </group>
    </ModelTankWrapper>
  );
}
