import { alias } from "@blitzkit/core";
import type { RefObject } from "react";
import { api } from "../../api/dynamic";
import { MAP_MINIMAP_FRAME } from "../../config/maps";
import { useUnwrapper } from "../../hooks/useUnwrapper";
import { Maps, MapView } from "../../stores/maps";
import { MapSandboxBaseMarkers } from "../MapSandboxBaseMarkers";
import { MapSandboxSpawnMarkers } from "../MapSandboxSpawnMarkers";
import { SandboxEdge, SandboxEdgeSide } from "../SandboxEdge";
import styles from "./index.module.css";

const maps = await api.maps();

interface MapSandboxMinimapProps {
  // MapSandboxMinimapTracker places the markers through it
  minimap: RefObject<HTMLDivElement | null>;
}

export function MapSandboxMinimap({ minimap }: MapSandboxMinimapProps) {
  const unwrap = useUnwrapper();

  const id = Maps.use((state) => state.id);
  const visible = Maps.use(
    (state) => state.revealed && state.view === MapView.Map,
  );

  return (
    <SandboxEdge side={SandboxEdgeSide.TopLeft} visible={visible}>
      <div className={styles.minimap} ref={minimap}>
        <img
          className={styles.image}
          alt={unwrap(maps.maps[id].name!)}
          src={alias("api", `maps/${id}/icons/minimap.webp`)}
          draggable="false"
        />

        <MapSandboxSpawnMarkers frame={MAP_MINIMAP_FRAME} />
        <MapSandboxBaseMarkers frame={MAP_MINIMAP_FRAME} />

        <svg className={styles.pivot} viewBox="0 0 16 16">
          <path
            className={styles.outline}
            d="M8 1 V5 M8 11 V15 M1 8 H5 M11 8 H15"
          />
          <path
            className={styles.line}
            d="M8 1 V5 M8 11 V15 M1 8 H5 M11 8 H15"
          />
          <circle className={styles.dot} cx="8" cy="8" r="1.5" />
        </svg>

        <svg className={styles.camera} viewBox="0 0 64 64">
          <path
            className={styles.view}
            d="M32 32 L18 4 A31.3 31.3 0 0 1 46 4 Z"
          />
          <path className={styles.arrow} d="M32 24 L38 39 L32 36 L26 39 Z" />
        </svg>
      </div>
    </SandboxEdge>
  );
}
