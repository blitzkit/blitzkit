import type { LandscapeSubdivisionMetrics } from "../types/landscapeSubdivisionMetrics";

// Quads along each side of a patch, whatever its level
export const LANDSCAPE_PATCH_SIZE_QUADS = 2 ** 3;

// The client's defaults, which no map overrides
export const LANDSCAPE_SUBDIVISION_METRICS: LandscapeSubdivisionMetrics = {
  normalFov: 70,
  zoomFov: 6.5,

  normalMaxHeightError: 0.014,
  normalMaxPatchRadiusError: 0.45,
  normalMaxAbsoluteHeightError: 3,

  zoomMaxHeightError: 0.03,
  zoomMaxPatchRadiusError: 0.9,
  zoomMaxAbsoluteHeightError: 3,
};
