import { useEffect, type RefObject } from "react";

export function usePointerDownOutside(
  element: RefObject<HTMLElement | null>,
  enabled: boolean,
  onPointerDownOutside: () => void,
) {
  useEffect(() => {
    if (!enabled) return;

    function handlePointerDown(event: PointerEvent) {
      if (!element.current!.contains(event.target as Node)) {
        onPointerDownOutside();
      }
    }

    window.addEventListener("pointerdown", handlePointerDown, {
      capture: true,
    });

    return () => {
      window.removeEventListener("pointerdown", handlePointerDown, {
        capture: true,
      });
    };
  }, [element, enabled, onPointerDownOutside]);
}
