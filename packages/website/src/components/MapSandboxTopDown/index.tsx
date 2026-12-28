import { alias } from "@blitzkit/core";
import type { RefObject } from "react";
import { Maps, MapView, MapViewStage } from "../../stores/maps";
import styles from "./index.module.css";

interface MapSandboxTopDownProps {
  board: RefObject<HTMLImageElement | null>;
}

export function MapSandboxTopDown({ board }: MapSandboxTopDownProps) {
  const id = Maps.use((state) => state.id);
  const visible = Maps.use(
    (state) =>
      state.view === MapView.Minimap && state.viewStage >= MapViewStage.Fade,
  );

  return (
    <div className={styles["top-down"]} data-visible={visible}>
      <img
        className={styles.board}
        ref={board}
        src={alias("api", `maps/${id}/icons/top-down.webp`)}
        draggable={false}
      />
    </div>
  );
}
