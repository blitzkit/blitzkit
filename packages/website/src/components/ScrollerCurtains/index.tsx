import { useCallback, useRef } from "react";
import {
  useScrollerCurtains,
  type ScrollerCurtainsOptions,
} from "../../hooks/useScrollerCurtains";
import styles from "./index.module.css";

// Fades the edges of the parent element, which must already be scrollable
export function ScrollerCurtains({
  orientation,
  startCurtain,
  endCurtain,
  translateWheel,
}: ScrollerCurtainsOptions) {
  const anchor = useRef<HTMLSpanElement>(null!);

  const getScroller = useCallback(() => {
    let element = anchor.current.parentElement!;

    // Skips boxless wrappers like astro-island to reach the actual scroller
    while (getComputedStyle(element).display === "contents") {
      element = element.parentElement!;
    }

    return element;
  }, []);

  useScrollerCurtains(getScroller, {
    orientation,
    startCurtain,
    endCurtain,
    translateWheel,
  });

  return <span ref={anchor} className={styles.anchor} />;
}
