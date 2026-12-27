import { useThree } from "@react-three/fiber";
import { useLayoutEffect } from "react";
import { useSmallestDimensionZoom } from "../../hooks/useSmallestDimensionZoom";

export function CanvasSmallestDimensionFov() {
  const camera = useThree((state) => state.camera);
  const invalidate = useThree((state) => state.invalidate);
  const zoom = useSmallestDimensionZoom();

  useLayoutEffect(() => {
    camera.zoom = zoom;
    camera.updateProjectionMatrix();

    invalidate();
  }, [camera, zoom, invalidate]);

  return null;
}
