import { Soapstone } from "soapstone";
import { DEFAULT_MAP_EXTENT } from "../config/maps";
import { minimapFrame, type MinimapFrame } from "../core/maps/minimapFrame";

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
  Edit = "edit",
}

export interface Maps {
  id: number;
  view: MapView;
  viewStage: MapViewStage;
  boardMode: MapBoardMode;
  boardFrame: MinimapFrame;
  revealed: boolean;
  gizmo: boolean;
  fog: boolean;
}

export const Maps = new Soapstone<Maps, number>((id) => ({
  id,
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
  revealed: false,
  gizmo: false,
  fog: false,
}));
