import type { MapFog } from "../core/maps/extras";

// The defaults vp-fog-props.slh gives to what a scene leaves out
export const MAP_FOG_DEFAULTS = {
  enabled: false,
  linear: false,
  atmosphere: false,
  halfspace: false,
  halfspaceLinear: false,
  color: [1, 0, 0],
  limit: 1,
  start: 10,
  end: 100,
  density: 1,
  atmosphereDistance: 100,
  atmosphereColorSun: [0, 1, 0],
  atmosphereColorSky: [0, 0, 1],
  atmosphereScattering: 0.5,
  halfspaceHeight: 10,
  halfspaceFalloff: 1,
  halfspaceDensity: 1,
  halfspaceLimit: 1,
} satisfies Omit<MapFog, "toLightDirection">;
