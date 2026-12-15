import { Soapstone } from "soapstone";

// keys into strings.settings.graphics_features
export enum GraphicsFeature {
  PrecompileShaders = "precompile_shaders",
  UnifiedCamouflagePipeline = "unified_camouflage_pipeline",
  RayTracedArmor = "ray_traced_armor",
}

export const GRAPHICS_FEATURES = Object.values(GraphicsFeature);

export interface GraphicsFeatures {
  // the renderer is picked once per page load, see RENDER_BACKEND
  webgpu: boolean;
  features: Record<GraphicsFeature, boolean>;
}

// new rendering work is on while developing, so it gets tested against the
// WebGL renderer, and off everywhere else until it matches
const DEVELOPMENT = import.meta.env.PUBLIC_ENVIRONMENT === "development";

export const GraphicsFeatures = new Soapstone<GraphicsFeatures>(
  {
    webgpu: DEVELOPMENT,
    features: {
      [GraphicsFeature.PrecompileShaders]: DEVELOPMENT,
      [GraphicsFeature.UnifiedCamouflagePipeline]: DEVELOPMENT,
      [GraphicsFeature.RayTracedArmor]: DEVELOPMENT,
    },
  },
  "graphics-features",
);
