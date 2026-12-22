import type { AugmentTreeLink } from "../../tankopedia/augmentTreeLayout";
import styles from "./index.module.css";

export enum LineSide {
  Left = "left",
  Right = "right",
  Top = "top",
  Bottom = "bottom",
}

enum LineState {
  Idle = "idle",
  Open = "open",
  Active = "active",
}

export interface LoadoutAugmentsLinesProps {
  installed: Set<number>;
  path?: Set<number>;
}

interface LoadoutAugmentsLineProps extends LoadoutAugmentsLinesProps {
  side: LineSide;
  links: AugmentTreeLink[];
  hasNode?: boolean;
  hasArrow?: boolean;
  isThrough?: boolean;
}

export function LoadoutAugmentsLine({
  side,
  links,
  hasNode,
  hasArrow,
  isThrough,
  installed,
  path,
}: LoadoutAugmentsLineProps) {
  if (links.length === 0) return null;

  let state = LineState.Idle;

  if (links.some(({ to }) => installed.has(to))) {
    state = LineState.Active;
  } else if (links.some(({ from }) => installed.has(from))) {
    state = LineState.Open;
  }

  return (
    <span
      className={styles.line}
      data-side={side}
      data-node={hasNode}
      data-arrow={hasArrow}
      data-through={isThrough}
      data-state={state}
      data-dotted={links.some(({ to }) => path?.has(to))}
    />
  );
}
