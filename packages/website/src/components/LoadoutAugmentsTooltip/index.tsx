import {
  useCallback,
  useRef,
  type Dispatch,
  type PointerEvent,
  type ReactNode,
  type SetStateAction,
} from "react";
import { Tooltip, type PointerDownOutsideHandler } from "../Tooltip";

export interface AugmentHoverProps {
  hovered?: number;
  onHover: Dispatch<SetStateAction<number | undefined>>;
}

interface LoadoutAugmentsTooltipProps extends AugmentHoverProps {
  id: number;
  tooltip?: ReactNode;
  children: ReactNode;
}

// Touching counts as hovering until something else is touched
export function LoadoutAugmentsTooltip({
  id,
  hovered,
  onHover,
  tooltip,
  children,
}: LoadoutAugmentsTooltipProps) {
  const target = useRef<HTMLDivElement>(null);
  const hasTooltip = tooltip !== undefined;

  const handlePointerEnter = useCallback(() => onHover(id), [onHover, id]);

  // Touching another augment hovers it before this one hears of the touch
  const handleLeave = useCallback(
    () => onHover((hovered) => (hovered === id ? undefined : hovered)),
    [onHover, id],
  );

  // Without a tooltip, nothing would report the next touch outside
  const handlePointerLeave = useCallback(
    (event: PointerEvent) => {
      if (event.pointerType !== "touch" || !hasTooltip) handleLeave();
    },
    [handleLeave, hasTooltip],
  );

  const handlePointerDownOutside = useCallback<PointerDownOutsideHandler>(
    ({ detail: { originalEvent } }) => {
      if (originalEvent.pointerType !== "touch") return;
      if (target.current!.contains(originalEvent.target as Node)) return;

      handleLeave();
    },
    [handleLeave],
  );

  return (
    <Tooltip
      fixedWidth
      open={hovered === id && hasTooltip}
      tooltip={tooltip}
      onPointerDownOutside={handlePointerDownOutside}
      onEscapeKeyDown={handleLeave}
    >
      <div
        ref={target}
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        onPointerCancel={handleLeave}
      >
        {children}
      </div>
    </Tooltip>
  );
}
