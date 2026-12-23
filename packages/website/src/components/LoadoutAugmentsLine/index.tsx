import styles from "./index.module.css";

export enum LineSide {
  Left = "left",
  Right = "right",
  Top = "top",
  Bottom = "bottom",
  Center = "center",
}

interface LoadoutAugmentsLineProps {
  side: LineSide;
  hasNode?: boolean;
  isThrough?: boolean;
  isSelected: boolean;
  isHighlighted: boolean;
}

export function LoadoutAugmentsLine({
  side,
  hasNode,
  isThrough,
  isSelected,
  isHighlighted,
}: LoadoutAugmentsLineProps) {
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
