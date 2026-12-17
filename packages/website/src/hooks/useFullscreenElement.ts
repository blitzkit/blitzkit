import { useEffect, useState } from "react";

export function useFullscreenElement() {
  const [fullscreenElement, setFullscreenElement] = useState(
    typeof document === "undefined" ? null : document.fullscreenElement,
  );

  useEffect(() => {
    function handleFullscreenChange() {
      setFullscreenElement(document.fullscreenElement);
    }

    document.addEventListener("fullscreenchange", handleFullscreenChange);

    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, []);

  return fullscreenElement;
}
