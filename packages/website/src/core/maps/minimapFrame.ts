import { MAP_COVER_ORTHOGRAPHIC_MARGIN } from "../../config/mapCovers";

export interface MinimapFrame {
  // In game units
  centerX: number;
  centerY: number;
  // The length of the board's side
  size: number;
  // From the board's edges to the playable area, relative to the board's side
  insetX: number;
  insetY: number;
}

// Mirrors the orthographic top-down render: the playable area's longer side,
// centered, with a margin around it, and north up
export function minimapFrame([minX, minY, maxX, maxY]: number[]) {
  const width = maxX - minX;
  const height = maxY - minY;
  const size = Math.max(width, height) * MAP_COVER_ORTHOGRAPHIC_MARGIN;

  return {
    centerX: (minX + maxX) / 2,
    centerY: (minY + maxY) / 2,
    size,
    insetX: (1 - width / size) / 2,
    insetY: (1 - height / size) / 2,
  } satisfies MinimapFrame;
}
