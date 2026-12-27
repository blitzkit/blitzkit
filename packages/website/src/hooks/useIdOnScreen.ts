import { useEffect, useState } from "react";

// Whether any of the element with the id, which can be in another island, is on
// screen. Assumed to be until it's measured
export function useIdOnScreen(id: string) {
  const [onScreen, setOnScreen] = useState(true);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) =>
      setOnScreen(entry.isIntersecting),
    );

    observer.observe(document.getElementById(id)!);

    return () => observer.disconnect();
  }, [id]);

  return onScreen;
}
