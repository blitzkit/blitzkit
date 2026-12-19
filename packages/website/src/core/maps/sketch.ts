import type { Vector2Tuple } from "three";
import {
  MAP_SKETCH_ARROW_HEAD,
  MAP_SKETCH_MARKER_SIZE,
  MapSketchTool,
} from "../../config/mapSketch";
import type { MapSketchElement } from "../../stores/mapSketch";

function distanceToSegment(
  [x, y]: Vector2Tuple,
  [ax, ay]: Vector2Tuple,
  [bx, by]: Vector2Tuple,
) {
  const dx = bx - ax;
  const dy = by - ay;
  const lengthSquared = dx * dx + dy * dy;
  const t =
    lengthSquared === 0
      ? 0
      : Math.max(
          0,
          Math.min(1, ((x - ax) * dx + (y - ay) * dy) / lengthSquared),
        );

  return Math.hypot(x - (ax + t * dx), y - (ay + t * dy));
}

// How far a point on the board is from what an element draws
export function sketchElementDistance(
  element: MapSketchElement,
  point: Vector2Tuple,
) {
  switch (element.tool) {
    case MapSketchTool.Marker: {
      return Math.max(
        0,
        Math.hypot(
          point[0] - element.points[0][0],
          point[1] - element.points[0][1],
        ) -
          MAP_SKETCH_MARKER_SIZE / 2,
      );
    }

    case MapSketchTool.Pen:
    case MapSketchTool.Line:
    case MapSketchTool.Arrow: {
      if (element.points.length === 1) {
        return Math.hypot(
          point[0] - element.points[0][0],
          point[1] - element.points[0][1],
        );
      }

      let distance = Infinity;

      for (let index = 1; index < element.points.length; index++) {
        distance = Math.min(
          distance,
          distanceToSegment(
            point,
            element.points[index - 1],
            element.points[index],
          ),
        );
      }

      return distance;
    }

    case MapSketchTool.Eraser:
      throw new Error("An eraser draws nothing");
  }
}

// The three corners of an arrow's head at its tip
export function sketchArrowHead(
  [fromX, fromY]: Vector2Tuple,
  [toX, toY]: Vector2Tuple,
  size: number,
) {
  const angle = Math.atan2(toY - fromY, toX - fromX);
  const length = size * MAP_SKETCH_ARROW_HEAD;
  const spread = Math.PI / 7;

  return [
    [toX, toY],
    [
      toX - length * Math.cos(angle - spread),
      toY - length * Math.sin(angle - spread),
    ],
    [
      toX - length * Math.cos(angle + spread),
      toY - length * Math.sin(angle + spread),
    ],
  ] satisfies Vector2Tuple[];
}
