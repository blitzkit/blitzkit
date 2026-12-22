import { ResourceType } from "@blitzkit/core";
import {
  AugmentNodeType,
  type AugmentGroup,
  type AugmentNode,
} from "@blitzkit/protos";
import { useCallback } from "react";
import { AUGMENT_NOTABLE_TILT } from "../../config/augments";
import { augmentIcon } from "../../tankopedia/augments";
import type { AugmentTreeLayout } from "../../tankopedia/augmentTreeLayout";
import { LoadoutAugmentsButton } from "../LoadoutAugmentsButton";
import { LineSide, LoadoutAugmentsLine } from "../LoadoutAugmentsLine";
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

  return (
    <LoadoutTree className={styles.tree} depths={columns} siblings={rows}>
      {cells.map(
        ({ position: [column, row], node, left, right, top, bottom }) => {
          const hasNode = node !== undefined;

          return (
            <LoadoutTreeCell
              key={`${column},${row}`}
              className={styles.cell}
              depth={column}
              sibling={rows - row + 1}
              data-last={column === exitDepth}
            >
              <LoadoutAugmentsLine
                side={LineSide.Top}
                links={left}
                hasNode={hasNode}
                installed={installed}
                path={path}
              />
              <LoadoutAugmentsLine
                side={LineSide.Bottom}
                links={right}
                hasNode={hasNode}
                installed={installed}
                path={path}
              />
              <LoadoutAugmentsLine
                side={LineSide.Right}
                links={top}
                hasNode={hasNode}
                installed={installed}
                path={path}
              />
              <LoadoutAugmentsLine
                side={LineSide.Left}
                links={bottom}
                hasNode={hasNode}
                installed={installed}
                path={path}
              />

              {!hasNode && (
                <LoadoutAugmentsLine
                  side={LineSide.Center}
                  links={[...left, ...right, ...top, ...bottom]}
                  installed={installed}
                  path={path}
                />
              )}

              {hasNode && (
                <Node
                  node={node}
                  isInstalled={installed.has(node.id)}
                  onToggle={onToggle}
                  {...hoverProps}
                />
              )}
            </LoadoutTreeCell>
          );
        },
      )}

      <div
        className={styles.exit}
        style={{ gridRow: exitDepth }}
        data-gathered={isGathered}
      >
        <LoadoutAugmentsLine
          isThrough
          side={LineSide.Top}
          links={exit}
          installed={installed}
          path={path}
        />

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
