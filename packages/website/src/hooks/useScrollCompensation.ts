import { useLayoutEffect, type RefObject } from "react";

// Scrolls the page along when the element changes height, so what comes after
// it stays in place on the screen. Browsers only do this by themselves once the
// page is scrolled, and Safari never; opt the content out of theirs with
// `overflow-anchor: none`
export function useScrollCompensation(element: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    let height = element.current!.offsetHeight;

    const observer = new ResizeObserver(() => {
      const newHeight = element.current!.offsetHeight;

      window.scrollBy({ top: newHeight - height, behavior: "instant" });

      height = newHeight;
    });

    observer.observe(element.current!);

    return () => observer.disconnect();
  }, [element]);
}
