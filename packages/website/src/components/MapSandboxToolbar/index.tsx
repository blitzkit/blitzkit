import type { ReactNode } from "react";
import { SandboxEdge, type SandboxEdgeSide } from "../SandboxEdge";
import styles from "./index.module.css";

interface MapSandboxToolbarProps {
  side: SandboxEdgeSide;
  visible: boolean;
  // A separate group of buttons under the toolbar
  below?: ReactNode;
  children: ReactNode;
}

export function MapSandboxToolbar({
  side,
  visible,
  below,
  children,
}: MapSandboxToolbarProps) {
  return (
    <SandboxEdge side={side} visible={visible}>
      <div className={styles.container}>
        <div className={styles.toolbar} data-side={side}>
          {children}
        </div>

        {below}
      </div>
    </SandboxEdge>
  );
}
