import { MapGameMode } from "@blitzkit/core";
import { Soapstone } from "soapstone";
import { MapDrawingColor } from "../config/mapDrawing";
import { DEFAULT_MAP_EXTENT } from "../config/maps";
import type { MapBase, MapSpawn } from "../core/maps/extras";
import { minimapFrame, type MinimapFrame } from "../core/maps/minimapFrame";
import type { MapStroke } from "../types/mapStroke";

export enum MapView {
  Map,
  Minimap,
}

// What is on screen while switching between the views
export enum MapViewStage {
  Map,
  // The camera is moving between the user's orbit and the 2D map's pose
  Flight,
  // The 2D map is fading over the lined up scene
  Fade,
  Minimap,
}

// What dragging on the 2D map does
export enum MapBoardMode {
  Grab = "grab",
  Draw = "draw",
}

export interface MapDrawing {
  color: MapDrawingColor;
  // The one being drawn
  current: MapStroke | null;
  // The last one undone comes last
  undone: MapStroke[];
}

export interface Maps {
  id: number;
  // Whose bases are shown
  mode: MapGameMode;
  // Of every mode, empty until the map has loaded
  bases: MapBase[];
  // Empty until the map has loaded
  spawns: MapSpawn[];
  view: MapView;
  viewStage: MapViewStage;
  boardMode: MapBoardMode;
  boardFrame: MinimapFrame;
  drawing: MapDrawing;
  revealed: boolean;
  gizmo: boolean;
  fog: boolean;
}

export const Maps = new Soapstone<Maps, number>((id) => ({
  id,
  // The one mode that every map has
  mode: MapGameMode.Encounter,
  bases: [],
  spawns: [],
  view: MapView.Map,
  viewStage: MapViewStage.Map,
  boardMode: MapBoardMode.Grab,
  // Stands in until the map has loaded
  boardFrame: minimapFrame([
    -DEFAULT_MAP_EXTENT,
    -DEFAULT_MAP_EXTENT,
    DEFAULT_MAP_EXTENT,
    DEFAULT_MAP_EXTENT,
  ]),
  drawing: {
    color: MapDrawingColor.White,
    current: null,
    undone: [],
  },
  revealed: false,
  gizmo: false,
  fog: false,
}));
