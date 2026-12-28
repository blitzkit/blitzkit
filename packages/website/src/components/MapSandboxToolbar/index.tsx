import type { ReactNode } from "react";
import { SandboxEdge, type SandboxEdgeSide } from "../SandboxEdge";
import styles from "./index.module.css";

interface MapSandboxToolbarProps {
  side: SandboxEdgeSide;
  visible: boolean;
  children: ReactNode;
}

export function MapSandboxToolbar({
  side,
  visible,
  children,
}: MapSandboxToolbarProps) {
  return (
    <SandboxEdge side={side} visible={visible}>
      <div className={styles.toolbar} data-side={side}>
        {children}
      </div>
    </SandboxEdge>
  );
}
