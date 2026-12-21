import { invalidate, useThree, type ThreeEvent } from "@react-three/fiber";
import { useRef } from "react";
import type { Mesh, MeshStandardMaterial, Texture } from "three";
import { Vector2 } from "three";
import { applyPitchYawLimits } from "../core/blitz/applyPitchYawLimits";
import { modelTransformEvent } from "../core/blitzkit/modelTransform";
import { controlsEnabledEvent } from "../core/controlsEnabled";
import { Tankopedia } from "../stores/tankopedia";
import { TankopediaSandboxTab } from "../stores/tankopediaPersistent/constants";
import { useDuelModels } from "./useDuelModels";
import { getDuelModules } from "./useDuelModules";
import { hasEquipment } from "./useEquipment";

export interface TankDragOptions {
  // dragging scrolls the track textures
  tracks?: boolean;
  // dragging turns the turret
  yaw?: boolean;
  // dragging raises and lowers the gun
  pitch?: boolean;
}

export function useTankDrag({ tracks, yaw, pitch }: TankDragOptions) {
  const models = useDuelModels("protagonist");

  const position = useRef(new Vector2());
  const delta = useRef(new Vector2());
  const pitchAngle = useRef(0);
  const yawAngle = useRef(0);
  const textures = useRef(new Set<Texture | null>());
  const moved = useRef(false);

  const canvas = useThree((state) => state.gl.domElement);
  const rotates = yaw || pitch;

  function handlePointerMove(event: PointerEvent) {
    delta.current.set(event.clientX, event.clientY).sub(position.current);
    position.current.set(event.clientX, event.clientY);

    if (tracks) {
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
      if (!moved.current) {
        moved.current = true;

        Tankopedia.mutate((draft) => {
          draft.shot = undefined;
          draft.highlightArmor = undefined;
        });
      }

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

  return function handlePointerDown(event: ThreeEvent<PointerEvent>) {
    // tracks only scroll while looking at the model, not the armor
    if (
      tracks &&
      Tankopedia.state.loaders.tab.loaded !== TankopediaSandboxTab.Model
    ) {
      return;
    }

    event.stopPropagation();

    if (!tracks && !rotates) return;

    if (tracks) {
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
      moved.current = false;
      pitchAngle.current = modelTransformEvent.last!.pitch;
      yawAngle.current = modelTransformEvent.last!.yaw;
    }

    position.current.set(event.clientX, event.clientY);
    controlsEnabledEvent.dispatch(false);

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
  };
}
