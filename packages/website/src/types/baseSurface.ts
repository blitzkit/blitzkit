// The highest place to draw a base circle at within the depth under the top, in
// game units, or null where there is none
export type BaseSurface = (
  x: number,
  y: number,
  top: number,
  depth: number,
) => number | null;
