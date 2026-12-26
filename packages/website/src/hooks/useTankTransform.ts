import { TrackDefinition, TurretDefinition } from "@blitzkit/protos";
import { invalidate } from "@react-three/fiber";
import type { QuicklimeEvent } from "quicklime";
import { type RefObject, useLayoutEffect } from "react";
import { Group } from "three";
import { sceneChangeEvent } from "../core/three/sceneChange";
import {
  displayedModelTransformEvent,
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

  // Before the next frame, or the parts would show at the origin
  useLayoutEffect(() => {
    function handleModelTransform(
      event: QuicklimeEvent<ModelTransformEventData>,
    ) {
      handleModelTransformInner(event.data);
    }

    function handleModelTransformInner(data?: ModelTransformEventData) {
      const yaw = data?.yaw ?? displayedModelTransformEvent.last!.yaw;
      const pitch = data?.pitch ?? displayedModelTransformEvent.last!.pitch;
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

    displayedModelTransformEvent.on(handleModelTransform);

    return () => {
      displayedModelTransformEvent.off(handleModelTransform);
    };
  }, [track, turret]);
}
