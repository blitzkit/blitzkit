import { Graphics } from "../types/graphics";
import type { MapGraphicsConfig } from "../types/mapGraphicsConfig";
import { MAP_SHADOW_MAP_SIZE } from "./maps";

export const MAP_GRAPHICS: Record<Graphics, MapGraphicsConfig> = {
  [Graphics.Low]: {
    maxPixelRatio: 0.75,
    shadowMapSize: null,
    grass: false,
  },

  [Graphics.Medium]: {
    maxPixelRatio: 1,
    shadowMapSize: 2 ** 11,
    grass: true,
  },

  [Graphics.High]: {
    maxPixelRatio: 1.5,
    shadowMapSize: MAP_SHADOW_MAP_SIZE,
    grass: true,
  },
};
