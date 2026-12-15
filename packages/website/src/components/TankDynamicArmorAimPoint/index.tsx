import { literals } from "@blitzkit/i18n/src/literals";
import { ShellType } from "@blitzkit/protos";
import { Html } from "@react-three/drei";
import { invalidate, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import {
  PerspectiveCamera,
  Raycaster,
  Vector2,
  Vector3,
  type Scene,
} from "three";
import { degToRad } from "three/src/math/MathUtils.js";
import { resolveArmorShotParameters } from "../../core/blitzkit/armorShot";
import { discardClippingPlane } from "../../core/three/discardClippingPlane";
import type {
  ArmorTracer,
  ArmorTracerAimResult,
  WebGPURenderer,
} from "../../core/three/nodes";
import { getDuelModules } from "../../hooks/useDuelModules";
import { LocaleProvider, useLocale } from "../../hooks/useLocale";
import { useStrings } from "../../hooks/useStrings";
import { Tankopedia } from "../../stores/tankopedia";
import { Card } from "../Card";
import { Text } from "../Text";
import styles from "./index.module.css";

interface TankDynamicArmorAimPointProps {
  scene: Scene;
  tracer: ArmorTracer;
}

interface AimPoint {
  point: Vector3;
  diameter: number;
  result: ArmorTracerAimResult;
  isHe: boolean;
}

interface TankDynamicArmorAimPointHtmlProps {
  aimPoint: AimPoint;
}

// gun dispersion is the spread in meters at this distance
const DISPERSION_DISTANCE = 100;

const raycaster = new Raycaster();
const cameraUp = new Vector3();

function formatChance(chance: number) {
  return (chance * 100).toFixed(0);
}

/**
 * The penetration chance of a shell aimed at the cursor, spread over the
 * antagonist gun's dispersion circle at the environment's distance. The
 * shells fly parallel to the view, like from far away.
 */
export function TankDynamicArmorAimPoint({
  scene,
  tracer,
}: TankDynamicArmorAimPointProps) {
  const gl = useThree((state) => state.gl);
  // holds the canvas and drei's Html, so moving onto the label isn't leaving
  const eventSource = useThree(
    (state) => state.events.connected as HTMLElement | undefined,
  );
  const locale = useLocale();
  const pointer = useRef<Vector2 | null>(null);
  const pending = useRef(false);
  const sampledKey = useRef("");
  const [aimPoint, setAimPoint] = useState<AimPoint | null>(null);

  useEffect(() => {
    if (eventSource === undefined) return;

    const canvas = gl.domElement;

    function handlePointerMove(event: PointerEvent) {
      const rect = canvas.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

      pointer.current = new Vector2(x, y);
      invalidate();
    }

    function handlePointerLeave() {
      pointer.current = null;
      sampledKey.current = "";
      setAimPoint(null);
    }

    eventSource.addEventListener("pointermove", handlePointerMove);
    eventSource.addEventListener("pointerleave", handlePointerLeave);

    return () => {
      eventSource.removeEventListener("pointermove", handlePointerMove);
      eventSource.removeEventListener("pointerleave", handlePointerLeave);
    };
  }, [gl, eventSource]);

  useFrame(({ camera, size }) => {
    if (pointer.current === null || pending.current) return;

    const shot = resolveArmorShotParameters();
    const { distance } = Tankopedia.state.environment;
    const key = JSON.stringify([
      pointer.current.toArray(),
      camera.matrixWorld.elements,
      shot,
      distance,
    ]);

    if (key === sampledKey.current) return;

    sampledKey.current = key;
    raycaster.setFromCamera(pointer.current, camera);

    const hit = raycaster
      .intersectObjects(scene.children, true)
      .find(
        (intersection) =>
          "type" in intersection.object.userData &&
          !discardClippingPlane(intersection.object, intersection.point),
      );

    if (hit === undefined) {
      setAimPoint(null);
      return;
    }

    // TODO: port the antagonist's dispersion modifiers: equipment, crew skills, movement
    const dispersion = getDuelModules("antagonist").gun.dispersion_base;
    const radius = (dispersion * distance) / DISPERSION_DISTANCE;
    const { fov } = camera as PerspectiveCamera;
    const pixelsPerMeter =
      size.height / 2 / (hit.distance * Math.tan(degToRad(fov) / 2));
    const point = hit.point.clone();
    const diameter = 2 * radius * pixelsPerMeter;
    const isHe = shot.shellType === ShellType.SHELL_TYPE_HE;
    const origin = raycaster.ray.origin.clone();
    const direction = raycaster.ray.direction.clone();
    const right = new Vector3();
    const up = new Vector3();

    cameraUp.setFromMatrixColumn(camera.matrixWorld, 1);
    right.crossVectors(direction, cameraUp).normalize();
    up.crossVectors(right, direction);
    tracer.update(scene);
    pending.current = true;
    tracer
      .sample(
        gl as unknown as WebGPURenderer,
        { origin, direction, right, up, radius },
        shot,
      )
      .then((result) => {
        pending.current = false;

        if (result !== null) setAimPoint({ point, diameter, result, isHe });

        // samples again if the pointer moved while this one was out
        invalidate();
      });
  }, 2);

  if (aimPoint === null) return null;

  return (
    <Html position={aimPoint.point} center pointerEvents="none">
      <LocaleProvider locale={locale}>
        <TankDynamicArmorAimPointHtml aimPoint={aimPoint} />
      </LocaleProvider>
    </Html>
  );
}

function TankDynamicArmorAimPointHtml({
  aimPoint,
}: TankDynamicArmorAimPointHtmlProps) {
  const strings = useStrings();
  const { aim_point } = strings.tanks;

  return (
    <div className={styles["aim-point"]}>
      <div
        className={styles.reticle}
        style={{ width: aimPoint.diameter, height: aimPoint.diameter }}
      />

      <Card className={styles.card}>
        <Text weight="bold" color="green">
          {literals(aim_point.penetration, {
            value: formatChance(aimPoint.result.penetration),
          })}
        </Text>

        {aimPoint.isHe && (
          <Text weight="bold" color="orange">
            {literals(aim_point.splash, {
              value: formatChance(aimPoint.result.splash),
            })}
          </Text>
        )}

        <Text size="minor" lowContrast>
          {literals(aim_point.on_armor, {
            value: formatChance(aimPoint.result.onArmor),
          })}
        </Text>
      </Card>
    </div>
  );
}
