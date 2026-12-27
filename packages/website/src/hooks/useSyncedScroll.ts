import { useEffect, type RefObject } from "react";

// Keeps two elements at the same horizontal scroll, whichever one is scrolled
export function useSyncedScroll(
  first: RefObject<HTMLElement | null>,
  second: RefObject<HTMLElement | null>,
) {
  useEffect(() => {
    const firstElement = first.current!;
    const secondElement = second.current!;

    // Following fires a scroll on the follower; echoing it back would drag the
    // scroller in use to a stale position
    let echo: HTMLElement | null = null;

    function follow(source: HTMLElement, target: HTMLElement) {
      return () => {
        if (echo === source) {
          echo = null;
          return;
        }

        if (target.scrollLeft === source.scrollLeft) return;

        echo = target;
        target.scrollLeft = source.scrollLeft;
      };
    }

    const followFirst = follow(firstElement, secondElement);
    const followSecond = follow(secondElement, firstElement);

    firstElement.addEventListener("scroll", followFirst, { passive: true });
    secondElement.addEventListener("scroll", followSecond, { passive: true });

    return () => {
      firstElement.removeEventListener("scroll", followFirst);
      secondElement.removeEventListener("scroll", followSecond);
    };
  }, [first, second]);
}
