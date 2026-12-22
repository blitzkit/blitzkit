import type { AugmentGroup, AugmentNode } from "@blitzkit/protos";
import { useCallback, useState, type CSSProperties } from "react";
import { AUGMENT_ALTERNATIVE_ANGLE } from "../../config/augments";
import { useUnwrapper } from "../../hooks/useUnwrapper";
import { AUGMENT_GROUP_ID, augmentIcon } from "../../tankopedia/augments";
import { classNames } from "../../ui/classNames";
import { LoadoutAugmentsButton } from "../LoadoutAugmentsButton";
import { LoadoutAugmentsEffects } from "../LoadoutAugmentsEffects";
import { LoadoutAugmentsIcon } from "../LoadoutAugmentsIcon";
import { LoadoutAugmentsPrice } from "../LoadoutAugmentsPrice";
import {
  LoadoutAugmentsTooltip,
  type AugmentHoverProps,
} from "../LoadoutAugmentsTooltip";
import styles from "./index.module.css";

interface WedgeProps {
  className: string;
}

function Wedge({ className }: WedgeProps) {
  return (
    <svg
      className={classNames(styles.wedge, className)}
      viewBox="55.4 -67 78.6 134"
    >
      <path
        className={styles.shape}
        d="M55.4 -32L116 -67A134 134 0 0 1 116 67L55.4 32A64 64 0 0 0 55.4 -32Z"
      />
    </svg>
  );
}

interface HighlightProps {
  angle?: number;
}

// One for all alternatives, so it can move between them. It stays at the last
// one while it is out of sight, and shows up at the next one right away
function Highlight({ angle }: HighlightProps) {
  const isVisible = angle !== undefined;
  const [last, setLast] = useState({
    angle: angle ?? 0,
    isVisible,
    isMoving: false,
  });

  if (isVisible !== last.isVisible || (isVisible && angle !== last.angle)) {
    setLast({
      angle: angle ?? last.angle,
      isVisible,
      isMoving: isVisible ? last.isVisible : last.isMoving,
    });
  }

  return (
    <div
      className={classNames(styles.slot, styles.highlight)}
      data-visible={last.isVisible}
      data-moving={last.isMoving}
      style={{ "--angle": `${last.angle}deg` } as CSSProperties}
    >
      <Wedge className={styles.lit} />
    </div>
  );
}

interface AlternativeProps extends AugmentHoverProps {
  node: AugmentNode;
  angle: number;
  isInstalled: boolean;
  onToggle: (id: number) => void;
}

function Alternative({
  node,
  angle,
  isInstalled,
  onToggle,
  ...hoverProps
}: AlternativeProps) {
  const handleClick = useCallback(() => onToggle(node.id), [onToggle, node]);

  return (
    <div
      className={classNames(styles.slot, styles.alternative)}
      style={{ "--angle": `${angle}deg` } as CSSProperties}
    >
      <LoadoutAugmentsTooltip
        id={node.id}
        tooltip={<LoadoutAugmentsEffects node={node} />}
        {...hoverProps}
      >
        <button className={styles.button} onClick={handleClick}>
          <Wedge className={styles.target} />

          <div className={styles.icon}>
            <LoadoutAugmentsIcon
              icon={augmentIcon(node)}
              isCommon={false}
              isInstalled={isInstalled}
            />
          </div>
        </button>
      </LoadoutAugmentsTooltip>
    </div>
  );
}

interface LoadoutAugmentsGroupProps extends AugmentHoverProps {
  group: AugmentGroup;
  selected: number[];
  onToggle: (id: number) => void;
}

// The final choice: a big node with its alternatives fanned out to its right.
// Scales with the `--unit` it inherits
export function LoadoutAugmentsGroup({
  group,
  selected,
  onToggle,
  ...hoverProps
}: LoadoutAugmentsGroupProps) {
  const unwrap = useUnwrapper();
  const middle = (group.alternatives.length - 1) / 2;
  const alternatives = group.alternatives.map((node, index) => ({
    node,
    angle: (index - middle) * AUGMENT_ALTERNATIVE_ANGLE,
    isInstalled: selected.includes(node.id),
  }));
  const installed = alternatives.find(({ isInstalled }) => isInstalled);
  const isInstalled = installed !== undefined;

  const handleClick = useCallback(() => onToggle(AUGMENT_GROUP_ID), [onToggle]);

  return (
    <div className={styles.group}>
      {alternatives.map(({ node, angle }) => (
        <div
          key={node.id}
          className={styles.slot}
          style={{ "--angle": `${angle}deg` } as CSSProperties}
        >
          <Wedge className={styles.backdrop} />
        </div>
      ))}

      <Highlight angle={installed?.angle} />

      <div className={styles.hub}>
        <LoadoutAugmentsTooltip
          id={AUGMENT_GROUP_ID}
          tooltip={unwrap(group.name!)}
          {...hoverProps}
        >
          <LoadoutAugmentsButton
            className={styles.center}
            icon={group.icon}
            isCommon={false}
            isInstalled={isInstalled}
            onClick={handleClick}
          />
        </LoadoutAugmentsTooltip>

        <LoadoutAugmentsPrice xp={group.xp_cost} />
      </div>

      {alternatives.map(({ node, angle, isInstalled }) => (
        <Alternative
          key={node.id}
          node={node}
          angle={angle}
          isInstalled={isInstalled}
          onToggle={onToggle}
          {...hoverProps}
        />
      ))}
    </div>
  );
}
