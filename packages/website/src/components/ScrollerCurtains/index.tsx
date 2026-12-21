import { useCallback, useEffect, useRef } from "react";
import { clamp } from "three/src/math/MathUtils.js";
import styles from "./index.module.css";

export enum ScrollerOrientation {
  Horizontal = "horizontal",
  Vertical = "vertical",
  Both = "both",
}

enum Axis {
  X = "x",
  Y = "y",
}

enum Side {
  Start = "start",
  End = "end",
}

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

const MAX_FADE_DISTANCE = 60;
const FADE_RATIO = 0.15;
// Pixels per line for wheels that report in lines (Firefox mice)
const LINE_HEIGHT = 16;
// Idle time after which wheel events count as a new gesture
const WHEEL_GESTURE_GAP = 200;

const ORIENTATION_AXES = {
  [ScrollerOrientation.Horizontal]: [Axis.X],
  [ScrollerOrientation.Vertical]: [Axis.Y],
  [ScrollerOrientation.Both]: [Axis.X, Axis.Y],
} satisfies Record<ScrollerOrientation, Axis[]>;

const DIMENSIONS = {
  [Axis.X]: {
    scroll: "scrollLeft",
    scrollSize: "scrollWidth",
    clientSize: "clientWidth",
  },
  [Axis.Y]: {
    scroll: "scrollTop",
    scrollSize: "scrollHeight",
    clientSize: "clientHeight",
  },
} as const;

// Fades the edges of the parent element, which must already be scrollable
export function ScrollerCurtains({
  orientation = ScrollerOrientation.Horizontal,
  startCurtain = true,
  endCurtain = true,
  translateWheel = true,
}: ScrollerCurtainsProps) {
  const anchor = useRef<HTMLSpanElement>(null!);

  const sync = useCallback(
    (element: HTMLElement) => {
      for (const axis of ORIENTATION_AXES[orientation]) {
        const dimension = DIMENSIONS[axis];
        const clientSize = element[dimension.clientSize];
        const position = element[dimension.scroll];
        const overflow = element[dimension.scrollSize] - clientSize;
        const fadeDistance = Math.min(
          MAX_FADE_DISTANCE,
          clientSize * FADE_RATIO,
        );

        const start =
          !startCurtain || overflow <= 0
            ? 0
            : clamp(position / fadeDistance, 0, 1);
        const end =
          !endCurtain || overflow <= 0
            ? 0
            : clamp((overflow - position) / fadeDistance, 0, 1);

        element.style.setProperty(
          `--scroller-curtains-${axis}-${Side.Start}`,
          `${start}`,
        );
        element.style.setProperty(
          `--scroller-curtains-${axis}-${Side.End}`,
          `${end}`,
        );
      }
    },
    [orientation, startCurtain, endCurtain],
  );

  useEffect(() => {
    let element = anchor.current.parentElement!;

    // Skips boxless wrappers like astro-island to reach the actual scroller
    while (getComputedStyle(element).display === "contents") {
      element = element.parentElement!;
    }

    const handleSync = () => sync(element);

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
          ? event.deltaY * LINE_HEIGHT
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
    const translatesWheel =
      translateWheel && orientation === ScrollerOrientation.Horizontal;
    const resizeObserver = new ResizeObserver(handleSync);

    // Tracks children as they mount and unmount instead of re-subscribing every render
    const mutationObserver = new MutationObserver((records) => {
      for (const record of records) {
        record.removedNodes.forEach((node) => {
          if (node instanceof Element) resizeObserver.unobserve(node);
        });
        record.addedNodes.forEach((node) => {
          if (node instanceof Element) resizeObserver.observe(node);
        });
      }
    });

    element.classList.add(styles.target);
    resizeObserver.observe(element);
    Array.from(element.children).forEach((child) =>
      resizeObserver.observe(child),
    );
    mutationObserver.observe(element, { childList: true });
    element.addEventListener("scroll", handleSync, { passive: true });
    if (translatesWheel) element.addEventListener("wheel", handleWheel);

    handleSync();

    return () => {
      resizeObserver.disconnect();
      mutationObserver.disconnect();
      element.removeEventListener("scroll", handleSync);
      element.removeEventListener("wheel", handleWheel);
      element.classList.remove(styles.target);

      for (const axis of Object.values(Axis)) {
        for (const side of Object.values(Side)) {
          element.style.removeProperty(`--scroller-curtains-${axis}-${side}`);
        }
      }
    };
  }, [sync, orientation, translateWheel]);

  return <span ref={anchor} className={styles.anchor} />;
}
