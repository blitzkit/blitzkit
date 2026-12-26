import { EventManager } from "@blitzkit/core";

export enum MapViewPreset {
  Reset,
  TopDown,
}

export const viewPresetEvent = new EventManager<MapViewPreset>();
