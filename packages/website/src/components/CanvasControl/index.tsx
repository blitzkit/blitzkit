import { I_HAT, J_HAT } from "@blitzkit/core";
import { invalidate, useFrame, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useRef, type RefObject } from "react";
import { PerspectiveCamera, Quaternion, Vector3 } from "three";
import { degToRad } from "three/src/math/MathUtils.js";
import { applyPitchYawLimits } from "../../core/blitz/applyPitchYawLimits";
import { Pose, poseEvent } from "../../core/blitzkit/pose";
import { controlsEnabledEvent } from "../../core/controlsEnabled";
import { getDuelModels } from "../../hooks/useDuelModels";
import { getDuelModules } from "../../hooks/useDuelModules";
import { hasEquipment } from "../../hooks/useEquipment";
import {
  cameraSwingHorizontalAmplitude,
  cameraSwingHorizontalFrequency,
  cameraSwingVerticalAmplitude,
  cameraSwingVerticalFrequency,
  dragRadiansPerCanvasSpan,
  fov,
  initialCameraPhi,
  initialCameraR,
  initialCameraTheta,
  zoomDoublingsPerCanvasHeight,
} from "../../config/camera";
import { Tankopedia } from "../../stores/tankopedia";
import { resolveTankOrigins } from "../../tankopedia/resolveTankOrigins";

const poseDistances: Record<Pose, number> = {
  [Pose.HullDown]: 15,
  [Pose.FaceHug]: 5,
  [Pose.Default]: -1,
};

const MIN_R = 5;
const MAX_R = 40;
const HALF_PI = Math.PI / 2;
const PHI_EPSILON = 2 ** -20;
const MAX_PHI = Math.PI - PHI_EPSILON;
const TAN_HALF_FOV = Math.tan(degToRad(fov) / 2);

enum Gesture {
  Rotate,
  Pan,
  Dolly,
}

const workingVector3 = new Vector3();
const workingQuaternion = new Quaternion();

function wheelDeltaToPixels(event: WheelEvent, element: HTMLElement) {
  switch (event.deltaMode) {
    case WheelEvent.DOM_DELTA_PIXEL:
      return event.deltaY;

    case WheelEvent.DOM_DELTA_LINE: {
      const { lineHeight, fontSize } = getComputedStyle(element);
      // browsers resolve "normal" to roughly 1.2 em, depending on the font
      const linePixels =
        lineHeight === "normal"
          ? 1.2 * parseFloat(fontSize)
          : parseFloat(lineHeight);

      return event.deltaY * linePixels;
    }

    case WheelEvent.DOM_DELTA_PAGE:
      return event.deltaY * element.clientHeight;

    default:
      throw new Error(`Unknown wheel delta mode ${event.deltaMode}`);
  }
}

interface ControlsProps {
  autoRotate?: boolean;
  zoomable?: boolean;
  enableRotate?: boolean;
}

export function CanvasControl({
  autoRotate = true,
  zoomable = true,
  enableRotate = true,
}: ControlsProps) {
  const camera = useThree((state) => state.camera as PerspectiveCamera);
  const canvas = useThree((state) => state.gl.domElement);
  const disturbed = Tankopedia.use((state) => state.disturbed);

  const r = useRef(initialCameraR);
  const phi = useRef(initialCameraPhi);
  const theta = useRef(initialCameraTheta);
  const center = useRef(new Vector3());

  const updateCamera = useCallback(() => {
    workingVector3
      .set(
        Math.sin(phi.current) * Math.sin(theta.current),
        Math.cos(phi.current),
        Math.sin(phi.current) * Math.cos(theta.current),
      )
      .multiplyScalar(r.current);
    camera.position.copy(center.current).add(workingVector3);

    workingQuaternion.setFromAxisAngle(I_HAT, phi.current - HALF_PI);
    camera.quaternion
      .setFromAxisAngle(J_HAT, theta.current)
      .multiply(workingQuaternion);

    invalidate();
  }, [camera]);

  const resetCamera = useCallback(() => {
    const { gunPivot } = resolveTankOrigins(getDuelModels("protagonist"));

    r.current = initialCameraR;
    phi.current = initialCameraPhi;
    theta.current = initialCameraTheta;
    center.current.set(0, gunPivot.y * 0.5, 0);

    updateCamera();
  }, [updateCamera]);

  const aimCamera = useCallback(
    (position: Vector3, target: Vector3) => {
      workingVector3.copy(position).sub(target);

      r.current = workingVector3.length();
      phi.current = Math.acos(workingVector3.y / r.current);
      theta.current = Math.atan2(workingVector3.x, workingVector3.z);
      center.current.copy(target);

      updateCamera();
    },
    [updateCamera],
  );

  useEffect(() => {
    camera.fov = fov;
    camera.updateProjectionMatrix();

    resetCamera();
  }, [camera]);

  useEffect(() => {
    const pointers: PointerEvent[] = [];
    let gesture = Gesture.Rotate;

    function rotate(dx: number, dy: number) {
      if (!enableRotate) return;

      theta.current -= (dx / window.innerWidth) * Math.PI;
      phi.current = Math.min(
        MAX_PHI,
        Math.max(
          PHI_EPSILON,
          phi.current - (dy / window.innerHeight) * Math.PI,
        ),
      );
    }

    function pan(dx: number, dy: number) {
      const scale = (2 * r.current * TAN_HALF_FOV) / canvas.clientHeight;

      workingVector3
        .copy(I_HAT)
        .applyQuaternion(camera.quaternion)
        .multiplyScalar(-dx * scale);
      center.current.add(workingVector3);

      workingVector3
        .copy(J_HAT)
        .applyQuaternion(camera.quaternion)
        .multiplyScalar(dy * scale);
      center.current.add(workingVector3);
    }

    function dolly(scale: number) {
      if (!zoomable) return;

      // poses can place the camera closer than MIN_R; zooming must not snap it out
      const minR = Math.min(MIN_R, r.current);

      r.current = Math.min(MAX_R, Math.max(minR, r.current * scale));
    }

    function handlePointerDown(event: PointerEvent) {
      Tankopedia.mutate((draft) => {
        draft.disturbed = true;
      });

      const tracked = pointers.some(
        (pointer) => pointer.pointerId === event.pointerId,
      );

      if (tracked) return;

      if (event.pointerType === "mouse") {
        switch (event.button) {
          case 0: {
            gesture =
              event.shiftKey || event.ctrlKey || event.metaKey
                ? Gesture.Pan
                : Gesture.Rotate;
            break;
          }

          case 1: {
            gesture = Gesture.Dolly;
            break;
          }

          case 2: {
            gesture = Gesture.Pan;
            break;
          }

          default: {
            return;
          }
        }
      } else {
        gesture = Gesture.Rotate;
      }

      if (pointers.length === 0) {
        window.addEventListener("pointermove", handlePointerMove);
        window.addEventListener("pointerup", handlePointerUp);
        window.addEventListener("pointercancel", handlePointerUp);
        window.addEventListener("blur", releaseAll);
      }

      pointers.push(event);
    }

    function handlePointerMove(event: PointerEvent) {
      const index = pointers.findIndex(
        (pointer) => pointer.pointerId === event.pointerId,
      );

      if (index === -1) return;

      event.preventDefault();

      // a release outside the browser window never fires pointerup
      if (event.pointerType === "mouse" && event.buttons === 0) {
        releaseAll();
        return;
      }

      const previous = pointers[index];
      pointers[index] = event;

      if (!controlsEnabledEvent.last) return;

      if (pointers.length === 1) {
        const dx = event.clientX - previous.clientX;
        const dy = event.clientY - previous.clientY;

        switch (gesture) {
          case Gesture.Rotate: {
            rotate(dx, dy);
            break;
          }

          case Gesture.Pan: {
            pan(dx, dy);
            break;
          }

          case Gesture.Dolly: {
            dolly(2 ** (dy / 200));
            break;
          }
        }

        updateCamera();
        return;
      }

      // only the first two touches pinch; any extra ones are tracked but ignored
      if (index > 1) return;

      const other = pointers[1 - index];
      const previousDistance = Math.hypot(
        previous.clientX - other.clientX,
        previous.clientY - other.clientY,
      );
      const distance = Math.hypot(
        event.clientX - other.clientX,
        event.clientY - other.clientY,
      );

      dolly(previousDistance / distance);
      pan(
        (event.clientX - previous.clientX) / 2,
        (event.clientY - previous.clientY) / 2,
      );
      updateCamera();
    }

    function handlePointerUp(event: PointerEvent) {
      const index = pointers.findIndex(
        (pointer) => pointer.pointerId === event.pointerId,
      );

      if (index === -1) return;

      pointers.splice(index, 1);

      if (pointers.length === 0) releaseAll();
    }

    function releaseAll() {
      pointers.length = 0;

      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
      window.removeEventListener("blur", releaseAll);
    }

    function handleWheel(event: WheelEvent) {
      event.preventDefault();

      if (!controlsEnabledEvent.last) return;

      dolly(2 ** (event.deltaY / 500));
      updateCamera();
    }

    function handleContextMenu(event: MouseEvent) {
      event.preventDefault();
    }

    function handleScroll(event: Event) {
      event.preventDefault();
    }

    // like OrbitControls, this drives an element it doesn't render, so it sets
    // the touch-action itself; without it the browser scrolls and cancels drags
    const touchAction = canvas.style.touchAction;

    canvas.style.touchAction = "none";
    canvas.addEventListener("pointerdown", handlePointerDown);
    canvas.addEventListener("wheel", handleWheel);
    canvas.addEventListener("contextmenu", handleContextMenu);
    document.body.addEventListener("scroll", handleScroll);

    return () => {
      canvas.style.touchAction = touchAction;
      canvas.removeEventListener("pointerdown", handlePointerDown);
      canvas.removeEventListener("wheel", handleWheel);
      canvas.removeEventListener("contextmenu", handleContextMenu);
      document.body.removeEventListener("scroll", handleScroll);
      releaseAll();
    };
  }, [camera, canvas, enableRotate, updateCamera, zoomable]);

  useEffect(() => {
    function handlePoseEvent(event: Pose) {
      Tankopedia.mutate((draft) => {
        draft.disturbed = true;
      });

      const { tank } = getDuelModules("protagonist");
      const protagonistModels = getDuelModels("protagonist");
      const antagonistModels = getDuelModels("antagonist");
      const { gunPivot } = resolveTankOrigins(protagonistModels);
      const antagonistGunHeight =
        protagonistModels.track.origin!.y +
        antagonistModels.tank.turret_origin!.y +
        antagonistModels.turret.gun_origin!.y;

      const hasImprovedVerticalStabilizer = hasEquipment(
        122,
        tank.equipment_preset,
        Tankopedia.state.protagonist.equipment,
      );
      const hasDownImprovedVerticalStabilizer = hasEquipment(
        124,
        tank.equipment_preset,
        Tankopedia.state.protagonist.equipment,
      );

      switch (event) {
        case Pose.HullDown: {
          const [pitch] = applyPitchYawLimits(
            -Infinity,
            0,
            protagonistModels.gun.pitch!,
            protagonistModels.turret.yaw,
            hasImprovedVerticalStabilizer,
            hasDownImprovedVerticalStabilizer,
          );
          const position = gunPivot
            .clone()
            .add(
              new Vector3(
                0,
                poseDistances[event] * Math.sin(pitch),
                poseDistances[event] * -Math.cos(pitch),
              ),
            );
          const target = new Vector3(0, antagonistGunHeight, 0);

          aimCamera(position, target);

          break;
        }

        case Pose.FaceHug: {
          const [pitch] = applyPitchYawLimits(
            0,
            0,
            protagonistModels.gun.pitch!,
            protagonistModels.turret.yaw,
            hasImprovedVerticalStabilizer,
            hasDownImprovedVerticalStabilizer,
          );
          const position = gunPivot
            .clone()
            .add(
              new Vector3(
                0,
                poseDistances[event] * Math.sin(pitch),
                poseDistances[event] * -Math.cos(pitch),
              ),
            );
          const target = gunPivot
            .clone()
            .add(
              new Vector3(
                0,
                0.5 * poseDistances[event] * Math.sin(pitch),
                0.5 * poseDistances[event] * -Math.cos(pitch),
              ),
            );

          aimCamera(position, target);

          break;
        }

        case Pose.Default: {
          resetCamera();
          break;
        }
      }
    }

    poseEvent.on(handlePoseEvent);

    return () => {
      poseEvent.off(handlePoseEvent);
    };
  }, [aimCamera, resetCamera]);

  return (
    autoRotate &&
    !disturbed && <Swing phi={phi} theta={theta} updateCamera={updateCamera} />
  );
}

interface SwingProps {
  phi: RefObject<number>;
  theta: RefObject<number>;
  updateCamera: () => void;
}

function Swing({ phi, theta, updateCamera }: SwingProps) {
  const clock = useThree((state) => state.clock);
  const t0 = useRef(0);

  useEffect(() => {
    t0.current = clock.getElapsedTime();
  }, [clock]);

  useFrame(() => {
    // a pose disturbs the scene and places the camera in the same tick, so the
    // frame before this unmounts would otherwise undo it
    if (Tankopedia.state.disturbed) return;

    const t = 2 * Math.PI * (clock.elapsedTime - t0.current);

    phi.current =
      initialCameraPhi +
      cameraSwingVerticalAmplitude * Math.sin(cameraSwingVerticalFrequency * t);
    theta.current =
      initialCameraTheta +
      cameraSwingHorizontalAmplitude *
        Math.sin(cameraSwingHorizontalFrequency * t);

    updateCamera();
  });

  return null;
}
