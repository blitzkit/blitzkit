import { I_HAT, J_HAT } from "@blitzkit/core";
import { invalidate, useFrame, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useRef, type RefObject } from "react";
import { PerspectiveCamera, Vector3 } from "three";
import { degToRad } from "three/src/math/MathUtils.js";
import { Pose, poseEvent } from "../../core/blitzkit/pose";
import { dampOrbit } from "../../core/three/dampOrbit";
import { placeOrbitCamera } from "../../core/three/placeOrbitCamera";
import { controlsEnabledEvent } from "../../core/controlsEnabled";
import { getDuelModels } from "../../hooks/useDuelModels";
import {
  CAMERA_SWING_HORIZONTAL_AMPLITUDE,
  CAMERA_SWING_HORIZONTAL_FREQUENCY,
  CAMERA_SWING_VERTICAL_AMPLITUDE,
  CAMERA_SWING_VERTICAL_FREQUENCY,
  FOV,
  INITIAL_CAMERA_PHI,
  INITIAL_CAMERA_R,
  INITIAL_CAMERA_THETA,
} from "../../config/camera";
import { Tankopedia } from "../../stores/tankopedia";
import { limitGunAim } from "../../tankopedia/limitGunAim";
import { resolveTankOrigins } from "../../tankopedia/resolveTankOrigins";
import { DuelSide } from "../../types/duelSide";
import type { Orbit } from "../../types/orbit";
import { CanvasSmallestDimensionFov } from "../CanvasSmallestDimensionFov";

const poseDistances: Record<Pose, number> = {
  [Pose.HullDown]: 15,
  [Pose.FaceHug]: 5,
  [Pose.Default]: -1,
};

const MIN_R = 5;
const MAX_R = 40;
const PHI_EPSILON = 2 ** -20;
const MAX_PHI = Math.PI - PHI_EPSILON;
const TAN_HALF_FOV = Math.tan(degToRad(FOV) / 2);

enum Gesture {
  Rotate,
  Pan,
  Dolly,
}

const workingVector3 = new Vector3();

interface ControlsProps {
  autoRotate?: boolean;
  zoomable?: boolean;
  enableRotate?: boolean;
}

function createInitialOrbit() {
  return {
    angles: { phi: INITIAL_CAMERA_PHI, theta: INITIAL_CAMERA_THETA },
    r: INITIAL_CAMERA_R,
    center: new Vector3(),
  } satisfies Orbit;
}

export function CanvasControl({
  autoRotate = true,
  zoomable = true,
  enableRotate = true,
}: ControlsProps) {
  const camera = useThree((state) => state.camera as PerspectiveCamera);
  const canvas = useThree((state) => state.gl.domElement);
  const disturbed = Tankopedia.use((state) => state.disturbed);

  const orbit = useRef<Orbit>(createInitialOrbit());
  const displayedOrbit = useRef<Orbit>(createInitialOrbit());

  const updateCamera = useCallback(() => {
    placeOrbitCamera(
      camera,
      displayedOrbit.current.center,
      displayedOrbit.current.r,
      displayedOrbit.current.angles.phi,
      displayedOrbit.current.angles.theta,
    );

    invalidate();
  }, [camera]);

  const snapCamera = useCallback(() => {
    displayedOrbit.current.angles = { ...orbit.current.angles };
    displayedOrbit.current.r = orbit.current.r;
    displayedOrbit.current.center.copy(orbit.current.center);

    updateCamera();
  }, [updateCamera]);

  const resetOrbit = useCallback(() => {
    const origins = resolveTankOrigins(getDuelModels(DuelSide.Protagonist));

    orbit.current.r = INITIAL_CAMERA_R;
    orbit.current.angles.phi = INITIAL_CAMERA_PHI;
    orbit.current.angles.theta = INITIAL_CAMERA_THETA;
    orbit.current.center.set(0, origins.pivot.y * 0.5, 0);

    invalidate();
  }, []);

  const aimOrbit = useCallback((position: Vector3, target: Vector3) => {
    workingVector3.copy(position).sub(target);

    orbit.current.r = workingVector3.length();
    orbit.current.angles.phi = Math.acos(workingVector3.y / orbit.current.r);
    orbit.current.angles.theta = Math.atan2(workingVector3.x, workingVector3.z);
    orbit.current.center.copy(target);

    invalidate();
  }, []);

  useFrame((_, delta) => {
    if (dampOrbit(displayedOrbit.current, orbit.current, delta)) {
      updateCamera();
    }
  });

  useEffect(() => {
    camera.fov = FOV;
    camera.updateProjectionMatrix();

    resetOrbit();
    snapCamera();
  }, [camera]);

  useEffect(() => {
    const pointers: PointerEvent[] = [];
    let gesture = Gesture.Rotate;

    function rotate(dx: number, dy: number) {
      if (!enableRotate) return;

      orbit.current.angles.theta -= (dx / window.innerWidth) * Math.PI;
      orbit.current.angles.phi = Math.min(
        MAX_PHI,
        Math.max(
          PHI_EPSILON,
          orbit.current.angles.phi - (dy / window.innerHeight) * Math.PI,
        ),
      );
    }

    // panning and zooming apply to both orbits so they stay immediate, even
    // while a pose is still easing in
    function pan(dx: number, dy: number) {
      const scale =
        (2 * displayedOrbit.current.r * TAN_HALF_FOV) /
        Math.min(canvas.clientWidth, canvas.clientHeight);

      workingVector3
        .copy(I_HAT)
        .applyQuaternion(camera.quaternion)
        .multiplyScalar(-dx * scale);
      orbit.current.center.add(workingVector3);
      displayedOrbit.current.center.add(workingVector3);

      workingVector3
        .copy(J_HAT)
        .applyQuaternion(camera.quaternion)
        .multiplyScalar(dy * scale);
      orbit.current.center.add(workingVector3);
      displayedOrbit.current.center.add(workingVector3);
    }

    function dolly(scale: number) {
      if (!zoomable) return;

      // poses can place the camera closer than MIN_R; zooming must not snap it out
      const minR = Math.min(MIN_R, orbit.current.r);
      const r = Math.min(MAX_R, Math.max(minR, orbit.current.r * scale));

      displayedOrbit.current.r *= r / orbit.current.r;
      orbit.current.r = r;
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

      const protagonistModels = getDuelModels(DuelSide.Protagonist);
      const antagonistModels = getDuelModels(DuelSide.Antagonist);
      const protagonistOrigins = resolveTankOrigins(protagonistModels);
      const antagonistGunHeight =
        protagonistModels.track.origin!.y +
        antagonistModels.tank.turret_origin!.y +
        antagonistModels.turret.gun_origin!.y;

      switch (event) {
        case Pose.HullDown: {
          const [pitch] = limitGunAim(-Infinity, 0);
          const position = protagonistOrigins.pivot
            .clone()
            .add(
              new Vector3(
                0,
                poseDistances[event] * Math.sin(pitch),
                poseDistances[event] * -Math.cos(pitch),
              ),
            );
          const target = new Vector3(0, antagonistGunHeight, 0);

          aimOrbit(position, target);

          break;
        }

        case Pose.FaceHug: {
          const [pitch] = limitGunAim(0, 0);
          const position = protagonistOrigins.pivot
            .clone()
            .add(
              new Vector3(
                0,
                poseDistances[event] * Math.sin(pitch),
                poseDistances[event] * -Math.cos(pitch),
              ),
            );
          const target = protagonistOrigins.pivot
            .clone()
            .add(
              new Vector3(
                0,
                0.5 * poseDistances[event] * Math.sin(pitch),
                0.5 * poseDistances[event] * -Math.cos(pitch),
              ),
            );

          aimOrbit(position, target);

          break;
        }

        case Pose.Default: {
          resetOrbit();
          break;
        }
      }
    }

    poseEvent.on(handlePoseEvent);

    return () => {
      poseEvent.off(handlePoseEvent);
    };
  }, [aimOrbit, resetOrbit]);

  return (
    <>
      <CanvasSmallestDimensionFov />

      {autoRotate && !disturbed && (
        <Swing orbit={orbit} snapCamera={snapCamera} />
      )}
    </>
  );
}

interface SwingProps {
  orbit: RefObject<Orbit>;
  snapCamera: () => void;
}

function Swing({ orbit, snapCamera }: SwingProps) {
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

    orbit.current.angles.phi =
      INITIAL_CAMERA_PHI +
      CAMERA_SWING_VERTICAL_AMPLITUDE *
        Math.sin(CAMERA_SWING_VERTICAL_FREQUENCY * t);
    orbit.current.angles.theta =
      INITIAL_CAMERA_THETA +
      CAMERA_SWING_HORIZONTAL_AMPLITUDE *
        Math.sin(CAMERA_SWING_HORIZONTAL_FREQUENCY * t);

    snapCamera();
  });

  return null;
}
