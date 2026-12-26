import styles from "./index.module.css";

export enum LineSide {
  Left = "left",
  Right = "right",
  Top = "top",
  Bottom = "bottom",
  Center = "center",
}

interface LoadoutTreeLineProps {
  side: LineSide;
  hasNode?: boolean;
  isThrough?: boolean;
  // Runs along the middle of the gap above the cell
  isAbove?: boolean;
  // Crosses the whole gap, for when the neighbor draws no half of its own
  isBridge?: boolean;
  isSelected?: boolean;
  isHighlighted?: boolean;
}

export function LoadoutTreeLine({
  side,
  hasNode,
  isThrough,
  isAbove,
  isBridge,
  isSelected,
  isHighlighted,
}: LoadoutTreeLineProps) {
  return (
    <span
      className={styles.line}
      data-side={side}
      data-node={hasNode}
      data-through={isThrough}
      data-above={isAbove}
      data-bridge={isBridge}
      data-selected={isSelected}
      data-highlighted={isHighlighted}
    />
  );
}
