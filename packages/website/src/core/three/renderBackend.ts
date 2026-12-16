import { GraphicsFeatures } from "../../stores/graphicsFeatures";

export enum RenderBackend {
  WebGL,
  // three's WebGPURenderer, which runs on WebGL 2 where WebGPU has no adapter
  WebGPU,
}

/**
 * Picked once per page load: every material is built for one renderer or the
 * other, so switching takes a reload
 */
export const RENDER_BACKEND =
  typeof window !== "undefined" &&
  GraphicsFeatures.state.webgpu &&
  "gpu" in navigator
    ? RenderBackend.WebGPU
    : RenderBackend.WebGL;
