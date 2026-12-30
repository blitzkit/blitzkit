import type { MapsPersistent } from "../../stores/mapsPersistent";
import { mapSketches } from "./mapSketches";

// The finished strokes of the map's selected sketch
export function mapStrokes(state: MapsPersistent, id: number) {
  const sketches = mapSketches(state, id);

  return sketches.list[sketches.selected].strokes;
}
