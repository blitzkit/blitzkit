import { useEffect, useRef } from "react";
import {
  WHEEL_GESTURE_GAP,
  WHEEL_LINE_HEIGHT,
} from "../../config/scrollerCurtains";
import { ScrollerOrientation } from "../Scroller";
import styles from "./index.module.css";

enum WheelTarget {
  Scroller,
  Page,
}

interface ScrollerCurtainsProps {
  orientation?: ScrollerOrientation;

  // Whether the fade at each end of the scroll axis is rendered
  startCurtain?: boolean;
  endCurtain?: boolean;

  // Whether a horizontal scroller turns vertical mouse wheels sideways. Tall
  // scrollers, like tables, need the wheel to keep scrolling the page
  translateWheel?: boolean;
}

// Skips boxless wrappers like astro-island to reach the actual scroller
function getScroller(anchor: HTMLElement) {
  let element = anchor.parentElement!;

  while (getComputedStyle(element).display === "contents") {
    element = element.parentElement!;
  }

  return element;
}

// Fades the edges of the parent element, which must already be scrollable
export function ScrollerCurtains({
  orientation = ScrollerOrientation.Horizontal,
  startCurtain = true,
  endCurtain = true,
  translateWheel = true,
}: ScrollerCurtainsProps) {
  const anchor = useRef<HTMLSpanElement>(null!);

  useEffect(() => {
    if (!translateWheel || orientation !== ScrollerOrientation.Horizontal) {
      return;
    }

    const element = getScroller(anchor.current);

    let lastWheel = -Infinity;
    let wheelTarget = WheelTarget.Scroller;

    // Mouse wheels only scroll vertically, so horizontal scrollers translate
    // them. Browsers latch a wheel gesture to one scroll target, so the target
    // is picked once per gesture: one that starts at an edge goes to the page
    // and stays there even if it reverses, and one that reaches an edge stays
    // here so it doesn't spill into the page
    const handleWheel = (event: WheelEvent) => {
      // Trackpads and native shift scrolling already move sideways
      if (event.deltaX !== 0) return;

      const overflow = element.scrollWidth - element.clientWidth;

      if (overflow <= 0) return;

      const delta =
        event.deltaMode === WheelEvent.DOM_DELTA_LINE
          ? event.deltaY * WHEEL_LINE_HEIGHT
          : event.deltaY;
      const now = performance.now();

      if (now - lastWheel >= WHEEL_GESTURE_GAP) {
        const atEdge =
          delta < 0
            ? element.scrollLeft <= 0
            : element.scrollLeft >= overflow - 1;

        wheelTarget = atEdge ? WheelTarget.Page : WheelTarget.Scroller;
      }

      lastWheel = now;

      // A gesture already latched to the page can't be cancelled anymore
      if (wheelTarget === WheelTarget.Page || !event.cancelable) return;

      event.preventDefault();

      element.scrollLeft += delta;
    };

    element.addEventListener("wheel", handleWheel);

    return () => element.removeEventListener("wheel", handleWheel);
  }, [orientation, translateWheel]);

  return (
    <span
      ref={anchor}
      className={styles.anchor}
      data-orientation={orientation}
      data-start-curtain={startCurtain}
      data-end-curtain={endCurtain}
    />
  );
}
