import type { MouseEvent } from "react";

// What a browser sends for a tap, in order
const TAP_EVENTS = [
  "pointerover",
  "pointerdown",
  "pointerup",
  "pointerout",
  "click",
];

// Repeats a tap on whatever is under the tapped element. A touch that turned
// into a scroll never clicks, so an element using this can still be scrolled
export function forwardTap({
  currentTarget,
  clientX,
  clientY,
}: MouseEvent<HTMLElement>) {
  const target = document
    .elementsFromPoint(clientX, clientY)
    .find((element) => !currentTarget.contains(element))!;

  for (const type of TAP_EVENTS) {
    const event = new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      composed: true,
      view: window,
      clientX,
      clientY,
      pointerType: "touch",
      isPrimary: true,
    });

    target.dispatchEvent(event);
  }
}
