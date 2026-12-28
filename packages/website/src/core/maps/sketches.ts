import { maxBy } from "lodash-es";
import { Maps } from "../../stores/maps";
import { MapsPersistent } from "../../stores/mapsPersistent";
import { createMapSketch, draftMapSketches } from "./mapSketches";

export function selectSketch(index: number) {
  const id = Maps.state.id;

  // An untouched map has only the one sketch, which is already selected
  if (!(id in MapsPersistent.state.sketches)) return;

  MapsPersistent.mutate((draft) => {
    draft.sketches[id].selected = index;
  });

  clearUndone();
}

export function createSketch() {
  MapsPersistent.mutate((draft) => {
    const sketches = draftMapSketches(draft, Maps.state.id);
    const last = maxBy(sketches.list, (sketch) => sketch.number)!;
    const sketch = createMapSketch(last.number + 1);

    sketches.selected = sketches.list.push(sketch) - 1;
  });

  clearUndone();
}

export function deleteSketch() {
  const id = Maps.state.id;

  if (!(id in MapsPersistent.state.sketches)) return;

  MapsPersistent.mutate((draft) => {
    const sketches = draft.sketches[id];

    sketches.list.splice(sketches.selected, 1);

    // Without any sketches left, the map is untouched again
    if (sketches.list.length === 0) delete draft.sketches[id];
    else {
      sketches.selected = Math.min(sketches.selected, sketches.list.length - 1);
    }
  });

  clearUndone();
}

// Null goes back to the automatic name
export function renameSketch(name: string | null) {
  MapsPersistent.mutate((draft) => {
    const sketches = draftMapSketches(draft, Maps.state.id);

    sketches.list[sketches.selected].name = name;
  });
}

// Undone strokes belong to the sketch they were taken from
function clearUndone() {
  Maps.mutate((draft) => {
    draft.drawing.undone = [];
  });
}
