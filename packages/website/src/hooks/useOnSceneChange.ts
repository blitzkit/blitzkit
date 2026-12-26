import { useEffect } from "react";
import { displayedModelTransformEvent } from "../core/blitzkit/modelTransform";
import { sceneChangeEvent } from "../core/three/sceneChange";

/**
 * Calls back on mount and whenever shadows may have changed: the tank moved or
 * something dispatched sceneChangeEvent.
 */
export function useOnSceneChange(callback: () => void) {
  useEffect(() => {
    callback();

    displayedModelTransformEvent.on(callback);
    sceneChangeEvent.on(callback);

    return () => {
      displayedModelTransformEvent.off(callback);
      sceneChangeEvent.off(callback);
    };
  }, [callback]);
}
