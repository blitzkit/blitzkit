import { Soapstone } from "soapstone";

export interface GraphicsFeatures {
  // the renderer is picked once per page load, see RENDER_BACKEND
  webgpu: boolean;
}

export const GraphicsFeatures = new Soapstone<GraphicsFeatures>(
  { webgpu: false },
  "graphics-features",
);
