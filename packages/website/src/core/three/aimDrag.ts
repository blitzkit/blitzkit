import { Vector2, Vector3, type Camera, type Object3D } from "three";
import {
  AIM_FOLLOW_OPENNESS,
  AIM_PITCH_DAMPING,
  AIM_STEP,
  DRAG_DAMPING,
  DRAG_MIN_FORESHORTENING,
} from "../../config/pointerDrag";
import type { ModelTransformEventData } from "../blitzkit/modelTransform";
import type { TankTransform } from "../blitzkit/tankTransform";
import { screenMotion } from "./screenMotion";

// Places the turret and gun containers for an aim
export type AimPose = (pitch: number, yaw: number) => TankTransform;

// Keeps an aim within reach
export type AimLimit = (
  pitch: number,
  yaw: number,
) => readonly [pitch: number, yaw: number];

interface AimDragOptions {
  camera: Camera;
  canvas: HTMLElement;

  turret: Object3D;
  gun: Object3D;

  // In world space
  point: Vector3;
  // Whether the point is on the gun, which also pitches
  onGun: boolean;

  pose: AimPose;
  limit: AimLimit;
}

interface Ellipse {
  // Half its length, in pixels
  major: number;
  // From 0 for a line to 1 for a circle
  openness: number;
  direction: Vector2;
}

// The ellipse a circle looks like, from its motion at two points a quarter apart
function resolveEllipse(a: Vector2, b: Vector2) {
  const xx = a.x ** 2 + b.x ** 2;
  const yy = a.y ** 2 + b.y ** 2;
  const xy = a.x * a.y + b.x * b.y;

  const mean = (xx + yy) / 2;
  const spread = Math.hypot((xx - yy) / 2, xy);
  const angle = Math.atan2(2 * xy, xx - yy) / 2;

  const major = Math.sqrt(mean + spread);
  const minor = Math.sqrt(Math.max(0, mean - spread));

  return {
    major,
    openness: major === 0 ? 0 : minor / major,
    direction: new Vector2(Math.cos(angle), Math.sin(angle)),
  } satisfies Ellipse;
}

// Aims so that the grabbed point follows the pointer from any view. Returns a
// function that turns an aim by the pixels the pointer moved
export function aimDrag({
  camera,
  canvas,
  turret,
  gun,
  point,
  onGun,
  pose,
  limit,
}: AimDragOptions) {
  const parent = turret.parent!;
  const grabbed = (onGun ? gun : turret).worldToLocal(point.clone());

  // Set when the point's circle is too flat to be led around
  let spin: Vector2 | null = null;

  function locate(pitch: number, yaw: number) {
    const transform = pose(pitch, yaw);
    const position = grabbed.clone();

    if (onGun) {
      position.applyEuler(transform.gunRotation).add(transform.gunPosition);
    }

    position.applyEuler(transform.turretRotation).add(transform.turretPosition);

    return parent.localToWorld(position);
  }

  function yawMotion(at: Vector3, pitch: number, yaw: number) {
    const motion = locate(pitch, yaw + AIM_STEP)
      .sub(locate(pitch, yaw - AIM_STEP))
      .divideScalar(2 * AIM_STEP);

    return screenMotion(camera, canvas, at, motion);
  }

  function pitchMotion(at: Vector3, pitch: number, yaw: number) {
    const motion = locate(pitch + AIM_STEP, yaw)
      .sub(locate(pitch - AIM_STEP, yaw))
      .divideScalar(2 * AIM_STEP);

    return screenMotion(camera, canvas, at, motion);
  }

  return function drag(
    { pitch, yaw }: ModelTransformEventData,
    delta: Vector2,
  ) {
    const at = locate(pitch, yaw);
    const tangent = yawMotion(at, pitch, yaw);
    const ellipse = resolveEllipse(
      tangent,
      yawMotion(at, pitch, yaw + Math.PI / 2),
    );

    if (spin === null && ellipse.openness < AIM_FOLLOW_OPENNESS) {
      const along = tangent.dot(ellipse.direction);
      const speed = Math.max(
        Math.abs(along),
        DRAG_MIN_FORESHORTENING * ellipse.major,
      );

      spin = ellipse.direction.multiplyScalar(along < 0 ? -speed : speed);
    }

    const turn = spin ?? tangent;
    const turnSize = turn.lengthSq() + DRAG_DAMPING ** 2;

    if (!onGun) {
      const [nextPitch, nextYaw] = limit(
        pitch,
        yaw + delta.dot(turn) / turnSize,
      );

      return {
        pitch: nextPitch,
        yaw: nextYaw,
      } satisfies ModelTransformEventData;
    }

    // Damped least squares, as yaw and pitch can move the point the same way
    const raise = pitchMotion(at, pitch, yaw);
    const raiseSize =
      raise.lengthSq() +
      DRAG_DAMPING ** 2 +
      (AIM_PITCH_DAMPING * ellipse.major) ** 2;
    const shared = turn.dot(raise);
    const determinant = turnSize * raiseSize - shared ** 2;
    const alongTurn = delta.dot(turn);
    const alongRaise = delta.dot(raise);

    const targetPitch =
      pitch + (turnSize * alongRaise - shared * alongTurn) / determinant;
    const targetYaw =
      yaw + (raiseSize * alongTurn - shared * alongRaise) / determinant;

    let [nextPitch, nextYaw] = limit(targetPitch, targetYaw);

    // Yaw takes over what the gun couldn't pitch
    if (nextPitch !== targetPitch) {
      const rest = delta
        .clone()
        .addScaledVector(raise, pitch - nextPitch)
        .dot(turn);

      [nextPitch, nextYaw] = limit(nextPitch, yaw + rest / turnSize);
    }

    return { pitch: nextPitch, yaw: nextYaw } satisfies ModelTransformEventData;
  };
}
