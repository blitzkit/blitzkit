import type { CSSProperties } from "react";
import { framePosition, type MapFrame } from "../../core/maps/minimapFrame";
import { Maps } from "../../stores/maps";
import { MapSandboxSpawnMarker } from "../MapSandboxSpawnMarker";
import styles from "./index.module.css";

interface MapSandboxSpawnMarkersProps {
  // What the positioned parent shows of the map
  frame: MapFrame;
}

export function MapSandboxSpawnMarkers({ frame }: MapSandboxSpawnMarkersProps) {
  const spawns = Maps.use((state) => state.spawns);

  return spawns.map((spawn, index) => (
    <MapSandboxSpawnMarker
      key={index}
      className={styles.marker}
      spawn={spawn}
      frame={frame}
      frameLength="100%"
      style={framePosition(frame, spawn.position) as CSSProperties}
    />
  ));
}
