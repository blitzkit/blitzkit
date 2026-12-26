import type { Ref } from "react";
import { Code } from "../Code";
import styles from "./index.module.css";

export enum TankopediaToyCornerStatPosition {
  TopLeft = "top-left",
  TopRight = "top-right",
  BottomLeft = "bottom-left",
  BottomRight = "bottom-right",
}

interface TankopediaToyCornerStatProps {
  label: string;
  value: string;
  valueRef?: Ref<HTMLElement>;
  position: TankopediaToyCornerStatPosition;
}

export function TankopediaToyCornerStat({
  label,
  value,
  valueRef,
  position,
}: TankopediaToyCornerStatProps) {
  return (
    <div className={styles["corner-stat"]} data-position={position}>
      <span>{label}</span>
      <Code ref={valueRef} className={styles.value} size="minor">
        {value}
      </Code>
    </div>
  );
}
