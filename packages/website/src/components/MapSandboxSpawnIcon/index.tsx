import type { ComponentProps } from "react";
import { MAP_SPAWN_COLORS } from "../../config/mapSpawns";
import type { MapSpawn } from "../../core/maps/extras";
import { classNames } from "../../ui/classNames";
import { ClassIcon } from "../ClassIcon";
import styles from "./index.module.css";

interface MapSandboxSpawnIconProps extends ComponentProps<"svg"> {
  spawn: MapSpawn;
}

// A dot stands for spawns that any class starts at
export function MapSandboxSpawnIcon({
  spawn,
  className,
  style,
  ...props
}: MapSandboxSpawnIconProps) {
  const iconProps = {
    ...props,

    className: classNames(styles.icon, className),
    style: { ...style, color: MAP_SPAWN_COLORS.get(spawn.team)! },
  };

  if (spawn.class !== null) {
    return <ClassIcon class={spawn.class} {...iconProps} />;
  }

  return (
    <svg viewBox="0 0 64 64" {...iconProps}>
      <circle cx="32" cy="32" r="20" fill="currentColor" />
    </svg>
  );
}
