import { normalizeAngleRad } from "@blitzkit/core";
import { invalidate, useFrame } from "@react-three/fiber";
import type { QuicklimeEvent } from "quicklime";
import { useCallback, useEffect, useRef, useState } from "react";
import { Mesh, Vector3, type Group, type Material } from "three";
import { damp, degToRad } from "three/src/math/MathUtils.js";
import {
  AIM_ARC_FADE_DAMPING,
  AIM_ARC_FADE_EPSILON,
  AIM_ARC_LINGER,
  AIM_ARC_RADIUS,
} from "../../config/aimArcs";
import { ANGLE_DAMPING_MAX_DELTA } from "../../config/angleDamping";
import {
  smoothedModelTransformEvent,
  targetModelTransformEvent,
  type ModelTransformEventData,
} from "../../core/blitzkit/modelTransform";
import { tankTransform } from "../../core/blitzkit/tankTransform";
import { controlsEnabledEvent } from "../../core/controlsEnabled";
import { useDuelModel } from "../../hooks/useDuelModel";
import { useDuelModels } from "../../hooks/useDuelModels";
import { useDuelModules } from "../../hooks/useDuelModules";
import { LocaleProvider, useLocale } from "../../hooks/useLocale";
import { resolveTankOrigins } from "../../tankopedia/resolveTankOrigins";
import { DuelSide } from "../../types/duelSide";
import { AimArcPlacement, TankopediaAimArc } from "../TankopediaAimArc";

// How far the turret and gun are turned from rest, shown while they're moved
export function TankopediaAimArcs() {
  const model = useDuelModel(DuelSide.Protagonist);
  const models = useDuelModels(DuelSide.Protagonist);
  const { track, turret } = useDuelModules(DuelSide.Protagonist);

  const locale = useLocale();

  const group = useRef<Group>(null!);
  const opacity = useRef(0);

  const [visible, setVisible] = useState(false);
  const [{ pitch, yaw }, setTransform] = useState(
    smoothedModelTransformEvent.last!,
  );

  const level = degToRad(model.initial_turret_rotation?.pitch ?? 0);
  const pitchAngle = normalizeAngleRad(pitch - level);

  const { pivot } = resolveTankOrigins(models);

  const place = useCallback(
    (point: Vector3, pitch: number, yaw: number) => {
      const transform = tankTransform(model, track.id, turret.id, pitch, yaw);

      return point
        .applyEuler(transform.gunRotation)
        .add(transform.gunPosition)
        .applyEuler(transform.turretRotation)
        .add(transform.turretPosition);
    },
    [model, track, turret],
  );
  const locateYaw = useCallback(
    (angle: number) =>
      place(pivot.clone().setZ(pivot.z - AIM_ARC_RADIUS), level, angle),
    [place, pivot, level],
  );
  const locatePitch = useCallback(
    (angle: number) =>
      place(pivot.clone().setZ(pivot.z - AIM_ARC_RADIUS), level + angle, yaw),
    [place, pivot, level, yaw],
  );

  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>;
    let last = targetModelTransformEvent.last!;

    function hide() {
      // Still held
      if (!controlsEnabledEvent.last!) {
        linger();

        return;
      }

      setVisible(false);
      invalidate();
    }

    function linger() {
      clearTimeout(timeout);
      timeout = setTimeout(hide, AIM_ARC_LINGER);
    }

    function handleTransform({
      data,
    }: QuicklimeEvent<ModelTransformEventData>) {
      if (data.pitch === last.pitch && data.yaw === last.yaw) return;

      last = data;

      setVisible(true);
      linger();
    }

    function handleDisplayed({
      data,
    }: QuicklimeEvent<ModelTransformEventData>) {
      setTransform(data);
    }

    setTransform(smoothedModelTransformEvent.last!);
    targetModelTransformEvent.on(handleTransform);
    smoothedModelTransformEvent.on(handleDisplayed);

    return () => {
      clearTimeout(timeout);
      targetModelTransformEvent.off(handleTransform);
      smoothedModelTransformEvent.off(handleDisplayed);
    };
  }, []);

  useFrame((_, delta) => {
    const target = visible ? 1 : 0;

    if (opacity.current !== target) {
      // Frames render on demand, so the first delta spans the whole idle time
      const dt = Math.min(delta, ANGLE_DAMPING_MAX_DELTA);

      opacity.current = damp(opacity.current, target, AIM_ARC_FADE_DAMPING, dt);

      if (Math.abs(opacity.current - target) < AIM_ARC_FADE_EPSILON) {
        opacity.current = target;
      }

      invalidate();
    }

    group.current.visible = opacity.current > 0;
    group.current.traverse((object) => {
      if (!(object instanceof Mesh)) return;

      const material = object.material as Material;
      material.opacity = opacity.current;
    });
  });

  return (
    <LocaleProvider locale={locale}>
      <group ref={group}>
        <TankopediaAimArc
          angle={normalizeAngleRad(yaw)}
          locate={locateYaw}
          placement={
            pitchAngle >= 0 ? AimArcPlacement.Below : AimArcPlacement.Above
          }
          visible={visible}
        />
        <TankopediaAimArc
          angle={pitchAngle}
          locate={locatePitch}
          placement={AimArcPlacement.Beside}
          visible={visible}
        />
      </group>
    </LocaleProvider>
  );
}
