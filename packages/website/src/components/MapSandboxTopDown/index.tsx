import { alias } from "@blitzkit/core";
import { useEffect, useRef, type CSSProperties, type RefObject } from "react";
import { MapBoardView } from "../../core/maps/boardView";
import { Maps, MapView, MapViewStage } from "../../stores/maps";
import { ArmorHash } from "../ArmorHash";
import styles from "./index.module.css";

interface MapSandboxTopDownProps {
  board: RefObject<HTMLImageElement | null>;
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
    const disconnect = view.connect(surface.current!);

    return disconnect;
  }, [board]);

  return (
    <div
      className={styles["top-down"]}
      ref={surface}
      data-visible={visible}
      data-mode={mode}
    >
      <ArmorHash />

      <img
        className={styles.board}
        ref={board}
        style={
          {
            "--inset-x": `${frame.insetX * 100}%`,
            "--inset-y": `${frame.insetY * 100}%`,
          } as CSSProperties
        }
        src={alias("api", `maps/${id}/icons/top-down.webp`)}
        draggable={false}
      />
    </div>
  );
}
