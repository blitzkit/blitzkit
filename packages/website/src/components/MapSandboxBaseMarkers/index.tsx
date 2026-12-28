import type { CSSProperties } from "react";
import { MAP_BASE_MINIMAP_ICON_SCALE } from "../../config/mapBases";
import { MAP_MINIMAP_FRAME } from "../../config/maps";
import type { MapFrame } from "../../core/maps/minimapFrame";
import { Maps } from "../../stores/maps";
import { MapSandboxBaseIcon } from "../MapSandboxBaseIcon";
import styles from "./index.module.css";

// In game units, as large as on the game's minimap
const ICON_SIZE = MAP_BASE_MINIMAP_ICON_SCALE * MAP_MINIMAP_FRAME.size;

interface MapSandboxBaseMarkersProps {
  // What the positioned parent shows of the map
  frame: MapFrame;
}

export function MapSandboxBaseMarkers({ frame }: MapSandboxBaseMarkersProps) {
  const mode = Maps.use((state) => state.mode);
  const bases = Maps.use((state) => state.bases);

  return bases
    .filter((base) => base.mode === mode)
    .map((base) => {
      const [x, y] = base.position;

      return (
        <MapSandboxBaseIcon
          key={`${base.mode}-${base.index}`}
          className={styles.marker}
          mode={base.mode}
          index={base.index}
          style={
            {
              "--x": `${50 + (100 * (x - frame.centerX)) / frame.size}%`,
              "--y": `${50 - (100 * (y - frame.centerY)) / frame.size}%`,
              "--size": `${(100 * ICON_SIZE) / frame.size}%`,
            } as CSSProperties
          }
        />
      );
    });
}
