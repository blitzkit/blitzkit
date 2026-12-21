import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { MathUtils, Spherical, Vector3 } from "three";
import { type OrbitControls as OrbitControlsImpl } from "three-stdlib";
import {
  DEFAULT_MAP_EXTENT,
  MAP_LOOK_BUTTON,
  MAP_LOOK_POLAR_LIMIT,
  MAP_LOOK_SPEED,
  MAP_MAX_DISTANCE,
  MAP_MIN_DISTANCE,
  MAP_MOUSE_BUTTONS,
  MAP_MOVE_KEYS,
  MAP_MOVE_SPEED,
  MAP_ORBIT_SPEED,
  MAP_PAN_DISTANCE_SCALE,
  MAP_PAN_SPEED,
  MAP_SPRINT_MULTIPLIER,
  MAP_TRACKED_KEYS,
  MAP_ZOOM_SPEED,
} from "../../config/maps";
import { resetViewEvent } from "../../core/maps/resetView";
import { initialCamera } from "../../core/maps/initialCamera";
import { Maps } from "../../stores/maps";

const MAX_POLAR_ANGLE = Math.PI - MAP_LOOK_POLAR_LIMIT;

// Reused every frame instead of allocated
const scratchForward = new Vector3();
const scratchRight = new Vector3();
const scratchVertical = new Vector3();

export function MapSandboxControls() {
  const controls = useRef<OrbitControlsImpl>(null);
  const canvas = useThree((state) => state.gl.domElement);
  const pressedKeys = useRef(new Set<string>());

  useEffect(() => {
    let looking = false;

    function disturb() {
      Maps.mutate((draft) => {
        draft.disturbed = true;
      });
    }

    function reset() {
      if (controls.current === null) {
        return;
      }

      const { extent } = Maps.state;

      controls.current.target.set(0, 0, 0);
      controls.current.object.position.copy(
        initialCamera(extent ?? DEFAULT_MAP_EXTENT),
      );
      controls.current.update();
    }

    function handleResetView() {
      disturb();
      reset();
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (
        !MAP_TRACKED_KEYS.includes(event.code) ||
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      pressedKeys.current.add(event.code);

      if (MAP_MOVE_KEYS.includes(event.code)) {
        disturb();
      }
    }

    function handleKeyUp(event: KeyboardEvent) {
      pressedKeys.current.delete(event.code);
    }

    function handleBlur() {
      pressedKeys.current.clear();
      looking = false;
    }

    function handlePointerDown(event: PointerEvent) {
      disturb();

      if (event.button === MAP_LOOK_BUTTON) {
        looking = true;
      }
    }

    function handlePointerUp(event: PointerEvent) {
      if (event.button === MAP_LOOK_BUTTON) {
        looking = false;
      }
    }

    function handlePointerMove(event: PointerEvent) {
      const orbit = controls.current;

      if (!looking || orbit === null) {
        return;
      }

      const camera = orbit.object;
      const offset = orbit.target.clone().sub(camera.position);
      const view = new Spherical().setFromVector3(offset);

      view.theta -= event.movementX * MAP_LOOK_SPEED;
      view.phi = MathUtils.clamp(
        view.phi + event.movementY * MAP_LOOK_SPEED,
        MAP_LOOK_POLAR_LIMIT,
        MAX_POLAR_ANGLE,
      );
      orbit.target.setFromSpherical(view).add(camera.position);
      orbit.update();
    }

    const unsubscribeExtent = Maps.on((state) => state.extent, reset);

    resetViewEvent.on(handleResetView);
    canvas.addEventListener("pointerdown", handlePointerDown);
    canvas.addEventListener("wheel", disturb);
    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", handleBlur);

    return () => {
      unsubscribeExtent();
      resetViewEvent.off(handleResetView);
      canvas.removeEventListener("pointerdown", handlePointerDown);
      canvas.removeEventListener("wheel", disturb);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", handleBlur);
    };
  }, [canvas]);

  useFrame(({ camera }, delta) => {
    const orbit = controls.current;

    if (orbit === null) {
      return;
    }

    const keys = pressedKeys.current;
    const forward = scratchForward
      .copy(orbit.target)
      .sub(camera.position)
      .setY(0);

    if (forward.lengthSq() === 0) {
      forward.set(0, 1, 0).applyQuaternion(camera.quaternion).setY(0);
    }

    if (forward.lengthSq() === 0) {
      forward.set(0, 0, -1);
    }

    forward.normalize();

    const right = scratchRight.set(-forward.z, 0, forward.x);
    const vertical = scratchVertical.set(
      0,
      Number(keys.has("KeyE")) - Number(keys.has("KeyQ")),
      0,
    );
    const movement = forward
      .multiplyScalar(Number(keys.has("KeyW")) - Number(keys.has("KeyS")))
      .add(
        right.multiplyScalar(
          Number(keys.has("KeyD")) - Number(keys.has("KeyA")),
        ),
      )
      .add(vertical);

    if (movement.lengthSq() === 0) {
      return;
    }

    const sprinting = keys.has("ShiftLeft") || keys.has("ShiftRight");
    const zoomScale = Math.max(
      1,
      camera.position.distanceTo(orbit.target) / MAP_PAN_DISTANCE_SCALE,
    );
    const speed =
      MAP_MOVE_SPEED * zoomScale * (sprinting ? MAP_SPRINT_MULTIPLIER : 1);

    movement.normalize().multiplyScalar(speed * delta);
    orbit.target.add(movement);
    camera.position.add(movement);
    orbit.update();
  });

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enableDamping={false}
      mouseButtons={MAP_MOUSE_BUTTONS}
      rotateSpeed={MAP_ORBIT_SPEED}
      zoomSpeed={MAP_ZOOM_SPEED}
      panSpeed={MAP_PAN_SPEED}
      maxDistance={MAP_MAX_DISTANCE}
      minDistance={MAP_MIN_DISTANCE}
    />
  );
}
