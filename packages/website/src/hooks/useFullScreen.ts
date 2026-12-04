import { useFullscreenElement } from "./useFullscreenElement";

export function useFullScreen() {
  return useFullscreenElement() !== null;
}
