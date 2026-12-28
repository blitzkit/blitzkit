import type { ReactNode } from "react";
import type { ButtonProps } from "../Button";
import { IconButton } from "../IconButton";
import { Tooltip } from "../Tooltip";

interface MapSandboxToolbarButtonProps {
  tooltip: string;
  tooltipSide: "left" | "right" | "top";
  orientation?: "horizontal" | "vertical";
  size?: ButtonProps["size"];
  selected?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}

export function MapSandboxToolbarButton({
  tooltip,
  tooltipSide,
  orientation = "vertical",
  size = "major",
  selected = false,
  disabled = false,
  onClick,
  children,
}: MapSandboxToolbarButtonProps) {
  return (
    <Tooltip tooltip={tooltip} side={tooltipSide}>
      <IconButton
        parentListChild={orientation}
        size={size}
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
