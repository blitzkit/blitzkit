import type { MapsPersistent } from "../../stores/mapsPersistent";
import type { MapSketch, MapSketches } from "../../types/mapSketches";

// Always the same object, so stores don't see a change
export const UNTOUCHED_SKETCHES: MapSketches = createMapSketches();

export function createMapSketch(number: number) {
  return { number, name: null, strokes: [] } satisfies MapSketch;
}

function createMapSketches() {
  return { selected: 0, list: [createMapSketch(1)] } satisfies MapSketches;
}

// Adds the map to a draft of the store if it is untouched
export function draftMapSketches(draft: MapsPersistent, id: number) {
  if (!(id in draft.sketches)) draft.sketches[id] = createMapSketches();

  return draft.sketches[id];
}

export function mapSketches(state: MapsPersistent, id: number) {
  if (!(id in state.sketches)) return UNTOUCHED_SKETCHES;

  return state.sketches[id];
}
