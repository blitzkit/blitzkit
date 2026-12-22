import {
  useCallback,
  useRef,
  type ComponentProps,
  type PointerEvent,
  type ReactNode,
} from "react";
import { Tooltip } from "../Tooltip";

export interface AugmentHoverProps {
  hovered?: number;
  onHover: (id?: number) => void;
}

interface LoadoutAugmentsTooltipProps extends AugmentHoverProps {
  id: number;
  tooltip?: ReactNode;
  children: ReactNode;
}

type PointerDownOutsideHandler = NonNullable<
  ComponentProps<typeof Tooltip>["onPointerDownOutside"]
>;

// Touching counts as hovering until something else is touched
export function LoadoutAugmentsTooltip({
  id,
  hovered,
  onHover,
  tooltip,
  children,
}: LoadoutAugmentsTooltipProps) {
  const target = useRef<HTMLDivElement>(null);

  const handlePointerEnter = useCallback(() => onHover(id), [onHover, id]);

  const handlePointerLeave = useCallback(
    (event: PointerEvent) => {
      if (event.pointerType !== "touch") onHover(undefined);
    },
    [onHover],
  );

  const handlePointerDownOutside = useCallback<PointerDownOutsideHandler>(
    ({ detail: { originalEvent } }) => {
      if (originalEvent.pointerType !== "touch") return;
      if (target.current!.contains(originalEvent.target as Node)) return;

      onHover(undefined);
    },
    [onHover],
  );

  const handleEscapeKeyDown = useCallback(() => onHover(undefined), [onHover]);

  return (
    <Tooltip
      open={hovered === id && tooltip !== undefined}
      tooltip={tooltip}
      onPointerDownOutside={handlePointerDownOutside}
      onEscapeKeyDown={handleEscapeKeyDown}
    >
      <div
        ref={target}
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
      >
        {children}
      </div>
    </Tooltip>
  );
}
