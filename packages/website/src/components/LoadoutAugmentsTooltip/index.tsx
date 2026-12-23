import { useCallback, type ReactNode } from "react";
import { isFinePointer } from "../../core/isFinePointer";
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

export function LoadoutAugmentsTooltip({
  id,
  hovered,
  onHover,
  tooltip,
  children,
}: LoadoutAugmentsTooltipProps) {
  const handlePointerEnter = useCallback(() => {
    if (isFinePointer()) onHover(id);
  }, [onHover, id]);

  const handleLeave = useCallback(() => onHover(undefined), [onHover]);

  return (
    <Tooltip
      fixedWidth
      open={hovered === id && tooltip !== undefined}
      tooltip={tooltip}
      onEscapeKeyDown={handleLeave}
    >
      <div onPointerEnter={handlePointerEnter} onPointerLeave={handleLeave}>
        {children}
      </div>
    </Tooltip>
  );
}
