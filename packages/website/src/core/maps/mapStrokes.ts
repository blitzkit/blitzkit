import type { MapsPersistent } from "../../stores/mapsPersistent";
import type { MapStroke } from "../../types/mapStroke";

// Always the same array, so stores don't see a change
const NO_STROKES: MapStroke[] = [];

export function mapStrokes(state: MapsPersistent, id: number) {
  if (!(id in state.drawings)) return NO_STROKES;

  return state.drawings[id];
}
