import { AugmentNodeType, type AugmentNode } from "@blitzkit/protos";
import { times } from "lodash-es";
import { useCallback } from "react";
import { AUGMENT_TREE_PEEK_COLUMNS } from "../../config/augments";
import { augmentIcon } from "../../tankopedia/augments";
import type { AugmentTreeLayout } from "../../tankopedia/augmentTreeLayout";
import { LoadoutAugmentsButton } from "../LoadoutAugmentsButton";
import { LoadoutAugmentsEffects } from "../LoadoutAugmentsEffects";
import {
  LineSide,
  LoadoutAugmentsLine,
  type LoadoutAugmentsLinesProps,
} from "../LoadoutAugmentsLine";
import { LoadoutAugmentsPrice } from "../LoadoutAugmentsPrice";
import {
  LoadoutAugmentsTooltip,
  type AugmentHoverProps,
} from "../LoadoutAugmentsTooltip";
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
          hasEffects ? <LoadoutAugmentsEffects node={node} /> : undefined
        }
        {...hoverProps}
      >
        <LoadoutAugmentsButton
          className={styles.button}
          icon={augmentIcon(node)}
          isCommon={isCommon}
          isInstalled={isInstalled}
          data-notable={!isCommon}
          onClick={handleClick}
        />
      </LoadoutAugmentsTooltip>

      <LoadoutAugmentsPrice xp={node.xp_cost} />
    </div>
  );
}

interface LoadoutAugmentsTreeProps
  extends AugmentHoverProps, LoadoutAugmentsLinesProps {
  layout: AugmentTreeLayout;
  isOpen: boolean;
  onToggle: (id: number) => void;
}

// Everything that leads to the final group, which stands where the tree ends.
// The last columns are always there, the others only while it is open. Sized by
// the `--unit`, `--columns`, `--rows` and `--exit` it inherits
export function LoadoutAugmentsTree({
  layout: { cells, exit, columns },
  installed,
  path,
  isOpen,
  onToggle,
  ...hoverProps
}: LoadoutAugmentsTreeProps) {
  const linesProps = { installed, path };
  const hiddenColumns = columns - AUGMENT_TREE_PEEK_COLUMNS;

  return (
    <div className={styles.tree} data-open={isOpen}>
      {times(columns + 1, (index) => (
        <div
          key={index}
          className={styles.column}
          data-peeking={index >= hiddenColumns}
          data-last={index === columns}
        >
          {cells
            .filter(({ position: [column] }) => column === index + 1)
            .map(
              ({
                position: [, row],
                node,
                left,
                right,
                top,
                topArrow,
                bottom,
                bottomArrow,
              }) => {
                const hasNode = node !== undefined;

                return (
                  <div
                    key={row}
                    className={styles.cell}
                    style={{ gridRow: row }}
                  >
                    <LoadoutAugmentsLine
                      side={LineSide.Left}
                      links={left}
                      hasNode={hasNode}
                      hasArrow={hasNode}
                      {...linesProps}
                    />
                    <LoadoutAugmentsLine
                      side={LineSide.Right}
                      links={right}
                      hasNode={hasNode}
                      {...linesProps}
                    />
                    <LoadoutAugmentsLine
                      side={LineSide.Top}
                      links={top}
                      hasNode={hasNode}
                      hasArrow={hasNode && topArrow}
                      {...linesProps}
                    />
                    <LoadoutAugmentsLine
                      side={LineSide.Bottom}
                      links={bottom}
                      hasNode={hasNode}
                      hasArrow={hasNode && bottomArrow}
                      {...linesProps}
                    />

                    {hasNode && (
                      <Node
                        node={node}
                        isInstalled={installed.has(node.id)}
                        onToggle={onToggle}
                        {...hoverProps}
                      />
                    )}
                  </div>
                );
              },
            )}

          {index === columns && (
            <div className={styles.exit}>
              <LoadoutAugmentsLine
                hasArrow
                isThrough
                side={LineSide.Left}
                links={exit}
                {...linesProps}
              />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
