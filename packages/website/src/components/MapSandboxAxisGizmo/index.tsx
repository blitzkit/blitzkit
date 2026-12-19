import { GizmoHelper, GizmoViewport } from "@react-three/drei";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useCallback, useRef } from "react";
import { MathUtils, Quaternion, Spherical, Sprite, Vector3 } from "three";
import { type OrbitControls as OrbitControlsImpl } from "three-stdlib";
import {
  MAP_GIZMO_DONE_ANGLE,
  MAP_GIZMO_MARGIN,
  MAP_GIZMO_MIN_POLAR_ANGLE,
  MAP_GIZMO_TURN_RATE,
} from "../../config/maps";

const MAX_POLAR_ANGLE = Math.PI - MAP_GIZMO_MIN_POLAR_ANGLE;

// Reused every frame instead of allocated
const scratchOffset = new Vector3();
const scratchStep = new Quaternion();
const scratchTurn = new Quaternion();

export function MapSandboxAxisGizmo() {
  const controls = useThree(
    (state) => state.controls,
  ) as OrbitControlsImpl | null;
  const goal = useRef<Vector3 | null>(null);

  useFrame((_, delta) => {
    if (controls === null || goal.current === null) {
      return;
    }

    const offset = scratchOffset
      .copy(controls.object.position)
      .sub(controls.target);
    const distance = offset.length();
    const current = offset.normalize();
    const angle = current.angleTo(goal.current);

    if (angle < MAP_GIZMO_DONE_ANGLE) {
      goal.current = null;

      return;
    }

    const step = scratchStep.setFromUnitVectors(current, goal.current);
    const turn = scratchTurn
      .identity()
      .slerp(step, Math.min(1, (MAP_GIZMO_TURN_RATE * delta) / angle));

    controls.object.position
      .copy(controls.target)
      .addScaledVector(current.applyQuaternion(turn), distance);
    controls.update();
  });

  const handlePointerDown = useCallback(
    (event: ThreeEvent<PointerEvent>) => {
      event.stopPropagation();

      if (controls === null || !(event.object instanceof Sprite)) {
        return;
      }

      const direction = event.object.position.clone().normalize();
      const offset = scratchOffset
        .copy(controls.object.position)
        .sub(controls.target);
      const current = new Spherical().setFromVector3(offset);
      const spherical = new Spherical().setFromVector3(direction);

      if (Math.abs(direction.y) === 1) {
        spherical.theta = current.theta;
      }

      spherical.phi = MathUtils.clamp(
        spherical.phi,
        MAP_GIZMO_MIN_POLAR_ANGLE,
        MAX_POLAR_ANGLE,
      );
      goal.current = new Vector3().setFromSpherical(spherical);
    },
    [controls],
  );

  return (
    <GizmoHelper
      alignment="top-left"
      margin={[MAP_GIZMO_MARGIN, MAP_GIZMO_MARGIN]}
    >
      <group onPointerDown={handlePointerDown}>
        <GizmoViewport disabled />
      </group>
    </GizmoHelper>
  );
}
