import type { ReactNode } from "react";
import { IconButton } from "../IconButton";
import { Tooltip } from "../Tooltip";

interface MapSandboxToolbarButtonProps {
  tooltip: string;
  tooltipSide: "left" | "right" | "bottom";
  orientation?: "horizontal" | "vertical";
  selected?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}

export function MapSandboxToolbarButton({
  tooltip,
  tooltipSide,
  orientation = "vertical",
  selected = false,
  disabled = false,
  onClick,
  children,
}: MapSandboxToolbarButtonProps) {
  return (
    <Tooltip tooltip={tooltip} side={tooltipSide}>
      <IconButton
        parentListChild={orientation}
        size="major"
        color={selected ? undefined : "gray"}
        variant={selected ? "solid" : "soft"}
        highContrast={selected}
        disabled={disabled}
        onClick={onClick}
      >
        {children}
      </IconButton>
    </Tooltip>
  );
}
