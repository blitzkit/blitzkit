import { TrackDefinition, TurretDefinition } from "@blitzkit/protos";
import { invalidate } from "@react-three/fiber";
import type { QuicklimeEvent } from "quicklime";
import { type RefObject, useEffect } from "react";
import { Group } from "three";
import { sceneChangeEvent } from "../core/three/sceneChange";
import {
  modelTransformEvent,
  type ModelTransformEventData,
} from "../core/blitzkit/modelTransform";
import { tankTransform } from "../core/blitzkit/tankTransform";
import { DuelSide } from "../types/duelSide";
import { useDuelModel } from "./useDuelModel";

export function useTankTransform(
  track: TrackDefinition,
  turret: TurretDefinition,
  turretContainer: RefObject<Group>,
  gunContainer: RefObject<Group>,
) {
  const tankModelDefinition = useDuelModel(DuelSide.Protagonist);

  useEffect(() => {
    function handleModelTransform(
      event: QuicklimeEvent<ModelTransformEventData>,
    ) {
      handleModelTransformInner(event.data);
    }

    function handleModelTransformInner(data?: ModelTransformEventData) {
      const yaw = data?.yaw ?? modelTransformEvent.last!.yaw;
      const pitch = data?.pitch ?? modelTransformEvent.last!.pitch;
      const transform = tankTransform(
        tankModelDefinition,
        track.id,
        turret.id,
        pitch,
        yaw,
      );

      gunContainer.current?.position.copy(transform.gunPosition);
      gunContainer.current?.rotation.copy(transform.gunRotation);
      turretContainer.current?.position.copy(transform.turretPosition);
      turretContainer.current?.rotation.copy(transform.turretRotation);

      invalidate();
    }

    handleModelTransformInner();
    sceneChangeEvent.dispatch();

    modelTransformEvent.on(handleModelTransform);

    return () => {
      modelTransformEvent.off(handleModelTransform);
    };
  }, [track, turret]);
}
