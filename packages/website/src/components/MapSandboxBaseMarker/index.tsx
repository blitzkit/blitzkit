import type { CSSProperties } from "react";
import { MAP_BASE_MINIMAP_ICON_SCALE } from "../../config/mapBases";
import { MAP_MINIMAP_FRAME } from "../../config/maps";
import type { MapBase } from "../../core/maps/extras";
import type { MapFrame } from "../../core/maps/minimapFrame";
import { classNames } from "../../ui/classNames";
import { MapSandboxBaseIcon } from "../MapSandboxBaseIcon";
import styles from "./index.module.css";

// In game units, as large as on the game's minimap
const ICON_SIZE = MAP_BASE_MINIMAP_ICON_SCALE * MAP_MINIMAP_FRAME.size;

interface MapSandboxBaseMarkerProps {
  base: MapBase;
  frame: MapFrame;
  // The CSS length that the frame's side takes up
  frameLength: string;
  className?: string;
  style?: CSSProperties;
}

export function MapSandboxBaseMarker({
  base,
  frame,
  frameLength,
  className,
  style,
}: MapSandboxBaseMarkerProps) {
  return (
    <MapSandboxBaseIcon
      className={classNames(styles.marker, className)}
      mode={base.mode}
      index={base.index}
      style={
        {
          ...style,

          "--size": `calc(${ICON_SIZE / frame.size} * ${frameLength})`,
        } as CSSProperties
      }
    />
  );
}
