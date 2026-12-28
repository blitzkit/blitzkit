import { MapGameMode } from "@blitzkit/core";
import type { ComponentProps } from "react";
import { MAP_BASE_LETTERS } from "../../config/mapBases";
import { classNames } from "../../ui/classNames";
import styles from "./index.module.css";

interface MapSandboxBaseIconProps extends ComponentProps<"svg"> {
  mode: MapGameMode;
  index: number;
}

// Traces the shapes of the game's capturebaseicon and MinimapBaseIcon sprites
// TODO: port the looks of captured bases
export function MapSandboxBaseIcon({
  mode,
  index,
  className,
  ...props
}: MapSandboxBaseIconProps) {
  switch (mode) {
    case MapGameMode.Encounter: {
      return (
        <svg
          viewBox="0 0 74 74"
          className={classNames(styles.encounter, className)}
          {...props}
        >
          <circle className={styles.ring} cx="37" cy="37" r="32.4" />
          <path
            className={styles.flag}
            d="M26.5 24 H30.5 C32.5 24 34 23 36.5 23 S41 24 43.5 24 S49.5 23.2 52.5 23.1 L50.5 38.1 C48.5 38.1 46.5 39 44 39 S38.5 38 36 38 S32 38.8 30.5 39 V56 H26.5 Z"
          />
        </svg>
      );
    }

    case MapGameMode.Supremacy: {
      return (
        <svg
          viewBox="0 0 40 40"
          className={classNames(styles.supremacy, className)}
          {...props}
        >
          <rect
            className={styles.border}
            x="3.5"
            y="3.5"
            width="33"
            height="33"
          />
          <text className={styles.letter} x="20" y="20">
            {MAP_BASE_LETTERS[index]}
          </text>
        </svg>
      );
    }
  }
}
