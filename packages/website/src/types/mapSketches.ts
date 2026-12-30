import type { MapStroke } from "./mapStroke";

export interface MapSketch {
  // Stays the same when other sketches are deleted
  number: number;
  // Null until renamed, which shows the automatic name
  name: string | null;
  strokes: MapStroke[];
}

export interface MapSketches {
  // An index into the list, which always has at least one sketch
  selected: number;
  list: MapSketch[];
}
