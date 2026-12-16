import { Soapstone } from "soapstone";

export interface GraphicsFeatures {
  // the renderer is picked once per page load, see RENDER_BACKEND
  webgpu: boolean;
}

// new rendering work is on while developing, so it gets tested against the
// WebGL renderer, and off everywhere else until it matches
const DEVELOPMENT = import.meta.env.PUBLIC_ENVIRONMENT === "development";

export const GraphicsFeatures = new Soapstone<GraphicsFeatures>(
  { webgpu: DEVELOPMENT },
  "graphics-features",
);
