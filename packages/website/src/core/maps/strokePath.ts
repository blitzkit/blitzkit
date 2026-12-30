import { getStroke } from "perfect-freehand";
import { MAP_DRAWING_STROKE } from "../../config/mapDrawing";
import type { MapStroke } from "../../types/mapStroke";

// The stroke's outline as an SVG path, curved through the middle of each pair
// of outline points
export function strokePath(stroke: MapStroke, finished: boolean) {
  const outline = getStroke(stroke.points, {
    ...MAP_DRAWING_STROKE,

    simulatePressure: stroke.simulatePressure,
    last: finished,
  });
  const curves = outline.map(([x, y], index) => {
    const [nextX, nextY] = outline[(index + 1) % outline.length];

    return `${x},${y} ${(x + nextX) / 2},${(y + nextY) / 2}`;
  });
  const [startX, startY] = outline[0];

  return `M${startX},${startY} Q${curves.join(" ")} Z`;
}
