import { Maps } from "../../stores/maps";
import { MapsPersistent } from "../../stores/mapsPersistent";
import type { MapStroke } from "../../types/mapStroke";
import { draftMapSketches } from "./mapSketches";
import { mapStrokes } from "./mapStrokes";

export function addStroke(stroke: MapStroke) {
  pushStroke(stroke);

  Maps.mutate((draft) => {
    draft.drawing.undone = [];
  });
}

// Takes from the saved strokes, so it still works on the ones from past visits
export function undoDrawing() {
  const stroke = mapStrokes(MapsPersistent.state, Maps.state.id).at(-1);

  if (stroke === undefined) return;

  MapsPersistent.mutate((draft) => {
    mapStrokes(draft, Maps.state.id).pop();
  });
  Maps.mutate((draft) => {
    draft.drawing.undone.push(stroke);
  });
}

export function redoDrawing() {
  const stroke = Maps.state.drawing.undone.at(-1);

  if (stroke === undefined) return;

  pushStroke(stroke);

  Maps.mutate((draft) => {
    draft.drawing.undone.pop();
  });
}

function pushStroke(stroke: MapStroke) {
  const id = Maps.state.id;

  MapsPersistent.mutate((draft) => {
    const sketches = draftMapSketches(draft, id);

    sketches.list[sketches.selected].strokes.push(stroke);
  });
}
