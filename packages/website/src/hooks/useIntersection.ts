import { useCallback } from "react";

// Returns a ref that calls onIntersection whenever its element scrolls into
// view, or does nothing when onIntersection is undefined
export function useIntersection(onIntersection?: () => void) {
  const ref = useCallback(
    (element: Element | null) => {
      if (onIntersection === undefined || element === null) return;

      const observer = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) onIntersection();
      });

      observer.observe(element);

      return () => observer.disconnect();
    },
    [onIntersection],
  );

  return ref;
}
