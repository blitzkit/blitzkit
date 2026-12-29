import type { CSSProperties } from "react";
import { framePosition, type MapFrame } from "../../core/maps/minimapFrame";
import { Maps } from "../../stores/maps";
import { MapSandboxBaseMarker } from "../MapSandboxBaseMarker";
import styles from "./index.module.css";

interface MapSandboxBaseMarkersProps {
  // What the positioned parent shows of the map
  frame: MapFrame;
}

export function MapSandboxBaseMarkers({ frame }: MapSandboxBaseMarkersProps) {
  const mode = Maps.use((state) => state.mode);
  const bases = Maps.use((state) => state.bases);

  return bases
    .filter((base) => base.mode === mode)
    .map((base) => (
      <MapSandboxBaseMarker
        key={`${base.mode}-${base.index}`}
        className={styles.marker}
        base={base}
        frame={frame}
        frameLength="100%"
        style={framePosition(frame, base.position) as CSSProperties}
      />
    ));
}
