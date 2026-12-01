import { invalidate, useThree } from "@react-three/fiber";
import { useEffect } from "react";
import { useOnSceneChange } from "./useOnSceneChange";

// shadow maps only re-render when the scene changes, not every frame
export function useShadowsOnDemand() {
  const gl = useThree((state) => state.gl);

  useEffect(() => {
    gl.shadowMap.autoUpdate = false;

    return () => {
      gl.shadowMap.autoUpdate = true;
    };
  }, [gl]);

  useOnSceneChange(() => {
    gl.shadowMap.needsUpdate = true;
    invalidate();
  });
}
