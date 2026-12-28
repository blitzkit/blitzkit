import { GizmoHelper, GizmoViewport } from "@react-three/drei";
import { useThree, type ThreeEvent } from "@react-three/fiber";
import { useCallback } from "react";
import { Spherical, Sprite } from "three";
import { MAP_GIZMO_MARGIN } from "../../config/maps";
import type { OrbitRig } from "../../core/three/orbitRig";

export function MapSandboxAxisGizmo() {
  const rig = useThree((state) => state.controls) as OrbitRig | null;

  const handlePointerDown = useCallback(
    (event: ThreeEvent<PointerEvent>) => {
      event.stopPropagation();

      if (rig === null) return;

      // the canvas saw this press first and would start rotating
      rig.release();

      if (!(event.object instanceof Sprite)) return;

      const direction = event.object.position.clone().normalize();
      const view = new Spherical().setFromVector3(direction);

      if (Math.abs(direction.y) === 1) view.theta = rig.orbit.angles.theta;

      rig.turnTo(view.phi, view.theta);
    },
    [rig],
  );

  return (
    <GizmoHelper
      alignment="top-right"
      margin={[MAP_GIZMO_MARGIN, MAP_GIZMO_MARGIN]}
    >
      <group onPointerDown={handlePointerDown}>
        <GizmoViewport disabled />
      </group>
    </GizmoHelper>
  );
}
