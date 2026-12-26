import { I_HAT, J_HAT } from "@blitzkit/core";
import { invalidate } from "@react-three/fiber";
import type { QuicklimeEvent } from "quicklime";
import { useEffect, useMemo } from "react";
import { Plane, Vector3 } from "three";
import { unrotateDavaVector } from "../core/blitz/unrotateDavaVector";
import {
  displayedModelTransformEvent,
  type ModelTransformEventData,
} from "../core/blitzkit/modelTransform";
import { resolveTankOrigins } from "../tankopedia/resolveTankOrigins";
import { DuelSide } from "../types/duelSide";
import { useDuelModels } from "./useDuelModels";

// the plane that cuts the gun off behind its mask, following the gun around;
// undefined when the gun has no mask
export function useGunClip() {
  const { tank, turret, gun, track } = useDuelModels(DuelSide.Protagonist);

  const clip = useMemo(
    () => (gun.mask === undefined ? undefined : new Plane()),
    [gun.mask],
  );

  useEffect(() => {
    if (clip === undefined) return;

    const plane = clip;
    const origins = resolveTankOrigins({ tank, turret, gun, track });
    const maskOrigin = gun.mask! + origins.pivot.y;
    const gunOrigin = unrotateDavaVector(origins.gun.clone());
    const neckOrigin = unrotateDavaVector(
      origins.hull.clone().add(origins.turret),
    );
    const barrelOrigin = neckOrigin.clone().add(gunOrigin);
    const distanceToBarrel = -barrelOrigin.z - maskOrigin;
    const point = new Vector3();

    function apply({ pitch, yaw }: ModelTransformEventData) {
      plane.normal
        .set(0, 0, -1)
        .applyAxisAngle(I_HAT, pitch)
        .applyAxisAngle(J_HAT, yaw);

      point
        .copy(gunOrigin)
        .applyAxisAngle(J_HAT, yaw)
        .add(neckOrigin)
        .addScaledVector(plane.normal, -distanceToBarrel);

      plane.constant = -plane.normal.dot(point);
    }

    function handleModelTransform(
      event: QuicklimeEvent<ModelTransformEventData>,
    ) {
      apply(event.data);
    }

    apply(displayedModelTransformEvent.last!);
    invalidate();
    displayedModelTransformEvent.on(handleModelTransform);

    return () => {
      displayedModelTransformEvent.off(handleModelTransform);
    };
  }, [clip, tank, turret, gun, track]);

  return clip;
}
