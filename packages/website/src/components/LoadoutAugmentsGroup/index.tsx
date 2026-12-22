import type { AugmentGroup, AugmentNode } from "@blitzkit/protos";
import { useCallback, useId, type CSSProperties } from "react";
import {
  AUGMENT_ALTERNATIVE_ANGLE,
  AUGMENT_ALTERNATIVES_TURN,
} from "../../config/augments";
import { AUGMENT_GROUP_ID, augmentIcon } from "../../tankopedia/augments";
import { LoadoutAugmentsButton } from "../LoadoutAugmentsButton";
import { LoadoutAugmentsGroupDetails } from "../LoadoutAugmentsGroupDetails";
import { LoadoutAugmentsNodeDetails } from "../LoadoutAugmentsNodeDetails";
import {
  LoadoutAugmentsTooltip,
  type AugmentHoverProps,
} from "../LoadoutAugmentsTooltip";
import styles from "./index.module.css";

interface AlternativeProps extends AugmentHoverProps {
  node: AugmentNode;
  turn: number;
  isInstalled: boolean;
  wedgeId: string;
  onToggle: (id: number) => void;
}

function Alternative({
  node,
  turn,
  isInstalled,
  wedgeId,
  onToggle,
  ...hoverProps
}: AlternativeProps) {
  const handleClick = useCallback(() => onToggle(node.id), [onToggle, node]);

  return (
    <div
      className={styles.slot}
      style={{ "--turn": `${turn}deg` } as CSSProperties}
    >
      <LoadoutAugmentsTooltip
        id={node.id}
        tooltip={<LoadoutAugmentsNodeDetails node={node} />}
        {...hoverProps}
      >
        <LoadoutAugmentsButton
          className={styles.wedge}
          icon={augmentIcon(node)}
          isCommon={false}
          isInstalled={isInstalled}
          tilt={turn}
          style={{ clipPath: `url("#${wedgeId}")` }}
          onClick={handleClick}
        />
      </LoadoutAugmentsTooltip>
    </div>
  );
}

interface LoadoutAugmentsGroupProps extends AugmentHoverProps {
  group: AugmentGroup;
  selected: number[];
  onToggle: (id: number) => void;
}

// The final choice: a big node with its alternatives fanned out below it
export function LoadoutAugmentsGroup({
  group,
  selected,
  onToggle,
  ...hoverProps
}: LoadoutAugmentsGroupProps) {
  const wedgeId = useId();
  const middle = (group.alternatives.length - 1) / 2;
  const alternatives = group.alternatives.map((node, index) => ({
    node,
    turn:
      AUGMENT_ALTERNATIVES_TURN + (index - middle) * AUGMENT_ALTERNATIVE_ANGLE,
    isInstalled: selected.includes(node.id),
  }));
  const isInstalled = alternatives.some(({ isInstalled }) => isInstalled);

  const handleClick = useCallback(() => onToggle(AUGMENT_GROUP_ID), [onToggle]);

  return (
    <div className={styles.group}>
      <svg className={styles.definitions}>
        <clipPath id={wedgeId} clipPathUnits="objectBoundingBox">
          <path d="M0.1013 0.2776L0.6454 0.0549A0.1053 0.0746 0 0 1 0.7945 0.0895A1.4421 1.0224 0 0 1 0.7945 0.9105A0.1053 0.0746 0 0 1 0.6454 0.9451L0.1013 0.7224A0.1053 0.0746 0 0 1 0.0539 0.6346A0.6105 0.4328 0 0 0 0.0539 0.3654A0.1053 0.0746 0 0 1 0.1013 0.2776Z" />
        </clipPath>
      </svg>

      <LoadoutAugmentsTooltip
        id={AUGMENT_GROUP_ID}
        tooltip={<LoadoutAugmentsGroupDetails group={group} />}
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

      {alternatives.map(({ node, turn, isInstalled }) => (
        <Alternative
          key={node.id}
          node={node}
          turn={turn}
          isInstalled={isInstalled}
          wedgeId={wedgeId}
          onToggle={onToggle}
          {...hoverProps}
        />
      ))}
    </div>
  );
}
