import { Soapstone } from "soapstone";

export enum MapView {
  Map,
  Minimap,
}

export enum MapMode {
  Encounter,
  Supremacy,
}

export interface Maps {
  id: number;
  view: MapView;
  // Trails view until the outgoing view has faded out
  shownView: MapView;
  mode: MapMode;
  disturbed: boolean;
  revealed: boolean;
  gizmo: boolean;
  extent: number | null;
}

export const Maps = new Soapstone<Maps, number>((id) => ({
  id,
  view: MapView.Map,
  shownView: MapView.Map,
  mode: MapMode.Encounter,
  disturbed: false,
  revealed: false,
  gizmo: false,
  extent: null,
}));
