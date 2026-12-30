import type { MapDrawingColor } from "../config/mapDrawing";

// X and Y in the board's drawing units, then the pressure from 0 to 1
export type MapStrokePoint = [number, number, number];

export interface MapStroke {
  color: MapDrawingColor;
  points: MapStrokePoint[];
  // Only pens report how hard they are pressed
  simulatePressure: boolean;
}
