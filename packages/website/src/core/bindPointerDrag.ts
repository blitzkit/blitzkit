import { Vector2 } from "three";
import { controlsEnabledEvent } from "./controlsEnabled";

// Follows the pointer from a press until it's let go, keeping the camera still
export function bindPointerDrag(
  start: { clientX: number; clientY: number },
  onDrag: (delta: Vector2) => void,
) {
  const controller = new AbortController();
  const { signal } = controller;
  const position = new Vector2(start.clientX, start.clientY);

  function release() {
    controller.abort();
    controlsEnabledEvent.dispatch(true);
  }

  controlsEnabledEvent.dispatch(false);

  window.addEventListener(
    "pointermove",
    (event) => {
      const next = new Vector2(event.clientX, event.clientY);
      const delta = next.clone().sub(position);

      position.copy(next);
      onDrag(delta);
    },
    { signal },
  );
  window.addEventListener("pointerup", release, { signal });
  window.addEventListener("pointercancel", release, { signal });
}
