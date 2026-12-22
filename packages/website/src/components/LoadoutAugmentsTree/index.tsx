import { ResourceType } from "@blitzkit/core";
import {
  AugmentNodeType,
  type AugmentGroup,
  type AugmentNode,
} from "@blitzkit/protos";
import { times } from "lodash-es";
import { useCallback } from "react";
import { AUGMENT_TREE_PEEK_COLUMNS } from "../../config/augments";
import { augmentIcon } from "../../tankopedia/augments";
import type { AugmentTreeLayout } from "../../tankopedia/augmentTreeLayout";
import { LoadoutAugmentsButton } from "../LoadoutAugmentsButton";
import { LoadoutAugmentsEffects } from "../LoadoutAugmentsEffects";
import { LineSide, LoadoutAugmentsLine } from "../LoadoutAugmentsLine";
import {
  LoadoutAugmentsTooltip,
  type AugmentHoverProps,
} from "../LoadoutAugmentsTooltip";
import { LoadoutPrice } from "../LoadoutPrice";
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

      <LoadoutPrice type={ResourceType.Xp} value={node.xp_cost} />
    </div>
  );
}

interface LoadoutAugmentsTreeProps extends AugmentHoverProps {
  layout: AugmentTreeLayout;
  group?: AugmentGroup;
  installed: Set<number>;
  path?: Set<number>;
  isOpen: boolean;
  onToggle: (id: number) => void;
}

// Everything that leads to the final group, which stands where the tree ends.
// The last columns are always there, the others only while it is open. Sized by
// the `--unit`, `--column-size`, `--row-size`, `--columns`, `--rows` and
// `--exit` it inherits. The price of the final group is in here, as it is on the
// line that leads there
export function LoadoutAugmentsTree({
  layout: { cells, exit, columns },
  group,
  installed,
  path,
  isOpen,
  onToggle,
  ...hoverProps
}: LoadoutAugmentsTreeProps) {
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
            .map(({ position: [, row], node, left, right, top, bottom }) => {
              const hasNode = node !== undefined;

              return (
                <div key={row} className={styles.cell} style={{ gridRow: row }}>
                  <LoadoutAugmentsLine
                    side={LineSide.Left}
                    links={left}
                    hasNode={hasNode}
                    installed={installed}
                    path={path}
                  />
                  <LoadoutAugmentsLine
                    side={LineSide.Right}
                    links={right}
                    hasNode={hasNode}
                    installed={installed}
                    path={path}
                  />
                  <LoadoutAugmentsLine
                    side={LineSide.Top}
                    links={top}
                    hasNode={hasNode}
                    installed={installed}
                    path={path}
                  />
                  <LoadoutAugmentsLine
                    side={LineSide.Bottom}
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
                </div>
              );
            })}

          {index === columns && (
            <div className={styles.exit}>
              <LoadoutAugmentsLine
                isThrough
                side={LineSide.Left}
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
          )}
        </div>
      ))}
    </div>
  );
}
