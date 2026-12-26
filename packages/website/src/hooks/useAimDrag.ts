import { useThree, type ThreeEvent } from "@react-three/fiber";
import { useCallback, type RefObject } from "react";
import type { Group } from "three";
import { bindPointerDrag } from "../core/bindPointerDrag";
import { modelTransformEvent } from "../core/blitzkit/modelTransform";
import { aimDrag, type AimLimit, type AimPose } from "../core/three/aimDrag";

interface AimDragOptions {
  turret: RefObject<Group>;
  gun: RefObject<Group>;
  pose: AimPose;
  limit: AimLimit;
  // Called once the pointer first moves, so that plain clicks don't count
  onStart?: () => void;
}

// Press handlers for the meshes that aim the tank when dragged
export function useAimDrag({
  turret,
  gun,
  pose,
  limit,
  onStart,
}: AimDragOptions) {
  const get = useThree((state) => state.get);

  const start = useCallback(
    (event: ThreeEvent<PointerEvent>, onGun: boolean) => {
      const { camera, gl } = get();

      let moved = false;

      event.stopPropagation();

      const drag = aimDrag({
        camera,
        canvas: gl.domElement,
        turret: turret.current,
        gun: gun.current,
        point: event.point,
        onGun,
        pose,
        limit,
      });

      bindPointerDrag(event, (delta) => {
        if (!moved) {
          moved = true;
          onStart?.();
        }

        modelTransformEvent.dispatch(drag(modelTransformEvent.last!, delta));
      });
    },
    [get, turret, gun, pose, limit, onStart],
  );

  const dragTurret = useCallback(
    (event: ThreeEvent<PointerEvent>) => start(event, false),
    [start],
  );
  const dragGun = useCallback(
    (event: ThreeEvent<PointerEvent>) => start(event, true),
    [start],
  );

  return { dragTurret, dragGun };
}
