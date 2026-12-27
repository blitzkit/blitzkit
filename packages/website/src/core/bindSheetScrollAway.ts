import { SHEET_DRAG_SLOP } from "../config/sheet";
import { isSheet } from "./isSheet";

// Counts the open surfaces locking the page's scroll, set by
// react-remove-scroll-bar through Radix
const LOCK_ATTRIBUTE = "data-scroll-locked";

// Lets a swipe that starts on the overlay scroll the page behind it natively,
// momentum included. Returns a function that unbinds everything
export function bindSheetScrollAway(
  overlay: HTMLElement,
  onScrollAway: () => void,
) {
  const controller = new AbortController();
  const { signal } = controller;

  let startY: number | null = null;

  overlay.addEventListener(
    "touchstart",
    (event) => {
      startY = null;

      if (event.target !== overlay || event.touches.length > 1 || !isSheet()) {
        return;
      }

      startY = event.touches[0].clientY;

      // The browser picks what a swipe scrolls as it starts, so by the time the
      // dialog closes it's too late to unlock. Radix copes with it being gone
      if (document.body.getAttribute(LOCK_ATTRIBUTE) === "1") {
        document.body.removeAttribute(LOCK_ATTRIBUTE);
      }
    },
    { passive: true, signal },
  );

  overlay.addEventListener(
    "touchmove",
    (event) => {
      if (event.target !== overlay || !isSheet()) return;

      // Radix cancels the scroll from a listener on the document
      event.stopPropagation();

      if (startY === null) return;

      const distance = Math.abs(event.touches[0].clientY - startY);

      if (distance < SHEET_DRAG_SLOP) return;

      startY = null;
      onScrollAway();
    },
    { passive: true, signal },
  );

  return () => controller.abort();
}
