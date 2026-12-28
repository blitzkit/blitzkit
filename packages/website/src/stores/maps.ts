import { Soapstone } from "soapstone";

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

export enum MapMode {
  Encounter,
  Supremacy,
}

export interface Maps {
  id: number;
  view: MapView;
  viewStage: MapViewStage;
  mode: MapMode;
  disturbed: boolean;
  revealed: boolean;
  gizmo: boolean;
  fog: boolean;
}

export const Maps = new Soapstone<Maps, number>((id) => ({
  id,
  view: MapView.Map,
  viewStage: MapViewStage.Map,
  mode: MapMode.Encounter,
  disturbed: false,
  revealed: false,
  gizmo: false,
  fog: false,
}));
