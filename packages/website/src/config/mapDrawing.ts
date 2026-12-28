import { blueDark, greenDark, redDark } from "@radix-ui/colors";
import type { StrokeOptions } from "perfect-freehand";

export enum MapDrawingColor {
  Green = "green",
  Red = "red",
  Blue = "blue",
  White = "white",
}

export const MAP_DRAWING_COLORS = new Map([
  [MapDrawingColor.Green, greenDark.green9],
  [MapDrawingColor.Red, redDark.red9],
  [MapDrawingColor.Blue, blueDark.blue9],
  // Radix's white is alpha only, so it has no step 9
  [MapDrawingColor.White, "white"],
]);

// The length of the board's side in the units strokes are drawn in
export const MAP_DRAWING_BOARD_SIZE = 1000;

// Points closer than this to the last one are skipped, and the rest are rounded
// to these decimals, since drawings have to fit in the browser's local storage
export const MAP_DRAWING_MIN_POINT_DISTANCE = 1;
export const MAP_DRAWING_POINT_DECIMALS = 2;

export const MAP_DRAWING_STROKE: StrokeOptions = {
  size: 12,
  thinning: 0.6,
  smoothing: 0.5,
  streamline: 0.5,
};
