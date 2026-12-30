import { alias } from "@blitzkit/core";
import { useEffect, useRef, type CSSProperties, type RefObject } from "react";
import { MAP_BOARD_LENGTH } from "../../config/mapCamera";
import { MapBoardView } from "../../core/maps/boardView";
import { MapDrawingPen } from "../../core/maps/drawingPen";
import { Maps, MapView, MapViewStage } from "../../stores/maps";
import { ArmorHash } from "../ArmorHash";
import { MapSandboxBaseMarkers } from "../MapSandboxBaseMarkers";
import { MapSandboxSpawnMarkers } from "../MapSandboxSpawnMarkers";
import { MapSandboxDrawing } from "../MapSandboxDrawing";
import styles from "./index.module.css";

interface MapSandboxTopDownProps {
  board: RefObject<HTMLDivElement | null>;
}

export function MapSandboxTopDown({ board }: MapSandboxTopDownProps) {
  const surface = useRef<HTMLDivElement>(null);

  const id = Maps.use((state) => state.id);
  const mode = Maps.use((state) => state.boardMode);
  const frame = Maps.use((state) => state.boardFrame);
  const visible = Maps.use(
    (state) =>
      state.view === MapView.Minimap && state.viewStage >= MapViewStage.Fade,
  );

  useEffect(() => {
    const view = new MapBoardView(board.current!);
    const pen = new MapDrawingPen(board.current!);
    const disconnectView = view.connect(surface.current!);
    const disconnectPen = pen.connect(surface.current!);

    return () => {
      disconnectView();
      disconnectPen();
    };
  }, [board]);

  return (
    <div
      className={styles["top-down"]}
      ref={surface}
      data-visible={visible}
      data-mode={mode}
    >
      <ArmorHash />

      <div
        className={styles.board}
        ref={board}
        style={
          {
            "--length": MAP_BOARD_LENGTH,
            "--inset-x": `${frame.insetX * 100}%`,
            "--inset-y": `${frame.insetY * 100}%`,
          } as CSSProperties
        }
      >
        <img
          className={styles.image}
          src={alias("api", `maps/${id}/icons/top-down.webp`)}
          draggable={false}
        />

        <MapSandboxSpawnMarkers frame={frame} />
        <MapSandboxBaseMarkers frame={frame} />
        <MapSandboxDrawing />
      </div>
    </div>
  );
}
