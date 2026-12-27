import { IconButton } from "../IconButton";
import { LazyImage } from "../LazyImage";
import { Tooltip } from "../Tooltip";

interface ShellSelectorButtonProps {
  name: string;
  icon: string;
  selected: boolean;
  compact?: boolean;
  onClick: () => void;
}

export function ShellSelectorButton({
  name,
  icon,
  selected,
  compact = false,
  onClick,
}: ShellSelectorButtonProps) {
  return (
    <Tooltip tooltip={name}>
      <IconButton
        size={compact ? "regular" : "major"}
        color={selected ? undefined : "gray"}
        variant={selected ? "solid" : "soft"}
        highContrast={selected}
        parentListChild="horizontal"
        onClick={onClick}
      >
        <LazyImage alt={name} src={icon} />
      </IconButton>
    </Tooltip>
  );
}
