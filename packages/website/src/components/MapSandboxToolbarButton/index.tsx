import { useCallback, type ReactNode } from "react";
import { useStrings } from "../../hooks/useStrings";
import { Maps, type MapBoardMode } from "../../stores/maps";
import { IconButton } from "../IconButton";
import { Tooltip } from "../Tooltip";

interface MapSandboxToolbarButtonProps {
  mode: MapBoardMode;
  children: ReactNode;
}

export function MapSandboxToolbarButton({
  mode,
  children,
}: MapSandboxToolbarButtonProps) {
  const strings = useStrings();

  const selected = Maps.use((state) => state.boardMode === mode);

  const handleClick = useCallback(() => {
    Maps.mutate((draft) => {
      draft.boardMode = mode;
    });
  }, [mode]);

  return (
    <Tooltip tooltip={strings.maps.board_modes[mode]} side="left">
      <IconButton
        parentListChild="vertical"
        size="major"
        color={selected ? undefined : "gray"}
        variant={selected ? "solid" : "soft"}
        highContrast={selected}
        onClick={handleClick}
      >
        {children}
      </IconButton>
    </Tooltip>
  );
}
