import type { CSSProperties } from "react";
import { MAP_SPAWN_ICON_SIZE } from "../../config/mapSpawns";
import { framePosition, type MapFrame } from "../../core/maps/minimapFrame";
import { Maps } from "../../stores/maps";
import { MapSandboxSpawnIcon } from "../MapSandboxSpawnIcon";
import styles from "./index.module.css";

interface MapSandboxSpawnMarkersProps {
  // What the positioned parent shows of the map
  frame: MapFrame;
}

export function MapSandboxSpawnMarkers({ frame }: MapSandboxSpawnMarkersProps) {
  const spawns = Maps.use((state) => state.spawns);

  return spawns.map((spawn, index) => (
    <MapSandboxSpawnIcon
      key={index}
      className={styles.marker}
      spawn={spawn}
      style={
        {
          ...framePosition(frame, spawn.position),

          "--size": `${(100 * MAP_SPAWN_ICON_SIZE) / frame.size}%`,
        } as CSSProperties
      }
    />
  ));
}
