import type { AugmentTreeLink } from "../../tankopedia/augmentTreeLayout";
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
  links: AugmentTreeLink[];
  hasNode?: boolean;
  isThrough?: boolean;
  installed: Set<number>;
  path?: Set<number>;
}

export function LoadoutAugmentsLine({
  side,
  links,
  hasNode,
  isThrough,
  installed,
  path,
}: LoadoutAugmentsLineProps) {
  if (links.length === 0) return null;

  const highlighted = links.filter(({ to }) => path?.has(to));
  const isHighlighted = highlighted.length > 0;
  // Links can share a line, which then only speaks for the highlighted ones
  const shown = isHighlighted ? highlighted : links;

  return (
    <span
      className={styles.line}
      data-side={side}
      data-node={hasNode}
      data-through={isThrough}
      data-selected={shown.some(({ to }) => installed.has(to))}
      data-highlighted={isHighlighted}
    />
  );
}
