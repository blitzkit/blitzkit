import { memo } from "react";
import {
  MAP_SKETCH_MARKER_MASK,
  MAP_SKETCH_MARKER_SIZE,
  MapSketchTool,
} from "../../config/mapSketch";
import { sketchArrowHead } from "../../core/maps/sketch";
import type { MapSketchElement } from "../../stores/mapSketch";
import styles from "./index.module.css";

interface MapSketchShapeProps {
  element: MapSketchElement;
}

// Memoized so a stroke in progress doesn't re-render everything drawn before it
export const MapSketchShape = memo(function MapSketchShape({
  element,
}: MapSketchShapeProps) {
  const { tool, team, size, points, marker } = element;
  const [first] = points;
  const last = points[points.length - 1];

  switch (tool) {
    case MapSketchTool.Pen: {
      if (points.length === 1) {
        return (
          <circle
            className={styles.dot}
            cx={first[0]}
            cy={first[1]}
            r={size / 2}
            data-team={team}
          />
        );
      }

      return (
        <polyline
          className={styles.stroke}
          points={points.map(([x, y]) => `${x},${y}`).join(" ")}
          data-team={team}
          strokeWidth={size}
        />
      );
    }

    case MapSketchTool.Line: {
      return (
        <line
          className={styles.stroke}
          x1={first[0]}
          y1={first[1]}
          x2={last[0]}
          y2={last[1]}
          data-team={team}
          strokeWidth={size}
        />
      );
    }

    case MapSketchTool.Arrow: {
      const head = sketchArrowHead(first, last, size);

      return (
        <>
          <line
            className={styles.stroke}
            x1={first[0]}
            y1={first[1]}
            x2={last[0]}
            y2={last[1]}
            data-team={team}
            strokeWidth={size}
          />
          <polygon
            className={styles.head}
            points={head.map(([x, y]) => `${x},${y}`).join(" ")}
            data-team={team}
            strokeWidth={size}
          />
        </>
      );
    }

    case MapSketchTool.Marker: {
      return (
        <rect
          className={styles.marker}
          x={first[0] - MAP_SKETCH_MARKER_SIZE / 2}
          y={first[1] - MAP_SKETCH_MARKER_SIZE / 2}
          width={MAP_SKETCH_MARKER_SIZE}
          height={MAP_SKETCH_MARKER_SIZE}
          mask={`url(#${MAP_SKETCH_MARKER_MASK}-${marker})`}
          data-team={team}
        />
      );
    }

    case MapSketchTool.Eraser:
      throw new Error("An eraser draws nothing");
  }
});
