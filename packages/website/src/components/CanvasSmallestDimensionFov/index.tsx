import { useThree } from "@react-three/fiber";
import { useLayoutEffect } from "react";

// three's fov is always vertical; zooming out by the aspect ratio in portrait
// makes it horizontal there, so it always spans the smallest dimension
export function CanvasSmallestDimensionFov() {
  const camera = useThree((state) => state.camera);
  const width = useThree((state) => state.size.width);
  const height = useThree((state) => state.size.height);
  const invalidate = useThree((state) => state.invalidate);

  useLayoutEffect(() => {
    if (width === 0 || height === 0) return;

    camera.zoom = Math.min(1, width / height);
    camera.updateProjectionMatrix();

    invalidate();
  }, [camera, width, height, invalidate]);

  return null;
}
