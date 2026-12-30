import type { CSSProperties } from "react";
import { MAP_SPAWN_ICON_SIZE } from "../../config/mapSpawns";
import type { MapSpawn } from "../../core/maps/extras";
import type { MapFrame } from "../../core/maps/minimapFrame";
import { classNames } from "../../ui/classNames";
import { MapSandboxSpawnIcon } from "../MapSandboxSpawnIcon";
import styles from "./index.module.css";

interface MapSandboxSpawnMarkerProps {
  spawn: MapSpawn;
  frame: MapFrame;
  // The CSS length that the frame's side takes up
  frameLength: string;
  className?: string;
  style?: CSSProperties;
}

export function MapSandboxSpawnMarker({
  spawn,
  frame,
  frameLength,
  className,
  style,
}: MapSandboxSpawnMarkerProps) {
  return (
    <MapSandboxSpawnIcon
      className={classNames(styles.marker, className)}
      spawn={spawn}
      style={
        {
          ...style,

          "--size": `calc(${MAP_SPAWN_ICON_SIZE / frame.size} * ${frameLength})`,
        } as CSSProperties
      }
    />
  );
}
