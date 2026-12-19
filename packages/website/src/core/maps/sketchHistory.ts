import { MapSketch } from "../../stores/mapSketch";

export function undoSketch() {
  MapSketch.mutate((state) => {
    const element = state.elements.pop();

    if (element !== undefined) {
      state.undone.push(element);
    }
  });
}

export function redoSketch() {
  MapSketch.mutate((state) => {
    const element = state.undone.pop();

    if (element !== undefined) {
      state.elements.push(element);
    }
  });
}

export function clearSketch() {
  MapSketch.mutate((state) => {
    state.elements = [];
    state.undone = [];
  });
}
