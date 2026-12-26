import {
  SHEET_DISMISS_RATIO,
  SHEET_DRAG_SLOP,
  SHEET_FLICK_TIMEOUT,
  SHEET_PROJECTION,
} from "../config/sheet";
import { isSheet } from "./isSheet";

interface SheetDrag {
  startX: number;
  startY: number;

  y: number;
  time: number;
  // Pixels per millisecond, positive downward
  velocity: number;

  claimed: boolean;
}

interface SheetDismissOptions {
  // Follows the finger down and says it's being dragged in `data-dragging`
  sheet: HTMLElement;
  // Always drags the sheet. Clicked to close it, so it has to be the closing
  // control itself
  grip: HTMLElement;
  // Scrolls natively, only dragging the sheet when there's nothing to scroll
  surface: HTMLElement;
}

function isScrolled(target: EventTarget | null, surface: HTMLElement) {
  let element = target instanceof Element ? target : null;

  while (element !== null && surface.contains(element)) {
    if (element.scrollTop > 0) return true;

    element = element.parentElement;
  }

  return false;
}

// Lets a sheet be dragged down to close it. Returns a function that unbinds
// everything
export function bindSheetDismiss({
  sheet,
  grip,
  surface,
}: SheetDismissOptions) {
  const controller = new AbortController();
  const { signal } = controller;

  let drag: SheetDrag | null = null;
  let offset = 0;
  let suppressClick = false;

  function press(x: number, y: number, time: number) {
    if (!isSheet()) return;

    drag = { startX: x, startY: y, y, time, velocity: 0, claimed: false };
  }

  function claim(drag: SheetDrag) {
    drag.claimed = true;
    sheet.dataset.dragging = "true";
  }

  function move(drag: SheetDrag, y: number, time: number) {
    const elapsed = time - drag.time;

    if (elapsed > 0) {
      drag.velocity = (drag.velocity + (y - drag.y) / elapsed) / 2;
      drag.y = y;
      drag.time = time;
    }

    offset = Math.max(0, y - drag.startY);
    sheet.style.translate = `0 ${offset}px`;
  }

  function release(time: number) {
    const released = drag;

    drag = null;

    if (released === null || !released.claimed) return;

    const flicked = time - released.time < SHEET_FLICK_TIMEOUT;
    const velocity = flicked ? released.velocity : 0;
    const projected = offset + velocity * SHEET_PROJECTION;

    sheet.dataset.dragging = "false";

    // Closing keeps the offset, so the exit animation picks up from it
    if (projected > sheet.offsetHeight * SHEET_DISMISS_RATIO) {
      grip.click();
    } else {
      sheet.style.removeProperty("translate");
    }
  }

  grip.addEventListener(
    "pointerdown",
    (event) => {
      if (!event.isPrimary || event.button !== 0) return;

      suppressClick = false;
      press(event.clientX, event.clientY, event.timeStamp);
    },
    { signal },
  );

  grip.addEventListener(
    "pointermove",
    (event) => {
      if (!event.isPrimary || drag === null) return;

      // The button was let go outside the grip before the drag was captured
      if (event.buttons === 0) {
        release(event.timeStamp);

        return;
      }

      if (!drag.claimed) {
        const distance = Math.abs(event.clientY - drag.startY);

        if (distance < SHEET_DRAG_SLOP) return;

        grip.setPointerCapture(event.pointerId);
        suppressClick = true;
        claim(drag);
      }

      move(drag, event.clientY, event.timeStamp);
    },
    { signal },
  );

  for (const type of ["pointerup", "pointercancel"] as const) {
    grip.addEventListener(
      type,
      (event) => {
        if (event.isPrimary) release(event.timeStamp);
      },
      { signal },
    );
  }

  // Letting go of a drag would otherwise close the sheet even if it was barely
  // moved. Clicks made by code are let through, since that's how it closes
  grip.addEventListener(
    "click",
    (event) => {
      if (!suppressClick || !event.isTrusted) return;

      suppressClick = false;
      event.preventDefault();
      event.stopPropagation();
    },
    { capture: true, signal },
  );

  // Touch events rather than pointer events, since only they can take a
  // gesture away from native scrolling depending on its direction
  surface.addEventListener(
    "touchstart",
    (event) => {
      if (event.touches.length > 1) return;

      const { clientX, clientY } = event.touches[0];

      press(clientX, clientY, event.timeStamp);
    },
    { passive: true, signal },
  );

  surface.addEventListener(
    "touchmove",
    (event) => {
      if (drag === null) return;

      const { clientX, clientY } = event.touches[0];

      if (!drag.claimed) {
        const x = clientX - drag.startX;
        const y = clientY - drag.startY;

        if (x === 0 && y === 0) return;

        const shrinks = y > Math.abs(x) && !isScrolled(event.target, surface);

        if (!event.cancelable || !shrinks) {
          drag = null;

          return;
        }

        claim(drag);
      }

      if (event.cancelable) event.preventDefault();

      move(drag, clientY, event.timeStamp);
    },
    { passive: false, signal },
  );

  for (const type of ["touchend", "touchcancel"] as const) {
    surface.addEventListener(type, (event) => release(event.timeStamp), {
      signal,
    });
  }

  return () => controller.abort();
}
