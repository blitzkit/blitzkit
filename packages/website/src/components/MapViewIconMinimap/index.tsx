import type { ComponentProps } from "react";
import styles from "./index.module.css";

export function MapViewIconMinimap(props: ComponentProps<"svg">) {
  return (
    <svg viewBox="0 0 48 32" fill="none" {...props}>
      <rect
        x="10"
        y="2"
        width="28"
        height="28"
        rx="2"
        fill="currentColor"
        opacity="0.9"
      />
      <path
        d="M19.3 2 V30 M28.7 2 V30 M10 11.3 H38 M10 20.7 H38"
        stroke="black"
        strokeOpacity="0.3"
        strokeWidth="1"
      />
      <path
        d="M16 20 L19.5 23.5 L16 27 L12.5 23.5 Z"
        className={styles.green}
      />
      <path d="M32 5 L35.5 8.5 L32 12 L28.5 8.5 Z" className={styles.red} />
    </svg>
  );
}
