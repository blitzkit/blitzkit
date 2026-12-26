import { useFullscreenElement } from "./useFullscreenElement";

export function useFullScreen() {
  const fullscreenElement = useFullscreenElement();

  return fullscreenElement !== null;
}
