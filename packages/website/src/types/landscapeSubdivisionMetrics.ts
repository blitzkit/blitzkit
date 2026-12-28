// Errors are relative to half the screen's height, except for the absolute ones
export interface LandscapeSubdivisionMetrics {
  // Horizontal, in degrees; the errors blend between the two
  normalFov: number;
  zoomFov: number;

  normalMaxHeightError: number;
  normalMaxPatchRadiusError: number;
  normalMaxAbsoluteHeightError: number;

  zoomMaxHeightError: number;
  zoomMaxPatchRadiusError: number;
  zoomMaxAbsoluteHeightError: number;
}
