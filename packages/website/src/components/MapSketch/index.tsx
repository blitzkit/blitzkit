import { useEffect } from "react";
import { settleMapView } from "../../core/maps/settleMapView";
import { redoSketch, undoSketch } from "../../core/maps/sketchHistory";
import { useAbsoluteMapView } from "../../hooks/useAbsoluteMapView";
import { useMinimapOverlay } from "../../hooks/useMinimapOverlay";
import { MapSketchTeam } from "../../config/mapSketch";
import { Maps, MapView } from "../../stores/maps";
import { MapSketchBoard } from "../MapSketchBoard";
import { MapSketchHeader } from "../MapSketchHeader";
import { MapSketchTeamPanel } from "../MapSketchTeamPanel";
import styles from "./index.module.css";

export function MapSketch() {
  const id = Maps.use((state) => state.id);
  const overlay = useMinimapOverlay(id);

  const supremacy = overlay !== null && overlay.supremacyBases.length > 0;
  const visible = useAbsoluteMapView(MapView.Minimap);

  useEffect(() => {
    if (!visible) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement ||
        !(event.ctrlKey || event.metaKey)
      ) {
        return;
      }

      switch (event.code) {
        case "KeyZ": {
          event.preventDefault();

          if (event.shiftKey) {
            redoSketch();
          } else {
            undoSketch();
          }

          break;
        }

        case "KeyY": {
          event.preventDefault();
          redoSketch();

          break;
        }
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [visible]);

  return (
    <div
      className={styles.sketch}
      data-visible={visible}
      onTransitionEnd={settleMapView}
    >
      <MapSketchTeamPanel team={MapSketchTeam.Green} />

      <div className={styles.center}>
        <MapSketchHeader supremacy={supremacy} />
        <MapSketchBoard id={id} overlay={overlay} />
      </div>

      <MapSketchTeamPanel team={MapSketchTeam.Red} />
    </div>
  );
}
