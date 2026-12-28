import { useCallback } from "react";
import {
  MAP_DRAWING_COLORS,
  type MapDrawingColor,
} from "../../config/mapDrawing";
import { useStrings } from "../../hooks/useStrings";
import { MapBoardMode, Maps, MapView } from "../../stores/maps";
import { MapSandboxToolbar, MapSandboxToolbarSide } from "../MapSandboxToolbar";
import { MapSandboxToolbarButton } from "../MapSandboxToolbarButton";
import styles from "./index.module.css";

export function MapSandboxToolbarColors() {
  const strings = useStrings();

  const selected = Maps.use((state) => state.drawing.color);
  const visible = Maps.use(
    (state) =>
      state.revealed &&
      state.view === MapView.Minimap &&
      state.boardMode === MapBoardMode.Draw,
  );

  const handleSelect = useCallback((color: MapDrawingColor) => {
    Maps.mutate((draft) => {
      draft.drawing.color = color;
    });
  }, []);

  return (
    <MapSandboxToolbar side={MapSandboxToolbarSide.Left} visible={visible}>
      {[...MAP_DRAWING_COLORS].map(([color, value]) => (
        <MapSandboxToolbarButton
          key={color}
          tooltip={strings.maps.drawing_colors[color]}
          tooltipSide="right"
          selected={color === selected}
          onClick={() => handleSelect(color)}
        >
          <span className={styles.swatch} style={{ backgroundColor: value }} />
        </MapSandboxToolbarButton>
      ))}
    </MapSandboxToolbar>
  );
}
