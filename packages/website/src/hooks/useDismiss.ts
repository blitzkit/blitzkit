import { useEffect, type RefObject } from "react";

// Pressing outside of the element or hitting escape dismisses it
export function useDismiss(
  element: RefObject<HTMLElement | null>,
  isEnabled: boolean,
  onDismiss: () => void,
) {
  useEffect(() => {
    if (!isEnabled) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (!element.current!.contains(event.target as Node)) onDismiss();
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onDismiss();
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [element, isEnabled, onDismiss]);
}
