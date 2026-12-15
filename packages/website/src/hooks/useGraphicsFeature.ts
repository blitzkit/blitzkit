import { RENDER_BACKEND, RenderBackend } from "../core/three/renderBackend";
import {
  GraphicsFeatures,
  type GraphicsFeature,
} from "../stores/graphicsFeatures";

export function useGraphicsFeature(feature: GraphicsFeature) {
  const enabled = GraphicsFeatures.use((state) => state.features[feature]);

  return RENDER_BACKEND === RenderBackend.WebGPU && enabled;
}
