import { useThree } from "@react-three/fiber";
import { useLayoutEffect } from "react";
import { PerspectiveCamera } from "three";
import { RENDER_BACKEND, RenderBackend } from "../../core/three/renderBackend";

// R3F 9.4 configures a canvas again while an async renderer is still starting,
// makes a second camera from the state it read before, and only sizes cameras
// when the canvas resizes, so that camera draws nothing until then
export function CanvasCameraAspect() {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);

  useLayoutEffect(() => {
    if (RENDER_BACKEND !== RenderBackend.WebGPU) return;
    if (!(camera instanceof PerspectiveCamera) || camera.manual === true) {
      return;
    }

    camera.aspect = size.width / size.height;
    camera.updateProjectionMatrix();
  }, [camera, size]);

  return null;
}
