import styles from "./index.module.css";

export enum LineSide {
  Left = "left",
  Right = "right",
  Top = "top",
  Bottom = "bottom",
  Center = "center",

  // Turns, named after the two sides they join
  TopLeft = "top-left",
  TopRight = "top-right",
  BottomLeft = "bottom-left",
  BottomRight = "bottom-right",
}

interface LoadoutTreeLineProps {
  side: LineSide;
  hasNode?: boolean;
  isThrough?: boolean;
  isSelected?: boolean;
  isHighlighted?: boolean;
}

export function LoadoutTreeLine({
  side,
  hasNode,
  isThrough,
  isSelected,
  isHighlighted,
}: LoadoutTreeLineProps) {
  return (
    <span
      className={styles.line}
      data-side={side}
      data-node={hasNode}
      data-through={isThrough}
      data-selected={isSelected}
      data-highlighted={isHighlighted}
    />
  );
}
