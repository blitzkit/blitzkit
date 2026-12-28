import type { ReactNode } from "react";
import styles from "./index.module.css";

export enum MapSandboxToolbarSide {
  Top = "top",
  Left = "left",
  Right = "right",
}

interface MapSandboxToolbarProps {
  side: MapSandboxToolbarSide;
  visible: boolean;
  children: ReactNode;
}

export function MapSandboxToolbar({
  side,
  visible,
  children,
}: MapSandboxToolbarProps) {
  return (
    <div className={styles.toolbar} data-side={side} data-visible={visible}>
      {children}
    </div>
  );
}
