import { MAP_DRAWING_BOARD_SIZE } from "../../config/mapDrawing";
import { mapStrokes } from "../../core/maps/mapStrokes";
import { Maps } from "../../stores/maps";
import { MapsPersistent } from "../../stores/mapsPersistent";
import { MapSandboxStroke } from "../MapSandboxStroke";
import styles from "./index.module.css";

export function MapSandboxDrawing() {
  const id = Maps.use((state) => state.id);
  const strokes = MapsPersistent.useDeferred(
    (state) => mapStrokes(state, id),
    [],
  );
  const current = Maps.use((state) => state.drawing.current);

  return (
    <svg
      className={styles.drawing}
      viewBox={`0 0 ${MAP_DRAWING_BOARD_SIZE} ${MAP_DRAWING_BOARD_SIZE}`}
    >
      {strokes.map((stroke, index) => (
        <MapSandboxStroke key={index} stroke={stroke} finished />
      ))}

      {current !== null && (
        <MapSandboxStroke stroke={current} finished={false} />
      )}
    </svg>
  );
}
