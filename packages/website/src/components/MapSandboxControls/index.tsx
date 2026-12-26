import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { MathUtils, Spherical, Vector3 } from "three";
import { type OrbitControls as OrbitControlsImpl } from "three-stdlib";
import {
  DEFAULT_MAP_EXTENT,
  MAP_GIZMO_MIN_POLAR_ANGLE,
  MAP_LOOK_POLAR_LIMIT,
  MAP_LOOK_SPEED,
  MAP_MAX_DISTANCE,
  MAP_MIN_DISTANCE,
  MAP_MOUSE_BUTTONS,
  MAP_FORWARD_KEY,
  MAP_MOVE_KEYS,
  MAP_MOVE_SPEED,
  MAP_ORBIT_SPEED,
  MAP_PAN_DISTANCE_SCALE,
  MAP_PAN_SPEED,
  MAP_SPRINT_MULTIPLIER,
  MAP_SPRINT_TAP_WINDOW,
  MAP_ZOOM_SPEED,
} from "../../config/maps";
import { initialCamera } from "../../core/maps/initialCamera";
import { MapViewPreset, viewPresetEvent } from "../../core/maps/viewPreset";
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
  const sprinting = useRef(false);

  useEffect(() => {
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

    function topDown() {
      const orbit = controls.current;

      if (orbit === null) {
        return;
      }

      const view = new Spherical().setFromVector3(
        orbit.object.position.clone().sub(orbit.target),
      );

      view.phi = MAP_GIZMO_MIN_POLAR_ANGLE;
      orbit.object.position.setFromSpherical(view).add(orbit.target);
      orbit.update();
    }

    function handleViewPreset(preset: MapViewPreset) {
      disturb();

      switch (preset) {
        case MapViewPreset.Reset:
          reset();
          break;

        case MapViewPreset.TopDown:
          topDown();
          break;
      }
    }

    function locked() {
      return document.pointerLockElement === canvas;
    }

    function stopMoving() {
      pressedKeys.current.clear();
      sprinting.current = false;
    }

    let lastForwardTap = 0;

    // Keys only move the camera while the mouse is captured
    function handleKeyDown(event: KeyboardEvent) {
      if (event.code === "Escape") {
        if (locked()) document.exitPointerLock();

        return;
      }

      if (!locked() || !MAP_MOVE_KEYS.includes(event.code)) {
        return;
      }

      event.preventDefault();
      pressedKeys.current.add(event.code);

      if (event.code === MAP_FORWARD_KEY && !event.repeat) {
        if (event.timeStamp - lastForwardTap < MAP_SPRINT_TAP_WINDOW) {
          sprinting.current = true;
        }

        lastForwardTap = event.timeStamp;
      }

      disturb();
    }

    function handleKeyUp(event: KeyboardEvent) {
      pressedKeys.current.delete(event.code);

      if (event.code === MAP_FORWARD_KEY) sprinting.current = false;
    }

    function handleLockChange() {
      if (!locked()) stopMoving();
    }

    // Clicking the scene captures the mouse, like Minecraft; Escape lets go
    function handlePointerDown(event: PointerEvent) {
      disturb();

      if (event.button === 0 && document.pointerLockElement !== canvas) {
        // the browser refuses right after the player pressed Escape
        canvas.requestPointerLock()?.catch(() => {});
      }
    }

    function handlePointerMove(event: PointerEvent) {
      const orbit = controls.current;

      if (document.pointerLockElement !== canvas || orbit === null) {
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

    viewPresetEvent.on(handleViewPreset);
    canvas.addEventListener("pointerdown", handlePointerDown);
    canvas.addEventListener("wheel", disturb);
    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", stopMoving);
    document.addEventListener("pointerlockchange", handleLockChange);

    return () => {
      if (locked()) document.exitPointerLock();

      unsubscribeExtent();
      viewPresetEvent.off(handleViewPreset);
      canvas.removeEventListener("pointerdown", handlePointerDown);
      canvas.removeEventListener("wheel", disturb);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", stopMoving);
      document.removeEventListener("pointerlockchange", handleLockChange);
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
      Number(keys.has("Space")) -
        Number(keys.has("ShiftLeft") || keys.has("ShiftRight")),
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

    const zoomScale = Math.max(
      1,
      camera.position.distanceTo(orbit.target) / MAP_PAN_DISTANCE_SCALE,
    );
    const speed =
      MAP_MOVE_SPEED *
      zoomScale *
      (sprinting.current ? MAP_SPRINT_MULTIPLIER : 1);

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
