import { MAP_COVER_ORTHOGRAPHIC_MARGIN } from "../../config/mapCovers";

export interface MinimapFrame {
  // In game units
  centerX: number;
  centerY: number;
  // The length of the board's side
  size: number;
}

// Mirrors the orthographic top-down render: the playable area's longer side,
// centered, with a margin around it, and north up
export function minimapFrame([minX, minY, maxX, maxY]: number[]) {
  return {
    centerX: (minX + maxX) / 2,
    centerY: (minY + maxY) / 2,
    size: Math.max(maxX - minX, maxY - minY) * MAP_COVER_ORTHOGRAPHIC_MARGIN,
  } satisfies MinimapFrame;
}
