import type { ReactNode } from "react";
import { classNames } from "../../ui/classNames";
import styles from "./index.module.css";

export enum SandboxEdgeSide {
  Top = "top",
  Left = "left",
  Right = "right",
  Bottom = "bottom",
  TopLeft = "top-left",
  BottomRight = "bottom-right",
}

interface SandboxEdgeProps {
  side: SandboxEdgeSide;
  visible: boolean;
  visibleOnFocus?: boolean;
  className?: string;
  children: ReactNode;
}

// Lets pointers through to the canvas, so interactive children have to opt back
// in with `pointer-events: auto`
export function SandboxEdge({
  side,
  visible,
  visibleOnFocus = false,
  className,
  children,
}: SandboxEdgeProps) {
  return (
    <div
      className={classNames(styles["sandbox-edge"], className)}
      data-side={side}
      data-visible={visible}
      data-visible-on-focus={visibleOnFocus}
    >
      {children}
    </div>
  );
}
