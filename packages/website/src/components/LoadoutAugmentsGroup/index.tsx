import type { AugmentGroup, AugmentNode } from "@blitzkit/protos";
import { useCallback, type CSSProperties } from "react";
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
  onToggle: (id: number) => void;
}

function Alternative({
  node,
  turn,
  isInstalled,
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
          onToggle={onToggle}
          {...hoverProps}
        />
      ))}
    </div>
  );
}
