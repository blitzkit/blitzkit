import { Soapstone } from "soapstone";
import type { Vector2Tuple } from "three";
import {
  MapSketchMarker,
  MapSketchTeam,
  MapSketchTool,
} from "../config/mapSketch";

export interface MapSketchElement {
  id: number;
  tool: MapSketchTool;
  team: MapSketchTeam;
  // Fraction of the board's width
  size: number;
  // Fractions of the board, from the top left
  points: Vector2Tuple[];
  marker: MapSketchMarker;
}

export interface MapSketch {
  tool: MapSketchTool;
  team: MapSketchTeam;
  size: number;
  marker: MapSketchMarker;
  elements: MapSketchElement[];
  undone: MapSketchElement[];
  nextId: number;
}

export const MapSketch = new Soapstone<MapSketch>({
  tool: MapSketchTool.Pen,
  team: MapSketchTeam.Green,
  size: 1,
  marker: MapSketchMarker.Medium,
  elements: [],
  undone: [],
  nextId: 0,
});
