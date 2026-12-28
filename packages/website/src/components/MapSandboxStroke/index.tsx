import { memo } from "react";
import { MAP_DRAWING_COLORS } from "../../config/mapDrawing";
import { strokePath } from "../../core/maps/strokePath";
import type { MapStroke } from "../../types/mapStroke";

interface MapSandboxStrokeProps {
  stroke: MapStroke;
  finished: boolean;
}

export const MapSandboxStroke = memo<MapSandboxStrokeProps>(
  ({ stroke, finished }) => (
    <path
      d={strokePath(stroke, finished)}
      fill={MAP_DRAWING_COLORS.get(stroke.color)!}
    />
  ),
);
