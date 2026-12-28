import { useEffect, type RefObject } from "react";
import { redoSketch, undoSketch } from "../../core/maps/sketchHistory";
import { useMinimapOverlay } from "../../hooks/useMinimapOverlay";
import { MapSketchTeam } from "../../config/mapSketch";
import { Maps, MapView, MapViewStage } from "../../stores/maps";
import { MapSketchBoard } from "../MapSketchBoard";
import { MapSketchHeader } from "../MapSketchHeader";
import { MapSketchTeamPanel } from "../MapSketchTeamPanel";
import styles from "./index.module.css";

interface MapSketchProps {
  board: RefObject<HTMLDivElement | null>;
}

export function MapSketch({ board }: MapSketchProps) {
  const id = Maps.use((state) => state.id);
  const overlay = useMinimapOverlay(id);

  const supremacy = overlay !== null && overlay.supremacyBases.length > 0;
  const visible = Maps.use(
    (state) =>
      state.view === MapView.Minimap && state.viewStage >= MapViewStage.Fade,
  );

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
    <div className={styles.sketch} data-visible={visible}>
      <MapSketchTeamPanel team={MapSketchTeam.Green} />

      <div className={styles.center}>
        <MapSketchHeader supremacy={supremacy} />
        <MapSketchBoard id={id} overlay={overlay} board={board} />
      </div>

      <MapSketchTeamPanel team={MapSketchTeam.Red} />
    </div>
  );
}
