import { ResetIcon } from "@radix-ui/react-icons";
import { redoDrawing, undoDrawing } from "../../core/maps/drawingHistory";
import { mapStrokes } from "../../core/maps/mapStrokes";
import { useMapDrawingShortcuts } from "../../hooks/useMapDrawingShortcuts";
import { useStrings } from "../../hooks/useStrings";
import { Maps, MapView } from "../../stores/maps";
import { MapsPersistent } from "../../stores/mapsPersistent";
import { MapSandboxToolbarButton } from "../MapSandboxToolbarButton";
import styles from "./index.module.css";

export function MapSandboxToolbarHistory() {
  const strings = useStrings();

  const id = Maps.use((state) => state.id);
  const undoable = MapsPersistent.useDeferred(
    (state) => mapStrokes(state, id).length > 0,
    false,
  );
  const redoable = Maps.use((state) => state.drawing.undone.length > 0);
  const visible = Maps.use(
    (state) => state.revealed && state.view === MapView.Minimap,
  );

  useMapDrawingShortcuts(visible);

  return (
    <div className={styles.history}>
      <MapSandboxToolbarButton
        tooltip={strings.maps.undo}
        tooltipSide="left"
        disabled={!undoable}
        onClick={undoDrawing}
      >
        <ResetIcon />
      </MapSandboxToolbarButton>

      <MapSandboxToolbarButton
        tooltip={strings.maps.redo}
        tooltipSide="left"
        disabled={!redoable}
        onClick={redoDrawing}
      >
        <ResetIcon className={styles["redo-icon"]} />
      </MapSandboxToolbarButton>
    </div>
  );
}
