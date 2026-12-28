import { HandIcon, Pencil1Icon } from "@radix-ui/react-icons";
import { useCallback } from "react";
import { useStrings } from "../../hooks/useStrings";
import { MapBoardMode, Maps, MapView } from "../../stores/maps";
import { MapSandboxToolbar } from "../MapSandboxToolbar";
import { MapSandboxToolbarButton } from "../MapSandboxToolbarButton";
import { MapSandboxToolbarHistory } from "../MapSandboxToolbarHistory";
import { SandboxEdgeSide } from "../SandboxEdge";

export function MapSandboxToolbarModes() {
  const strings = useStrings();

  const mode = Maps.use((state) => state.boardMode);
  const visible = Maps.use(
    (state) => state.revealed && state.view === MapView.Minimap,
  );

  const handleGrab = useCallback(() => {
    Maps.mutate((draft) => {
      draft.boardMode = MapBoardMode.Grab;
    });
  }, []);

  const handleDraw = useCallback(() => {
    Maps.mutate((draft) => {
      draft.boardMode = MapBoardMode.Draw;
    });
  }, []);

  return (
    <MapSandboxToolbar
      side={SandboxEdgeSide.Right}
      visible={visible}
      below={<MapSandboxToolbarHistory />}
    >
      <MapSandboxToolbarButton
        tooltip={strings.maps.board_modes.grab}
        tooltipSide="left"
        selected={mode === MapBoardMode.Grab}
        onClick={handleGrab}
      >
        <HandIcon />
      </MapSandboxToolbarButton>

      <MapSandboxToolbarButton
        tooltip={strings.maps.board_modes.draw}
        tooltipSide="left"
        selected={mode === MapBoardMode.Draw}
        onClick={handleDraw}
      >
        <Pencil1Icon />
      </MapSandboxToolbarButton>
    </MapSandboxToolbar>
  );
}
