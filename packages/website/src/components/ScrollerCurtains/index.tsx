import { useCallback, useRef } from "react";
import {
  ScrollerOrientation,
  useScrollerCurtains,
  type ScrollerCurtainsOptions,
} from "../../hooks/useScrollerCurtains";
import styles from "../../ui/scrollerCurtains.module.css";

interface ScrollerCurtainsProps extends ScrollerCurtainsOptions {
  // Whether the fade at each end of the scroll axis is rendered
  startCurtain?: boolean;
  endCurtain?: boolean;
}

// Fades the edges of the parent element, which must already be scrollable
export function ScrollerCurtains({
  orientation = ScrollerOrientation.Horizontal,
  startCurtain = true,
  endCurtain = true,
  translateWheel,
}: ScrollerCurtainsProps) {
  const anchor = useRef<HTMLSpanElement>(null!);

  const getScroller = useCallback(() => {
    let element = anchor.current.parentElement!;

    // Skips boxless wrappers like astro-island to reach the actual scroller
    while (getComputedStyle(element).display === "contents") {
      element = element.parentElement!;
    }

    return element;
  }, []);

  useScrollerCurtains(getScroller, { orientation, translateWheel });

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
