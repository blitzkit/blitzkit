import { ResourceType } from "@blitzkit/core";
import {
  AugmentNodeType,
  type AugmentGroup,
  type AugmentNode,
} from "@blitzkit/protos";
import { sortBy } from "lodash-es";
import { useCallback } from "react";
import { AUGMENT_NOTABLE_TILT } from "../../config/augments";
import { augmentLineState } from "../../tankopedia/augmentLineState";
import { augmentIcon } from "../../tankopedia/augments";
import type {
  AugmentTreeCell,
  AugmentTreeLayout,
} from "../../tankopedia/augmentTreeLayout";
import { LoadoutAugmentsButton } from "../LoadoutAugmentsButton";
import { LineSide, LoadoutTreeLine } from "../LoadoutTreeLine";
import { LoadoutAugmentsNodeDetails } from "../LoadoutAugmentsNodeDetails";
import {
  LoadoutAugmentsTooltip,
  type AugmentHoverProps,
} from "../LoadoutAugmentsTooltip";
import { LoadoutPrice } from "../LoadoutPrice";
import { LoadoutTree } from "../LoadoutTree";
import { LoadoutTreeCell } from "../LoadoutTreeCell";
import styles from "./index.module.css";

interface NodeProps extends AugmentHoverProps {
  node: AugmentNode;
  isInstalled: boolean;
  onToggle: (id: number) => void;
}

function Node({ node, isInstalled, onToggle, ...hoverProps }: NodeProps) {
  const isCommon = node.type === AugmentNodeType.AUGMENT_NODE_TYPE_COMMON;
  const hasEffects = node.attributes.length > 0;
  const handleClick = useCallback(() => onToggle(node.id), [onToggle, node]);

  return (
    <div className={styles.node}>
      <LoadoutAugmentsTooltip
        id={node.id}
        tooltip={
          hasEffects ? <LoadoutAugmentsNodeDetails node={node} /> : undefined
        }
        {...hoverProps}
      >
        <LoadoutAugmentsButton
          className={styles.button}
          size="major"
          icon={augmentIcon(node)}
          isCommon={isCommon}
          isInstalled={isInstalled}
          tilt={isCommon ? undefined : AUGMENT_NOTABLE_TILT}
          data-notable={!isCommon}
          onClick={handleClick}
        />
      </LoadoutAugmentsTooltip>

      <LoadoutPrice type={ResourceType.Xp} value={node.xp_cost} />
    </div>
  );
}

// The game's layout is turned clockwise, so its left is the top here
function cellLines(
  { position, node, left, right, top, bottom }: AugmentTreeCell,
  installed: Set<number>,
  path?: Set<number>,
) {
  const hasNode = node !== undefined;
  const hasTop = left.length > 0;
  const hasLeft = bottom.length > 0;
  const isTurn =
    !hasNode && hasTop !== right.length > 0 && hasLeft !== top.length > 0;

  let sides = [
    { side: LineSide.Top, links: left },
    { side: LineSide.Bottom, links: right },
    { side: LineSide.Right, links: top },
    { side: LineSide.Left, links: bottom },
  ];

  if (isTurn) {
    let side = hasLeft ? LineSide.BottomLeft : LineSide.BottomRight;

    if (hasTop) side = hasLeft ? LineSide.TopLeft : LineSide.TopRight;

    sides = [{ side, links: [...left, ...right] }];
  } else if (!hasNode) {
    sides.push({
      side: LineSide.Center,
      links: [...left, ...right, ...top, ...bottom],
    });
  }

  return sides
    .filter(({ links }) => links.length > 0)
    .map(({ side, links }) => ({
      ...augmentLineState(links, installed, path),

      position,
      side,
      hasNode,
    }));
}

interface LoadoutAugmentsTreeProps extends AugmentHoverProps {
  layout: AugmentTreeLayout;
  group?: AugmentGroup;
  installed: Set<number>;
  path?: Set<number>;
  onToggle: (id: number) => void;
}

// Everything that leads to the final group, which stands where the tree ends.
// The game's layout is turned clockwise, so its left is the top here and its
// bottom row the first column. The price of the final group is in here, as it
// is on the line that leads there
export function LoadoutAugmentsTree({
  layout: { cells, exit, columns, rows },
  group,
  installed,
  path,
  onToggle,
  ...hoverProps
}: LoadoutAugmentsTreeProps) {
  const exitDepth = columns + 1;
  const isGathered = cells.some(({ position }) => position[0] === exitDepth);

  // Lines of neighboring cells overlap where they meet, so they are drawn apart
  // from the nodes and in order: selected ones over the rest, and the
  // highlighted path over those
  const lines = sortBy(
    cells.flatMap((cell) => cellLines(cell, installed, path)),
    ["isHighlighted", "isSelected"],
  );

  return (
    <LoadoutTree className={styles.tree} depths={columns} siblings={rows}>
      {lines.map(({ position: [column, row], side, ...line }) => (
        <LoadoutTreeCell
          key={`${column}-${row}-${side}`}
          className={styles.cell}
          depth={column}
          sibling={rows - row + 1}
          data-last={column === exitDepth}
        >
          <LoadoutTreeLine side={side} {...line} />
        </LoadoutTreeCell>
      ))}

      {cells.map(({ position: [column, row], node }) => {
        if (node === undefined) return null;

        return (
          <LoadoutTreeCell
            key={`${column}-${row}`}
            depth={column}
            sibling={rows - row + 1}
          >
            <Node
              node={node}
              isInstalled={installed.has(node.id)}
              onToggle={onToggle}
              {...hoverProps}
            />
          </LoadoutTreeCell>
        );
      })}

      <div
        className={styles.exit}
        style={{ gridRow: exitDepth }}
        data-gathered={isGathered}
      >
        {exit.length > 0 && (
          <LoadoutTreeLine
            isThrough
            side={LineSide.Top}
            {...augmentLineState(exit, installed, path)}
          />
        )}

        {group !== undefined && (
          <LoadoutPrice
            className={styles.price}
            type={ResourceType.Xp}
            value={group.xp_cost}
          />
        )}
      </div>
    </LoadoutTree>
  );
}
